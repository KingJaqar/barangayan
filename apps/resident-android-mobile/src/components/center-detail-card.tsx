import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { centerOccupancy } from '@/lib/center-presentation';

interface CenterDetailCardProps {
  name: string;
  address: string;
  distanceKm?: number;
  walkingTimeMins?: number;
  currentOccupancy: number;
  capacity: number | null;
  isRoadRoute: boolean;
  modeControls: ReactNode;
  navigation?: ReactNode;
  showWalkingSummary: boolean;
}

export function CenterDetailCard({
  name, address, distanceKm, walkingTimeMins, currentOccupancy, capacity,
  isRoadRoute, modeControls, navigation, showWalkingSummary,
}: CenterDetailCardProps) {
  const { resident } = useTheme();
  const occupancy = centerOccupancy(currentOccupancy, capacity);
  const barColor = resident[occupancy.tone];
  const badgeBg = occupancy.tone === 'muted' ? resident.surface : resident[`${occupancy.tone}Soft`];
  const badgeText = occupancy.percent === null ? 'Capacity unknown' : occupancy.percent >= 100 ? 'FULL' : `${occupancy.percent}% full`;
  const capacityText = capacity !== null && capacity > 0 ? `${currentOccupancy.toLocaleString()} / ${capacity.toLocaleString()}` : null;
  const hasWalkingEstimate = distanceKm !== undefined && Number.isFinite(distanceKm) && distanceKm >= 0
    && walkingTimeMins !== undefined && walkingTimeMins > 0;
  const walkingSummary = hasWalkingEstimate
    ? `${walkingTimeMins} min · ${distanceKm.toFixed(1)} km${isRoadRoute ? '' : ' (est.)'}`
    : 'Walking distance unavailable';

  return (
    <View style={[styles.card, { backgroundColor: resident.card, borderColor: resident.border }]}>
      <View style={styles.heading}>
        <ThemedText type="smallBold" accessibilityRole="header" numberOfLines={2} style={styles.name}>{name}</ThemedText>
        <ThemedText type="small" numberOfLines={2} themeColor="textSecondary">{address}</ThemedText>
      </View>
      <View style={styles.modeRow}>
        {showWalkingSummary ? (
          <ThemedText type="smallBold" numberOfLines={2} style={styles.walkingSummary}>{walkingSummary}</ThemedText>
        ) : null}
        {modeControls}
      </View>
      <View style={[styles.footer, { borderColor: resident.border }]}>
        <View style={styles.occupancy}>
          <View style={styles.metaRow}>
            <ThemedText type="smallBold" style={[styles.badge, { color: barColor, backgroundColor: badgeBg }]}>{badgeText}</ThemedText>
            {capacityText ? <ThemedText type="smallBold" themeColor="textSecondary">{capacityText}</ThemedText> : null}
          </View>
          {occupancy.percent !== null ? (
            <View style={[styles.track, { backgroundColor: resident.surface }]}>
              <View style={[styles.track, { width: `${occupancy.fill}%` as const, backgroundColor: barColor }]} />
            </View>
          ) : null}
        </View>
        {navigation}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 7, gap: Spacing.one },
  heading: { gap: Spacing.half },
  name: { fontSize: 16, lineHeight: 21 },
  modeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', columnGap: Spacing.one },
  walkingSummary: { flex: 1, minWidth: 0, fontSize: 13, lineHeight: 18 },
  footer: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.one, gap: Spacing.one },
  occupancy: { flex: 1, minWidth: 0, gap: Spacing.one },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.one },
  badge: { paddingHorizontal: 6, borderRadius: 7, overflow: 'hidden', fontSize: 12, lineHeight: 19 },
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
});
