import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated as NativeAnimated, AppState, Easing, Keyboard, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { getMobileFontFamily } from '@/constants/fonts';
import { useFontPreference } from '@/hooks/use-font-preference';
import { useFloatingTabInset } from '@/hooks/use-floating-tab-inset';
import { MAP_ATTRIBUTION_CLEARANCE } from '@/lib/map-presentation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFloatingTabLayout } from '@/hooks/use-floating-tab-layout';
import { useResidentReducedMotion } from '@/hooks/use-resident-reduced-motion';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useEvacuationCenters } from '@/hooks/use-evacuation-centers';
import { useAmpid1Boundary } from '@/hooks/use-ampid1-boundary';
import { EvacuationCenterCard } from '@/components/evacuation-center-card';
import { FloatingTabHighlight } from '@/components/floating-tab-highlight';
import { CenterDetailCard } from '@/components/center-detail-card';
import { LocationStatusCard } from '@/components/location-status-card';
import { MapView, AMPID_I_SAN_MATEO_CENTER, type MapUserLocation, type MapViewHandle } from '@/components/map-view';
import { useDeviceLocation } from '@/hooks/use-device-location';
import { SegmentedControl } from '@/components/segmented-control';
import { OfflineRouteCard } from '@/components/offline-route-card';
import { useResidentRoute } from '@/hooks/use-resident-route';
import { RainfallAdvisory } from '@/components/drrm/rainfall-advisory';
import { useOfflineRouting } from '@/hooks/use-offline-routing';
import { usePersonalRoadBlocks } from '@/hooks/use-personal-road-blocks';
import { useAppForeground } from '@/hooks/use-app-foreground';
import { modePilotDigest, walkingPilot } from '@/lib/walking-pilot';
import type { LatLng, LocationAction, MapLngLat, MapMarker, MapRouteSet } from '@barangayan/shared';
import { haversineDistanceMeters } from '@barangayan/shared/src/lib/haversine';
import type { AttachmentCandidate, PilotTravelMode } from '@barangayan/shared/src/lib/evacuation-routing';
import { useNetInfo } from '@react-native-community/netinfo';
import { useEmergencyMapHeader } from '@/hooks/use-emergency-map-header';
import { useSearchInactivity } from '@/hooks/use-search-inactivity';
import { Spacing } from '@/constants/theme';

const TRAVEL_MODES = {
  walking: { label: 'Walking', icon: 'walk' },
  motorcycle_tricycle: { label: 'Motorcycle/Tricycle', icon: 'motorbike' },
  car: { label: 'Car', icon: 'car-outline' },
} satisfies Record<PilotTravelMode, { label: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }>;
const TRAVEL_MODE_ORDER: readonly PilotTravelMode[] = ['walking', 'motorcycle_tricycle', 'car'];
const ROUTE_COLOR = '#0F6E5B';
const ALTERNATE_ROUTE_COLORS = ['#2459C4', '#8A3F8F'] as const;
const ROUTE_COLORS = [ROUTE_COLOR, ...ALTERNATE_ROUTE_COLORS];

