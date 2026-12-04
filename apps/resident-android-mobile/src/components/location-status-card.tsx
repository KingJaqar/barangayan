import { Ionicons } from '@expo/vector-icons';
import { describeDeviceLocation, type DeviceLocationState, type FixConcern, type LocationAction } from '@barangayan/shared';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const ACTION_LABELS: Record<LocationAction, string> = {
  locate: 'Use my location',
  retry: 'Try again',
  cancel: 'Stop',
  confirm: 'Use this location',
  reject: 'Discard',
  'open-settings': 'Open settings',
};

const TONE_ICONS = {
  info: 'navigate-outline',
  warning: 'alert-circle-outline',
  error: 'close-circle-outline',
} as const;

const CONFIRMATION_REASONS: Record<FixConcern, string> = {
  'last-known': 'Last known location',
  stale: 'Older reading',
  inaccurate: 'Low accuracy',
  'accuracy-unknown': 'Accuracy unknown',
  'approximate-permission': 'Approximate location',
};

/** Device-location state and its actions for the Centers screen (DRRM routing plan R1). */
export function LocationStatusCard({
  state,
  onAction,
  reducedMotion,
  showReady = false,
  style,
}: {
  state: DeviceLocationState;
  onAction: (action: LocationAction) => void;
  reducedMotion: boolean;
  showReady?: boolean;
  style?: ViewStyle;
}) {
  const theme = useTheme();
  const ready = showReady && state.status === 'ready' && state.origin?.fixSource === 'current';
  const message = describeDeviceLocation(state, 'android') ?? (ready ? {
    title: 'Your location is set', tone: 'info' as const, detail: null, busy: false, actions: [],
  } : null);
  if (!message) return null;

  const surface = { backgroundColor: theme.resident.card, borderColor: theme.resident.border };
  const unset = state.status === 'idle';
  const searching = state.status === 'locating' || state.status === 'requesting-permission';
  const timedOut = state.status === 'timed-out';
  const confirming = state.status === 'confirmation-required';
  if (unset || searching || timedOut || ready || confirming) {
    const actions = searching ? ['cancel'] as const : ready ? ['locate'] as const : message.actions;
    const title = searching ? 'Finding your location..' : message.title;
    const showIcon = !searching && !confirming;
    return (
      <View
        style={[surface, style, styles.statusPill, showIcon && styles.pillWithIcon, confirming && styles.confirmationPill]}
        testID={confirming ? 'location-confirmation-status' : ready ? 'location-ready-status' : unset ? 'location-unset-status' : timedOut ? 'location-timeout-status' : 'location-search-status'}>
        {showIcon ? (
          <Ionicons
            name={ready ? 'checkmark-circle-outline' : TONE_ICONS[message.tone]}
            size={16}
            color={ready ? theme.resident.success : unset ? theme.resident.accentText : theme.resident.danger}
            accessible={false}
          />
        ) : null}
        <View style={styles.pillTitle}>
          <ThemedText
            type="smallBold"
            numberOfLines={searching ? 1 : 2}
            accessibilityLiveRegion="polite"
            accessibilityLabel={!searching && message.detail ? `${title} ${message.detail}` : title}
            style={confirming && styles.confirmationTitle}>
            {title}
          </ThemedText>
          {confirming && state.pending?.concerns.length ? (
            <ThemedText type="small" numberOfLines={1} accessible={false}
              style={[styles.confirmationReason, { color: theme.resident.muted }]}>
              {state.pending.concerns.map(concern => CONFIRMATION_REASONS[concern]).join(' · ')}
            </ThemedText>
          ) : null}
        </View>
        {actions.map(action => (
          <Pressable key={action} accessibilityRole="button"
            accessibilityLabel={ready ? 'Refresh' : ACTION_LABELS[action]}
            onPress={() => onAction(action)} style={styles.pillAction}>
            {confirming && action === 'open-settings' ? (
              <Ionicons name="settings-outline" size={16} color={theme.resident.muted} accessible={false} />
            ) : searching || action === 'reject' ? (
              <ThemedText type="smallBold" style={{ color: theme.resident.accentText }}>{ACTION_LABELS[action]}</ThemedText>
            ) : (
              <View style={[styles.filledAction, unset && styles.locateAction, confirming && styles.confirmAction, { backgroundColor: theme.resident.accent }]}>
                <ThemedText type="smallBold" style={[styles.filledLabel, { color: theme.resident.onAccent }]}>
                  {ready ? 'Refresh' : confirming ? 'Use' : ACTION_LABELS[action]}
                </ThemedText>
              </View>
            )}
          </Pressable>
        ))}
        {searching || (confirming && message.busy) ? <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={styles.loader} testID="location-search-loader">
          {reducedMotion ? (
            <View style={[styles.staticLoader, { backgroundColor: theme.resident.success }]} />
          ) : (
            <Image
              source={require('../../assets/images/location-loader.gif')}
              style={[StyleSheet.absoluteFill, styles.loaderLight]}
              contentFit="fill"
              autoplay
              accessible={false}
            />
          )}
        </View> : null}
      </View>
    );
  }

  const iconColor = message.tone === 'info' ? theme.resident.accentText : theme.resident.danger;

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.card, surface, style]}>
      <View style={styles.headerRow}>
        <Ionicons name={TONE_ICONS[message.tone]} size={18} color={iconColor} />
        <View style={styles.textColumn}>
          <ThemedText type="smallBold">{message.title}</ThemedText>
          {message.detail ? (
            <ThemedText type="small" themeColor="textSecondary">
              {message.detail}
            </ThemedText>
          ) : null}
        </View>
      </View>
      {message.actions.length > 0 ? (
        <View style={styles.actionsRow}>
          {message.actions.map((action, index) => {
            const primary = index === 0;
            return (
              <Pressable
                key={action}
                accessibilityRole="button"
                onPress={() => onAction(action)}
                style={[
                  styles.actionButton,
                  primary
                    ? { backgroundColor: theme.primary, borderColor: theme.primary }
                    : { borderColor: theme.resident.border },
                ]}>
                <ThemedText type="smallBold" style={{ color: primary ? theme.resident.onAccent : theme.text }}>
                  {ACTION_LABELS[action]}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  statusPill: {
    height: 48,
    borderWidth: 1,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.three,
    paddingRight: Spacing.two,
  },
  pillWithIcon: { gap: Spacing.two },
  confirmationPill: { height: 'auto', minHeight: 48, gap: Spacing.one, paddingVertical: 1 },
  pillTitle: { flex: 1, minWidth: 0 },
  confirmationTitle: { lineHeight: 15 },
  confirmationReason: { fontSize: 11, lineHeight: 13 },
  pillAction: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filledAction: { minWidth: 68, minHeight: 32, paddingHorizontal: 10, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  locateAction: { minWidth: 100 },
  confirmAction: { minWidth: 44, minHeight: 28 },
  filledLabel: { fontSize: 11, lineHeight: 16 },
  loader: { position: 'absolute', left: 26, right: 26, bottom: Spacing.half, height: 6, justifyContent: 'center' },
  loaderLight: { opacity: 0.65 },
  staticLoader: { height: 3, borderRadius: 2, opacity: 0.65 },
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: Spacing.three - 4,
    gap: Spacing.two,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  textColumn: {
    flex: 1,
    gap: Spacing.half,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  actionButton: {
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