export function CentersContent({
  theme,
  centers: fetchedCenters,
  isLoading,
  error,
  refetch,
  view,
  onViewChange,
  nearestFirst,
  onNearestToggle,
  userPosition,
  location,
  residentIdentity,
  roadBlockOwnerId = null,
  resident = false,
}: {
  theme: ReturnType<typeof useTheme>;
  centers: ReturnType<typeof useEvacuationCenters>['centers'];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  view: 'list' | 'map';
  onViewChange: (v: 'list' | 'map') => void;
  nearestFirst: boolean;
  onNearestToggle: (v: boolean) => void;
  userPosition: LatLng | null;
  location: ReturnType<typeof useDeviceLocation>;
  residentIdentity?: { initial: string; photoUrl?: string | null };
  roadBlockOwnerId?: string | null;
  resident?: boolean;
}) {
  const boundary = useAmpid1Boundary();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [locationCardVisible, setLocationCardVisible] = useState(false);
  const searchInput = useRef<TextInput>(null);
  const collapseSearch = () => { searchInput.current?.blur(); setSearchExpanded(false); };
  const reducedMotion = useResidentReducedMotion(true);
  const { fontId } = useFontPreference();
  const isFocused = useIsFocused();
  const { setSearchAvoidance, setActive: setMapHeaderActive } = useEmergencyMapHeader();
  const [searchReveal, setSearchReveal] = useState(0);
  const revealSearch = useRef<() => void>(() => {});
  const revealRevision = useRef(0);
  const requestedHeaderRoom = useRef(false);
  const avoidingSearch = Platform.OS === 'android' && searchExpanded && view === 'map' && isFocused;
  useLayoutEffect(() => {
    if (!avoidingSearch) { revealSearch.current = () => {}; return; }
    let frame: number | null = null;
    const invalidate = () => { ++revealRevision.current; };
    const reveal = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      const revision = ++revealRevision.current;
      frame = requestAnimationFrame(() => {
        frame = null;
        const keyboard = Keyboard.metrics();
        if (!keyboard) return;
        searchInput.current?.measureInWindow((_x, y, _width, height) => {
          if (revision !== revealRevision.current || height <= 0) return;
          const bottom = y + height + searchReveal;
          const obstructed = bottom > keyboard.screenY;
          if (obstructed && resident && !requestedHeaderRoom.current) {
            requestedHeaderRoom.current = true;
            setSearchAvoidance(true);
          }
          const next = obstructed || requestedHeaderRoom.current
            ? Math.max(0, Math.ceil(bottom + Spacing.two - keyboard.screenY))
            : 0;
          setSearchReveal(current => current === next ? current : next);
        });
      });
    };
    revealSearch.current = reveal;
    reveal();
    return () => { invalidate(); if (frame !== null) cancelAnimationFrame(frame); };
  }, [avoidingSearch, resident, searchReveal, setSearchAvoidance]);
  useEffect(() => {
    if (!avoidingSearch) { setSearchReveal(0); return; }
    const invalidate = () => { ++revealRevision.current; };
    const restore = () => {
      invalidate();
      setSearchReveal(0);
      if (requestedHeaderRoom.current) { requestedHeaderRoom.current = false; setSearchAvoidance(false); }
    };
    const show = Keyboard.addListener('keyboardDidShow', () => revealSearch.current());
    const hide = Keyboard.addListener('keyboardDidHide', restore);
    return () => {
      invalidate();
      show.remove(); hide.remove();
      if (requestedHeaderRoom.current) { requestedHeaderRoom.current = false; setSearchAvoidance(false); }
    };
  }, [avoidingSearch, setSearchAvoidance]);
  const foreground = useAppForeground();
  const routeActive = isFocused && foreground;
  const [mapMounted, setMapMounted] = useState(view === 'map');
  const [listMounted, setListMounted] = useState(view === 'list');
  if (view === 'map' && !mapMounted) setMapMounted(true);
  if (view === 'list' && !listMounted) setListMounted(true);
  const requestedView = useRef(view);
  requestedView.current = view;
  const mapReady = useRef(Platform.OS === 'web');
  const viewProgress = useRef(new NativeAnimated.Value(view === 'map' ? 1 : 0)).current;
  const transitionRevision = useRef(0);
  const transitionTo = useCallback((next: 'list' | 'map') => {
    const revision = ++transitionRevision.current;
    viewProgress.stopAnimation();
    // Retain the outgoing list until the first map is ready, avoiding an empty frame.
    if (next === 'map' && !mapReady.current) return;
    const complete = () => {
      if (revision === transitionRevision.current && requestedView.current === 'map') setListMounted(false);
    };
    if (reducedMotion || !isFocused) {
      viewProgress.setValue(next === 'map' ? 1 : 0);
      complete();
      return;
    }
    NativeAnimated.timing(viewProgress, {
      toValue: next === 'map' ? 1 : 0,
      duration: 180,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
      isInteraction: false,
    }).start(({ finished }) => { if (finished) complete(); });
  }, [viewProgress, reducedMotion, isFocused]);
  useLayoutEffect(() => {
    transitionTo(view);
    return () => viewProgress.stopAnimation();
  }, [view, transitionTo, viewProgress]);
  const resetSearchIdle = useSearchInactivity(searchExpanded && view === 'map' && isFocused, collapseSearch);
  useFocusEffect(useCallback(() => {
    if (!resident || view !== 'map') return;
    setMapHeaderActive(true);
    return () => setMapHeaderActive(false);
  }, [resident, view, setMapHeaderActive]));
  const fullTabInset = useFloatingTabInset(true);
  const { bottom: systemBottomInset } = useSafeAreaInsets();
  const { mapNavHidden, setMapNavHidden } = useFloatingTabLayout();
  const attributionBottom = systemBottomInset + MAP_ATTRIBUTION_CLEARANCE;
  const controlsBottom = !resident || mapNavHidden ? attributionBottom : Math.max(attributionBottom, fullTabInset + MAP_ATTRIBUTION_CLEARANCE - 4);
  const [controlsHeight, setControlsHeight] = useState(52);
  const navBottom = controlsBottom + controlsHeight + Spacing.one;
  useFocusEffect(useCallback(() => {
    if (!resident || view !== 'map') return;
    setMapNavHidden(true);
    const subscription = AppState.addEventListener('change', next => { if (next !== 'active') setMapNavHidden(false); });
    return () => { subscription.remove(); setMapNavHidden(false); };
  }, [resident, view, setMapNavHidden]));
  const locating = location.state.activeRequestId !== null;
  const origin = walkingPilot && location.state.status !== 'ready' ? null : location.state.origin;
  const originRevision = origin?.revision;
  const candidateFix = location.state.pending?.fix;
  const pendingFix = candidateFix?.source === 'current' ? candidateFix : null;
  const cachedFixPending = candidateFix?.source === 'last-known';
  useEffect(() => {
    if (view === 'map' && cachedFixPending) setLocationCardVisible(true);
  }, [view, cachedFixPending]);
  const [focusCenter, setFocusCenter] = useState<LatLng | null>(null);
  const [selectedCenterId, setSelectedCenterId] = useState<string | null>(null);
  const centerPager = useRef<ScrollView>(null);
  const pagerOffset = useRef(0);
  const previousPage = useRef<{ id: string; width: number } | null>(null);
  const userPaging = useRef(false);
  const pageSettleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const waitingForNearest = useRef(false);
  const [centerPageWidth, setCenterPageWidth] = useState(0);
  const [travelMode, setTravelMode] = useState<PilotTravelMode>('walking');
  const travelModeLabel = TRAVEL_MODES[travelMode].label;
  const vehicleUnavailable = modePilotDigest === null && travelMode !== 'walking';
  const selectedCenterListed = selectedCenterId !== null && fetchedCenters.some(center => center.id === selectedCenterId);

  const mapRef = useRef<MapViewHandle>(null);
  useEffect(() => {
    if (focusCenter) mapRef.current?.flyTo({ ...focusCenter, zoom: 17 });
  }, [focusCenter]);


  // The installed routing pack and verified closures support routing offline.
  const routing = useOfflineRouting(routeActive);
  const { pack, conditions } = routing.state;
  const personalBlocks = usePersonalRoadBlocks(routeActive, roadBlockOwnerId, pack?.graph ?? null);
  const [showAvoidance, setShowAvoidance] = useState(false);
  const netInfo = useNetInfo();
  // Online tiles only when the internet is known to be reachable; offline, the pack's vector
  // roads are the basemap and no tile requests are made.
  const showTiles = netInfo.isInternetReachable === true;

  // A street chosen from the attachment chooser belongs to one origin revision and graph.
  const [segmentChoice, setSegmentChoice] = useState<{ revision: number; graphVersion: string; edgeId: string } | null>(null);
  const originEdgeId =
    segmentChoice !== null && segmentChoice.revision === originRevision && segmentChoice.graphVersion === pack?.graph.version
      ? segmentChoice.edgeId
      : null;
  const { route, mode: routeSource, connectedFailure, connectedPending, ranking } = useResidentRoute({
    active: routeActive && personalBlocks.ready && (!walkingPilot || selectedCenterId === null || selectedCenterListed),
    pack,
    conditions,
    origin,
    centerId: selectedCenterId,
    originEdgeId,
    travelMode,
    avoidEdgeIds: personalBlocks.ids,
    internetUnreachable: netInfo.isInternetReachable === false,
  });
  const ranked = selectedCenterListed && route.status === 'done' && 'paths' in route.result &&
    route.result.destination === selectedCenterId && route.result.mode === travelMode ? route.result : null;
  const bestRoute = !vehicleUnavailable && selectedCenterListed && route.status === 'done' && route.result.status === 'ok'
    && route.result.best.centerId === selectedCenterId && ('paths' in route.result ? ranked !== null : travelMode === 'walking')
    ? route.result.best
    : null;
  const avoidableSegments = showAvoidance && pack && bestRoute
    ? bestRoute.edgeIds.flatMap((id, index) => {
        const edgeIndex = pack.graph.edgeIndex.get(id);
        const edge = edgeIndex === undefined ? undefined : pack.graph.edges[edgeIndex];
        return edge ? [{ id, label: `${index + 1}. ${edge.name ?? 'Unnamed segment'} · ${Math.round(edge.lengthMeters)} m` }] : [];
      })
    : [];
  const routePoints = useMemo<LatLng[] | null>(
    () => (bestRoute ? bestRoute.geometry.map(([lng, lat]) => ({ lat, lng })) : null),
    [bestRoute],
  );
  const handleChooseSegment = (candidate: AttachmentCandidate) => {
    if (originRevision === undefined || !pack) return;
    setSegmentChoice({ revision: originRevision, graphVersion: pack.graph.version, edgeId: candidate.edgeId });
  };

  // Walking distance replaces the straight-line estimate once a route result ranks the centers.
  // A center the result cannot reach shows no distance rather than a misleading straight line.
  const centers = useMemo(() => {
    if (ranking === null) return fetchedCenters;
    const byId = new Map(ranking.map((summary) => [summary.centerId, summary]));
    return fetchedCenters.map((center) => {
      const summary = byId.get(center.id);
      if (summary === undefined) return center;
      return {
        ...center,
        distanceMeters: summary.distanceMeters ?? undefined,
        estimatedMinutes: summary.durationSeconds === null ? undefined : Math.max(1, Math.round(summary.durationSeconds / 60)),
      };
    });
  }, [fetchedCenters, ranking]);

  const displayCenters = nearestFirst && userPosition
    ? [...centers].sort((a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity))
    : centers;

  const filteredCenters = searchQuery.trim().length > 0
    ? displayCenters.filter((c) => c.name.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : displayCenters;
  const selectedCenter = selectedCenterId ? centers.find(c => c.id === selectedCenterId) ?? null : null;
  const centerPages = useMemo(() => userPosition
    ? [...centers].sort((a, b) => haversineDistanceMeters(userPosition, a.position) - haversineDistanceMeters(userPosition, b.position))
    : centers, [centers, userPosition]);
  const selectedPage = centerPages.findIndex(center => center.id === selectedCenterId);
  const nearestCenterId = centerPages[0]?.id;
  useEffect(() => {
    if (!waitingForNearest.current || !userPosition || !nearestCenterId) return;
    waitingForNearest.current = false;
    setSelectedCenterId(nearestCenterId);
  }, [nearestCenterId, userPosition]);
  useLayoutEffect(() => {
    if (selectedPage < 0 || !centerPageWidth || !selectedCenterId) {
      previousPage.current = null;
      pagerOffset.current = 0;
      return;
    }
    const previous = previousPage.current;
    previousPage.current = { id: selectedCenterId, width: centerPageWidth };
    userPaging.current = false;
    const target = selectedPage * centerPageWidth;
    const animated = !reducedMotion && previous?.width === centerPageWidth &&
      previous.id !== selectedCenterId && Math.abs(pagerOffset.current - target) > 2;
    if (!animated) pagerOffset.current = target;
    centerPager.current?.scrollTo({ x: target, animated });
  }, [selectedPage, selectedCenterId, centerPageWidth, reducedMotion]);
  useEffect(() => () => {
    if (pageSettleTimer.current !== null) clearTimeout(pageSettleTimer.current);
  }, []);
  const markerCenters = selectedCenter && !filteredCenters.some(center => center.id === selectedCenter.id)
    ? [...filteredCenters, selectedCenter] : filteredCenters;
  const evacuationMarkers: MapMarker[] = markerCenters.map((center) => ({
    id: center.id,
    position: center.position,
    kind: 'evacuation',
    label: center.name,
    color: center.pin_color,
  }));

  const [overlayHeight, setOverlayHeight] = useState(0);
  const [mapHeight, setMapHeight] = useState(400);
  const [topControlsHeight, setTopControlsHeight] = useState(44);
  const toolbarClearance = 12 + topControlsHeight + 12;
  const coveredTop = toolbarClearance + Spacing.two + 46;
  const coveredBottom = navBottom + overlayHeight + 20;
  const routePadding = useMemo(() => ({ top: coveredTop, bottom: coveredBottom }), [coveredTop, coveredBottom]);
  const selectedLat = selectedCenter?.position.lat;
  const selectedLng = selectedCenter?.position.lng;
  const deviceFix = pendingFix ?? location.state.origin;
  const deviceLat = deviceFix?.lat;
  const deviceLng = deviceFix?.lng;
  const focusPoints = useMemo<LatLng[]>(() => selectedLat === undefined || selectedLng === undefined ? [] : [
    { lat: selectedLat, lng: selectedLng },
    ...(deviceLat === undefined || deviceLng === undefined ? [] : [{ lat: deviceLat, lng: deviceLng }]),
  ], [selectedLat, selectedLng, deviceLat, deviceLng]);
  const routeSet = useMemo<MapRouteSet | null>(() => ranked?.status === 'ok' ? {
    routes: ranked.paths.map(path => path.geometry.map(([lng, lat]) => ({ lat, lng }))),
    color: ROUTE_COLOR,
    alternateColors: ALTERNATE_ROUTE_COLORS,
    focus: focusPoints,
  } : routePoints && focusPoints.length ? { routes: [routePoints], color: ROUTE_COLOR, focus: focusPoints } : null,
  [ranked, routePoints, focusPoints]);
  const hasRoute = routeSet !== null || routePoints !== null;
  const cameraPadding = useRef(routePadding);
  cameraPadding.current = routePadding;
  const focusSelected = useCallback(() => {
    if (!focusPoints.length || hasRoute) return;
    mapRef.current?.fitLocations(focusPoints, cameraPadding.current);
  }, [focusPoints, hasRoute]);
  // Layout/theme changes update clearance without replaying camera movement.
  useEffect(() => { if (view === 'map') focusSelected(); }, [view, focusSelected]);
  // Ages shown in the status card are refreshed once a minute.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!routeActive) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, [routeActive]);

  useEffect(() => {
    if (!isFocused || view !== 'map') setSearchExpanded(false);
  }, [isFocused, view]);

  const roadClosures = useMemo<readonly (readonly MapLngLat[])[]>(
    () => (conditions?.snapshot.closures ?? []).flatMap(closure => closure.geometry.coordinates),
    [conditions?.snapshot.closures],
  );

  const selectCenter = (center: ReturnType<typeof useEvacuationCenters>['centers'][number]) => {
    waitingForNearest.current = false;
    if (center.id === selectedCenterId && view === 'map') {
      mapRef.current?.fitLocations([...focusPoints, ...(routeSet?.routes.flat() ?? [])], cameraPadding.current);
    }
    setSelectedCenterId(center.id);
    if (resident) setMapNavHidden(true);
    if (view !== 'map') onViewChange('map');
  };
  const handleMarkerTap = (id: string) => {
    const center = markerCenters.find(c => c.id === id);
    if (center) selectCenter(center);
  };
  const dismissCenter = () => {
    waitingForNearest.current = false;
    userPaging.current = false;
    setSelectedCenterId(null);
  };
  const handleResetMap = () => {
    dismissCenter();
    const clearance = Math.max(coveredTop, navBottom);
    mapRef.current?.fitBoundary({ top: clearance, bottom: clearance });
  };
  const handleShowAll = () => {
    collapseSearch();
    setSearchQuery('');
    if (selectedCenter) {
      handleResetMap();
      return;
    }
    if (centerPages[0]) {
      userPaging.current = false;
      if (selectedPage === 0) centerPager.current?.scrollTo({ x: 0, animated: !reducedMotion });
      selectCenter(centerPages[0]);
      waitingForNearest.current = !userPosition;
    }
  };
  const selectPage = (index: number) => {
    const center = centerPages[index];
    if (center && center.id !== selectedCenterId) selectCenter(center);
  };
  const settlePage = (offset: number, momentumEnded: boolean) => {
    if (!userPaging.current || !centerPageWidth) return;
    const index = offset / centerPageWidth;
    if (!momentumEnded && Math.abs(index - Math.round(index)) > 0.01) return;
    pagerOffset.current = offset;
    userPaging.current = false;
    selectPage(Math.round(index));
  };
  const handlePageScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offset = event.nativeEvent.contentOffset.x;
    pagerOffset.current = offset;
    if (!userPaging.current) return;
    if (pageSettleTimer.current !== null) clearTimeout(pageSettleTimer.current);
    // A platform can snap without a momentum-end event.
    pageSettleTimer.current = setTimeout(() => {
      pageSettleTimer.current = null;
      settlePage(offset, false);
    }, 120);
  };
  // "Locate me" updates the shared controller (marker + routing origin), not just the
  // viewport. The map follows the result of an explicit request only.
  const locateRequestedRef = useRef(false);

  const handleLocateMe = () => {
    locateRequestedRef.current = true;
    location.locate();
  };

  useEffect(() => {
    if (!locateRequestedRef.current || !origin) return;
    locateRequestedRef.current = false;
    if (selectedCenterId === null) setFocusCenter({ lat: origin.lat, lng: origin.lng });
  }, [origin, selectedCenterId]);

  useEffect(() => {
    if (!locateRequestedRef.current || !pendingFix || selectedCenterId !== null) return;
    setFocusCenter({ lat: pendingFix.lat, lng: pendingFix.lng });
  }, [pendingFix, selectedCenterId]);

  const handleLocationAction = (action: LocationAction) => {
    switch (action) {
      case 'locate':
      case 'retry':
        handleLocateMe();
        break;
      case 'cancel':
        locateRequestedRef.current = false;
        location.cancel();
        break;
      case 'confirm':
        location.confirm();
        break;
      case 'reject':
        location.reject();
        break;
      case 'open-settings':
        location.openSettings();
        break;
    }
  };

  const locationIsSet = location.state.origin !== null;

  // Show a current fix awaiting confirmation or the accepted origin.
  const mapUserLocation = useMemo<MapUserLocation | null>(() => deviceFix ? {
    position: { lat: deviceFix.lat, lng: deviceFix.lng },
    accuracyMeters: deviceFix.accuracyMeters,
    pending: pendingFix !== null,
    identity: residentIdentity ? { ...residentIdentity, ringColor: theme.resident.accentText } : undefined,
  } : null, [deviceFix, pendingFix, residentIdentity, theme.resident.accentText]);
  const renderModeTabs = (active: boolean) => <View accessibilityRole="tablist" accessibilityLabel="Travel mode" style={styles.travelModes}>
    {TRAVEL_MODE_ORDER.map(mode => {
      const { label, icon } = TRAVEL_MODES[mode];
      const selected = mode === travelMode;
      return <Pressable key={mode} accessibilityRole="tab" accessibilityLabel={label}
        accessibilityState={{ selected }} disabled={!active}
        onPress={() => setTravelMode(mode)} style={({ pressed }) => [
          styles.travelModeButton,
          { backgroundColor: pressed ? theme.resident.pressed : selected ? theme.resident.accentSoft : theme.resident.card },
        ]}>
        <MaterialCommunityIcons name={icon} size={21} color={selected ? theme.resident.accentText : theme.resident.muted} accessible={false} />
      </Pressable>;
    })}
  </View>;
  const diagnosticProps = { routing: routing.state, route, routeSource, travelModeLabel: walkingPilot ? travelModeLabel : undefined,
    unavailableMode: selectedCenter && vehicleUnavailable ? travelModeLabel : undefined,
    connectedFailure, connectedPending, now, onChooseSegment: handleChooseSegment };
  const controls = <View style={[styles.controlRow, { bottom: controlsBottom, backgroundColor: theme.resident.card, borderColor: theme.resident.border }]}
    onLayout={event => { const height = Math.ceil(event.nativeEvent.layout.height); setControlsHeight(current => current === height ? current : height); }}>
      {resident ? <Pressable accessibilityRole="button" accessibilityLabel={mapNavHidden ? 'Show bottom tabs' : 'Hide bottom tabs'} accessibilityState={{ expanded: !mapNavHidden }} onPress={() => { Keyboard.dismiss(); setMapNavHidden(!mapNavHidden); }} style={styles.controlButton}>
        <Ionicons name={mapNavHidden ? 'chevron-up' : 'chevron-down'} size={20} color={theme.resident.text} accessible={false} />
      </Pressable> : null}
      <Pressable accessibilityRole="button" accessibilityLabel={locationIsSet ? 'Location set' : 'Location not set'}
        accessibilityHint={locationCardVisible ? 'Hide location card' : 'Show location card'}
        accessibilityState={{ expanded: locationCardVisible }}
        onPress={() => setLocationCardVisible(visible => !visible)} style={styles.controlButton}>
        {locationCardVisible ? <FloatingTabHighlight style={styles.controlHighlight} /> : null}
        <View style={styles.locationIcon} accessible={false}>
          <Ionicons name="location-outline" size={22} color={locationCardVisible ? theme.resident.accentText : theme.resident.muted} accessible={false} />
          <View testID="location-status-dot" style={[styles.locationDot, {
            backgroundColor: locationIsSet ? theme.resident.success : theme.resident.danger,
            borderColor: locationCardVisible ? theme.resident.accentSoft : theme.resident.card,
          }]} />
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Show all evacuation centers"
        accessibilityState={{ selected: !!selectedCenter, disabled: !centerPages.length }}
        disabled={!centerPages.length} onPress={handleShowAll} style={styles.controlButton}>
        {selectedCenter ? <FloatingTabHighlight style={styles.controlHighlight} /> : null}
        <Ionicons name="albums-outline" size={22} color={selectedCenter ? theme.resident.accentText : theme.resident.muted} accessible={false} />
      </Pressable>
      <MapActionButton label="Reset map to Ampid I" icon="map-outline" onPress={handleResetMap} reducedMotion={reducedMotion} />
      <MapActionButton label="Use my location" icon="navigate-outline" onPress={handleLocateMe} reducedMotion={reducedMotion} busy={locating} />
  </View>;
  const zoomControls = <View style={[styles.zoomControls, { backgroundColor: theme.resident.card, borderColor: theme.resident.border }]}>
    <Pressable accessibilityRole="button" accessibilityLabel="Zoom out" onPress={() => mapRef.current?.zoomOut()} style={styles.zoomButton}>
      <Ionicons name="remove" size={20} color={theme.resident.text} accessible={false} />
    </Pressable>
    <View style={[styles.zoomDivider, { backgroundColor: theme.resident.border }]} />
    <Pressable accessibilityRole="button" accessibilityLabel="Zoom in" onPress={() => mapRef.current?.zoomIn()} style={styles.zoomButton}>
      <Ionicons name="add" size={20} color={theme.resident.text} accessible={false} />
    </Pressable>
  </View>;
  const feedback = isLoading ? <View style={styles.feedback}><ActivityIndicator color={theme.resident.accentText} /><ThemedText type="small">Loading evacuation centers…</ThemedText></View>
    : error ? <View accessibilityLiveRegion="polite" style={[styles.feedback, { backgroundColor: theme.resident.dangerSoft }]}><ThemedText type="small" style={{ color: theme.resident.danger, flex: 1 }}>{error}</ThemedText><Pressable accessibilityRole="button" onPress={refetch} style={styles.action}><ThemedText type="smallBold" style={{ color: theme.resident.danger }}>Retry</ThemedText></Pressable></View>
    : filteredCenters.length === 0 ? <ThemedText style={styles.empty}>{searchQuery.trim() ? 'No matching centers found.' : 'No evacuation centers configured.'}</ThemedText> : null;
  const searchSurface = { backgroundColor: theme.resident.card, borderColor: theme.resident.border };
  const mapSearchOpen = view === 'map' && searchExpanded;
  const searchOffset = avoidingSearch ? searchReveal : 0;
  const expandedSearch = <View onTouchStart={resetSearchIdle}
    style={[StyleSheet.absoluteFill, styles.expandedSearchRow]}>
    <Pressable accessibilityRole="button" accessibilityLabel="Collapse center search" accessibilityState={{ expanded: true }}
      onPress={collapseSearch} style={[styles.search, styles.searchButton, styles.collapseSearchButton, searchSurface]}>
      <Ionicons name="chevron-forward" size={22} color={theme.resident.text} accessible={false} />
    </Pressable>
    <View style={[styles.search, styles.expandedSearchField, searchSurface]}>
      <View pointerEvents="none" style={[styles.searchButton, styles.searchGlyph]}>
        <Ionicons name="search-outline" size={20} color={searchQuery ? theme.resident.accentText : theme.resident.text} accessible={false} />
      </View>
      <TextInput ref={searchInput} autoFocus accessibilityLabel="Search evacuation centers" value={searchQuery} onChangeText={value => { setSearchQuery(value); resetSearchIdle(); }} onFocus={() => { resetSearchIdle(); revealSearch.current(); }} onSelectionChange={resetSearchIdle} onKeyPress={resetSearchIdle} placeholder={`Search ${centers.length} evacuation centers...`} placeholderTextColor={theme.resident.muted} style={[styles.input, { color: theme.resident.text, fontFamily: getMobileFontFamily(fontId) }]} />
      {searchQuery ? <Pressable accessibilityRole="button" accessibilityLabel="Clear center search" onPress={() => { setSearchQuery(''); resetSearchIdle(); }} style={styles.action}><Ionicons name="close" size={18} color={theme.resident.text} /></Pressable> : null}
    </View>
  </View>;
  const toolbar = <View pointerEvents="box-none" style={[styles.toolbar, styles.mapToolbar]}>
      <View style={styles.viewToggle}><SegmentedControl segments={[{ key: 'list', label: 'List' }, { key: 'map', label: 'Map' }]} activeKey={view} onChange={onViewChange} presentation="resident" compact /></View>
      <Pressable accessibilityRole="button" accessibilityLabel={nearestFirst ? 'Sorted by nearest. Change sort' : 'Default order. Change sort'} accessibilityState={{ selected: nearestFirst }} onPress={() => onNearestToggle(!nearestFirst)} style={[styles.sort, { backgroundColor: theme.resident.card, borderColor: theme.resident.border }]}>
        <Ionicons name="swap-vertical" size={14} color={theme.resident.accentText} /><ThemedText type="smallBold" style={styles.sortLabel}>{nearestFirst ? 'Nearest' : 'Default order'}</ThemedText>
      </Pressable>
      <View pointerEvents={view === 'map' ? 'auto' : 'none'} accessibilityElementsHidden={view !== 'map'} importantForAccessibility={view === 'map' ? 'auto' : 'no-hide-descendants'} style={{ opacity: view === 'map' ? 1 : 0 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={searchQuery ? 'Expand center search, filter active' : 'Expand center search'} accessibilityState={{ expanded: false }}
          onPress={() => setSearchExpanded(true)} style={[styles.search, styles.searchButton, searchSurface]}>
          <Ionicons name="search-outline" size={20} color={searchQuery ? theme.resident.accentText : theme.resident.text} accessible={false} />
        </Pressable>
      </View>
    </View>;
  return <View style={[styles.root, styles.mapRoot]}>
    {mapMounted ? <NativeAnimated.View pointerEvents={view === 'map' ? 'auto' : 'none'} accessibilityElementsHidden={view !== 'map'} importantForAccessibility={view === 'map' ? 'auto' : 'no-hide-descendants'} style={[StyleSheet.absoluteFill, styles.map, { opacity: viewProgress }]} onLayout={e => { const height = Math.round(e.nativeEvent.layout.height); setMapHeight(current => current === height ? current : height); }}>
      <View style={StyleSheet.absoluteFill} onTouchStart={() => { if (resident) setMapNavHidden(true); }}>
      <MapView ref={mapRef} markers={evacuationMarkers} center={AMPID_I_SAN_MATEO_CENTER} onMapReady={() => {
        mapReady.current = true;
        if (requestedView.current === 'map') { transitionTo('map'); focusSelected(); }
      }} onMapError={() => { mapReady.current = true; transitionTo(requestedView.current); }} boundary={boundary}
        userLocation={mapUserLocation} kindColors={{ evacuation: theme.resident.warning }} style={{ flex: 1 }} onMarkerTap={handleMarkerTap}
        showTiles={showTiles} packMap={pack?.map ?? null} roadClosures={roadClosures} routeSet={routeSet} routePadding={routePadding}
        presentation={{ selectedMarkerId: selectedCenter?.id ?? null, padding: routePadding, attributionBottom: resident ? systemBottomInset : 0,
          reducedMotion, surface: theme.resident.card, text: theme.resident.text, border: theme.resident.border, fontFamily: getMobileFontFamily(fontId) ?? 'sans-serif' }}
        onBackgroundTap={() => { if (resident) setMapNavHidden(true); if (!walkingPilot) dismissCenter(); }} />
      </View>
      <View style={[styles.overlay, { bottom: navBottom }]} onLayout={event => { const height = Math.ceil(event.nativeEvent.layout.height); setOverlayHeight(current => current === height ? current : height); }}>
        <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={{ maxHeight: Math.max(44, mapHeight - coveredTop - navBottom - (routeSet ? 120 : 24)) }} contentContainerStyle={styles.overlayContent}>
          {feedback}
          {selectedCenterId && !selectedCenter ? <View style={[styles.rankedCard, { backgroundColor: theme.resident.card, borderColor: theme.resident.border }]}>
            <ThemedText type="small" accessibilityLiveRegion="polite">{isLoading ? 'Checking selected center…' : 'The selected center is unavailable.'}</ThemedText>
            <Pressable accessibilityRole="button" onPress={dismissCenter} style={styles.controlButton}>
              <ThemedText type="smallBold">Clear selection</ThemedText>
            </Pressable>
          </View> : null}
          {locationCardVisible ? <LocationStatusCard state={location.state} onAction={handleLocationAction} reducedMotion={reducedMotion} showReady /> : null}
          {selectedCenter ? (
            <View onLayout={event => setCenterPageWidth(event.nativeEvent.layout.width)}>
              {centerPageWidth > 0 ? <ScrollView ref={centerPager} horizontal pagingEnabled nestedScrollEnabled showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled" onTouchStart={() => { userPaging.current = true; }}
                onScrollBeginDrag={() => { userPaging.current = true; }} onScroll={handlePageScroll} scrollEventThrottle={16}
                onScrollEndDrag={event => settlePage(event.nativeEvent.contentOffset.x, false)}
                onMomentumScrollEnd={event => settlePage(event.nativeEvent.contentOffset.x, true)}
                contentContainerStyle={styles.centerPages} testID="evacuation-center-cards">
                {centerPages.map((center, index) => {
                  const active = center.id === selectedCenterId;
                  return <View key={center.id} style={{ width: centerPageWidth }} pointerEvents={active ? 'auto' : 'none'}
                    accessibilityElementsHidden={!active} importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}>
                    <CenterDetailCard showWalkingSummary={travelMode === 'walking'}
                      name={center.name} address={center.address ?? 'No address'} distanceKm={center.distanceMeters === undefined ? undefined : center.distanceMeters / 1000}
                      walkingTimeMins={center.estimatedMinutes} isRoadRoute={bestRoute?.centerId === center.id}
                      currentOccupancy={center.current_occupancy} capacity={center.capacity} modeControls={renderModeTabs(active)}
                      navigation={centerPages.length > 1 ? <View style={styles.travelModes}>
                        <Pressable accessibilityRole="button" accessibilityLabel="Previous evacuation center" disabled={!active || index === 0}
                          onPress={() => selectPage(index - 1)} style={styles.travelModeButton}>
                          <Ionicons name="arrow-back-outline" size={22} color={index === 0 ? theme.resident.muted : theme.resident.accentText} accessible={false} />
                        </Pressable>
                        <Pressable accessibilityRole="button" accessibilityLabel="Next evacuation center" disabled={!active || index === centerPages.length - 1}
                          onPress={() => selectPage(index + 1)} style={styles.travelModeButton}>
                          <Ionicons name="arrow-forward-outline" size={22} color={index === centerPages.length - 1 ? theme.resident.muted : theme.resident.accentText} accessible={false} />
                        </Pressable>
                      </View> : null} />
                  </View>;
                })}
              </ScrollView> : null}
            </View>
          ) : null}
          {routeSet && route.status === 'done' ? (
            <View accessibilityLiveRegion="polite" style={[styles.rankedCard, { backgroundColor: theme.resident.card, borderColor: theme.resident.border }]} testID={`ranked-compute-ms-${route.computeMs}`}>
              <View style={styles.routeLegend}>
                {(ranked?.status === 'ok' ? ranked.paths : bestRoute ? [bestRoute] : []).map((path, index) => (
                  <View key={index} style={styles.routeLegendItem}
                    testID={['ranked-route', travelMode, route.result.provenance.graphVersion, route.result.provenance.conditionsRevision, selectedCenterId, index + 1, ...path.edgeIds].join('|')}>
                    <View style={[styles.routeNumber, { backgroundColor: ROUTE_COLORS[index] }]}>
                      <ThemedText style={styles.routeNumberText}>{index + 1}</ThemedText>
                    </View>
                    <ThemedText type="small" style={styles.routeMetric} accessibilityLabel={`Route ${index + 1}${index === 0 ? ', recommended' : ''}, ${Math.round(path.distanceMeters)} meters${path.durationSeconds === null ? '' : `, ${Math.max(1, Math.round(path.durationSeconds / 60))} minutes`}`}>
                      {path.durationSeconds === null ? `${Math.round(path.distanceMeters)} m` : `${Math.max(1, Math.round(path.durationSeconds / 60))} min`}
                    </ThemedText>
                  </View>
                ))}
              </View>
              {walkingPilot ? <ThemedText type="small">Pilot routes use synthetic flood depths.</ThemedText> : null}
              {ranked?.status === 'ok' && routeSet.routes.length < 3 ? <ThemedText type="small">Only {routeSet.routes.length} eligible {routeSet.routes.length === 1 ? 'route' : 'routes'} to this center.</ThemedText> : null}
            </View>
          ) : null}
          {personalBlocks.enabled && (bestRoute?.edgeIds.length || personalBlocks.ids.length > 0 || personalBlocks.error || (selectedCenterId !== null && !personalBlocks.ready)) ? (
            <View style={[styles.rankedCard, { backgroundColor: theme.resident.card, borderColor: theme.resident.border }]}>
              {personalBlocks.error ? <ThemedText type="small" accessibilityLiveRegion="polite">{personalBlocks.error}</ThemedText> : null}
              {!personalBlocks.ready && !personalBlocks.error ? <ThemedText type="small" accessibilityLiveRegion="polite">
                {personalBlocks.saving ? 'Updating your avoided segments…' : 'Loading your avoided segments…'}
              </ThemedText> : null}
              {personalBlocks.error && !personalBlocks.ready && !personalBlocks.saving ? (
                <Pressable accessibilityRole="button" onPress={personalBlocks.reload} style={styles.avoidanceAction}>
                  <ThemedText type="smallBold" style={{ color: theme.resident.accentText }}>Retry loading avoided segments</ThemedText>
                </Pressable>
              ) : null}
              {personalBlocks.ready && bestRoute && bestRoute.edgeIds.length > 0 ? (
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: showAvoidance }}
                  onPress={() => setShowAvoidance(value => !value)} style={styles.avoidanceAction}>
                  <ThemedText type="smallBold" style={{ color: theme.resident.accentText }}>Avoid a segment on this route</ThemedText>
                </Pressable>
              ) : null}
              {avoidableSegments.map(segment => (
                <Pressable key={segment.id} accessibilityRole="button" accessibilityLabel={`Avoid segment ${segment.label}`}
                  onPress={() => { personalBlocks.avoid(segment.id); setShowAvoidance(false); }} style={styles.avoidanceAction}>
                  <ThemedText type="small">{segment.label}</ThemedText>
                </Pressable>
              ))}
              {!personalBlocks.saving && (personalBlocks.ids.length > 0 || (personalBlocks.error && !personalBlocks.ready)) ? (
                <Pressable accessibilityRole="button" onPress={personalBlocks.clear} style={styles.avoidanceAction}>
                  <ThemedText type="smallBold" style={{ color: theme.resident.accentText }}>Clear my avoided segments</ThemedText>
                </Pressable>
              ) : null}
              {showAvoidance || personalBlocks.ids.length > 0 ? <ThemedText type="small" themeColor="textSecondary">
                {personalBlocks.ids.length > 0 ? `${personalBlocks.ids.length} avoided on this device. ` : ''}This only affects your routes.
              </ThemedText> : null}
            </View>
          ) : null}
        </ScrollView>
      </View>
      {controls}
    </NativeAnimated.View> : null}
    {listMounted ? <NativeAnimated.ScrollView pointerEvents={view === 'list' ? 'auto' : 'none'} accessibilityElementsHidden={view !== 'list'} importantForAccessibility={view === 'list' ? 'auto' : 'no-hide-descendants'} style={[StyleSheet.absoluteFill, { backgroundColor: theme.background, opacity: viewProgress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]} contentContainerStyle={[styles.list, { paddingTop: toolbarClearance, paddingBottom: resident ? fullTabInset + 20 : 20 }]} keyboardShouldPersistTaps="handled">
      <ThemedText type="small" themeColor="textSecondary">Showing {filteredCenters.length} Locations</ThemedText>
      <LocationStatusCard state={location.state} onAction={handleLocationAction} reducedMotion={reducedMotion} />
      <OfflineRouteCard {...diagnosticProps} dense />
      {feedback}
      <View style={[styles.group, { backgroundColor: theme.resident.card, borderColor: theme.resident.border }]}>
        {filteredCenters.map(center => <Pressable key={center.id} accessibilityRole="button" accessibilityLabel={`View ${center.name} on map`} onPress={() => selectCenter(center)}>
          <EvacuationCenterCard name={center.name} address={center.address ?? ''} distanceKm={center.distanceMeters === undefined ? undefined : center.distanceMeters / 1000} estimatedMinutes={center.estimatedMinutes} currentOccupancy={center.current_occupancy} capacity={center.capacity} facilities={center.facilities} verified={center.verified} />
        </Pressable>)}
      </View>
    </NativeAnimated.ScrollView> : null}
    <View pointerEvents="box-none" style={[styles.topControls, searchOffset > 0 && { top: 12 - searchOffset }]}>
      <View pointerEvents="box-none" testID="centers-search-toolbar">
        <View pointerEvents={mapSearchOpen ? 'none' : 'box-none'} accessibilityElementsHidden={mapSearchOpen}
          importantForAccessibility={mapSearchOpen ? 'no-hide-descendants' : 'auto'} style={mapSearchOpen && styles.hiddenToolbar}
          onLayout={e => { const height = Math.ceil(e.nativeEvent.layout.height); setTopControlsHeight(current => current === height ? current : height); revealSearch.current(); }}>
          {toolbar}
        </View>
        {mapSearchOpen ? expandedSearch : null}
      </View>
      {mapMounted ? <View pointerEvents="box-none" style={[styles.mapActions, view !== 'map' && styles.hiddenMapActions, searchOffset > 0 && { marginTop: searchOffset }]}>
        <View pointerEvents="box-none" style={styles.routingStatus}>
          <OfflineRouteCard {...diagnosticProps} compact maxDetailsHeight={Math.max(60, Math.min(180, Math.round(mapHeight / 3) - 46))} />
        </View>
        <View pointerEvents={mapSearchOpen ? 'none' : 'auto'} accessibilityElementsHidden={mapSearchOpen}
          importantForAccessibility={mapSearchOpen ? 'no-hide-descendants' : 'auto'} style={mapSearchOpen && styles.hiddenToolbar}>
          <RainfallAdvisory active={routeActive && view === 'map' && !mapSearchOpen} />
        </View>
        {zoomControls}
      </View> : null}
    </View>
  </View>;
}
function MapActionButton({ label, icon, onPress, reducedMotion, busy = false }: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  reducedMotion: boolean;
  busy?: boolean;
}) {
  const { resident } = useTheme();
  const [highlighted, setHighlighted] = useState(false);
  const opacity = useRef(new NativeAnimated.Value(0)).current;
  const fade = useRef<ReturnType<typeof NativeAnimated.timing> | null>(null);

  useEffect(() => () => fade.current?.stop(), []);

  const handlePress = () => {
    fade.current?.stop();
    opacity.setValue(1);
    setHighlighted(true);
    fade.current = NativeAnimated.timing(opacity, {
      toValue: 0,
      delay: 3_000,
      duration: reducedMotion ? 0 : 180,
      isInteraction: false,
      useNativeDriver: true,
    });
    fade.current.start(({ finished }) => {
      if (finished) setHighlighted(false);
    });
    onPress();
  };

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ disabled: busy, busy }} disabled={busy}
      onPress={handlePress} style={styles.controlButton}>
      {highlighted ? <NativeAnimated.View pointerEvents="none" style={[styles.controlHighlight, { position: 'absolute', opacity }]}>
        <FloatingTabHighlight style={StyleSheet.absoluteFill} />
      </NativeAnimated.View> : null}
      <Ionicons name={icon} size={22} color={highlighted ? resident.accentText : resident.muted} accessible={false} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 0, marginHorizontal: -24, marginBottom: -16 },
  mapRoot: { marginTop: -Spacing.three },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 16, paddingBottom: 6, marginTop: -8 },
  viewToggle: { flex: 1, maxWidth: 168, minWidth: 0 },
  sort: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, flexShrink: 1 },
  sortLabel: { flexShrink: 1 },
  list: { paddingHorizontal: 16, gap: 8 }, group: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  map: { flex: 1, minHeight: 220, overflow: 'hidden' },
  topControls: { position: 'absolute', top: 12, left: 16, right: 16, gap: 8, zIndex: 2 },
  hiddenToolbar: { opacity: 0 },
  mapToolbar: { paddingHorizontal: 0, paddingBottom: 0, marginTop: 0 },
  search: { alignSelf: 'flex-start', borderRadius: 24, borderWidth: 1, minHeight: 46, flexDirection: 'row', alignItems: 'center', elevation: 4 },
  expandedSearchRow: { flexDirection: 'row', alignItems: 'stretch', gap: 6 },
  collapseSearchButton: { alignSelf: 'stretch', borderRadius: 14 },
  expandedSearchField: { flex: 1, minWidth: 0, alignSelf: 'stretch' },
  searchButton: { width: 44, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  searchGlyph: { minHeight: 0 },
  input: { flex: 1, minWidth: 0, alignSelf: 'stretch', paddingVertical: 8 },
  overlay: { position: 'absolute', left: 16, right: 16 }, overlayContent: { gap: 6 },
  controlRow: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'stretch', paddingHorizontal: 4, borderRadius: 24, borderWidth: 1, overflow: 'hidden' },
  controlButton: { flex: 1, minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: Spacing.half, paddingHorizontal: Spacing.one, paddingVertical: Spacing.one },
  controlHighlight: { width: 40, height: 40 },
  locationIcon: { position: 'relative', width: 22, height: 22 },
  locationDot: { position: 'absolute', top: -1, right: -3, width: 10, height: 10, borderRadius: 5, borderWidth: 1.5 },
  zoomButton: { width: 44, minHeight: 44, flexShrink: 0, justifyContent: 'center', alignItems: 'center' },
  mapActions: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  hiddenMapActions: { display: 'none' },
  routingStatus: { flex: 1, minWidth: 0 },
  zoomControls: { flexShrink: 0, flexDirection: 'row', alignItems: 'center', borderRadius: 24, borderWidth: 1, elevation: 4 },
  zoomDivider: { width: StyleSheet.hairlineWidth, height: 20 },
  action: { minWidth: 44, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 8 },
  rankedCard: { borderWidth: 1, borderRadius: 16, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  avoidanceAction: { minHeight: 44, justifyContent: 'center' },
  centerPages: { alignItems: 'flex-start' },
  travelModes: { flexDirection: 'row', alignItems: 'center' },
  travelModeButton: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  routeLegend: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  routeLegendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  routeNumber: { width: 22, height: 22, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  routeNumberText: { color: '#FFFFFF', fontSize: 12, lineHeight: 16, fontWeight: '700' },
  routeMetric: { flexShrink: 1 },
  feedback: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, padding: 12 }, empty: { padding: 12, fontSize: 13 },
});
