import { Ionicons } from '@expo/vector-icons';
import { describeDeviceLocation, type DeviceLocationState, type LocationAction } from '@barangayan/shared';
import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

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
  if (state.pending?.fix.source === 'last-known') return null;

  const ready = showReady && state.status === 'ready' && state.origin?.fixSource === 'current';
  const message = describeDeviceLocation(state, 'android') ?? (ready ? {
    title: 'Your location is set', tone: 'info' as const, detail: null, busy: false, actions: [],
  } : null);
  if (!message) return null;

  const surface = { backgroundColor: theme.resident.card, borderColor: theme.resident.border };
  const unset = state.status === 'idle';
  const searching = state.status === 'locating' || state.status === 'requesting-permission';
  const timedOut = state.status === 'timed-out';
  if (unset || searching || timedOut || ready) {
    const action = searching ? 'cancel' : message.actions[0];
    const title = searching ? 'Finding your location..' : message.title;
    const showIcon = !searching;
    return (
      <View
        style={[surface, style, styles.statusPill, showIcon && styles.pillWithIcon]}
        testID={ready ? 'location-ready-status' : unset ? 'location-unset-status' : timedOut ? 'location-timeout-status' : 'location-search-status'}>
        {showIcon ? (
          <Ionicons
            name={ready ? 'checkmark-circle-outline' : TONE_ICONS[message.tone]}
            size={16}
            color={ready ? theme.resident.success : unset ? theme.resident.accentText : theme.resident.danger}
            accessible={false}
          />
        ) : null}
        <ThemedText
          type="smallBold"
          numberOfLines={showIcon ? 2 : 1}
          accessibilityLiveRegion="polite"
          accessibilityLabel={!searching && message.detail ? `${title} ${message.detail}` : title}
          style={styles.pillTitle}>
          {title}
        </ThemedText>
        {action ? (
          <Pressable accessibilityRole="button" onPress={() => onAction(action)} style={styles.pillAction}>
            {searching ? (
              <ThemedText type="smallBold" style={{ color: theme.resident.accentText }}>{ACTION_LABELS[action]}</ThemedText>
            ) : (
              <View style={[styles.filledAction, unset && styles.locateAction, { backgroundColor: theme.resident.accent }]}>
                <ThemedText type="smallBold" style={[styles.filledLabel, { color: theme.resident.onAccent }]}>{ACTION_LABELS[action]}</ThemedText>
              </View>
            )}
          </Pressable>
        ) : null}
        {searching ? <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={styles.loader} testID="location-search-loader">
          {reducedMotion ? (
            <View style={styles.staticLoader} />
          ) : (
            <Image
              source={require('../../assets/images/location-loader.gif')}
              style={StyleSheet.absoluteFill}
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
        {message.busy ? (
          <ActivityIndicator size="small" color={theme.resident.accentText} />
        ) : (
          <Ionicons name={TONE_ICONS[message.tone]} size={18} color={iconColor} />
        )}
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
  pillTitle: { flex: 1, minWidth: 0 },
  pillAction: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filledAction: { minWidth: 68, minHeight: 32, paddingHorizontal: 10, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  locateAction: { minWidth: 100 },
  filledLabel: { fontSize: 11, lineHeight: 16 },
  loader: { position: 'absolute', left: 26, right: 26, bottom: Spacing.half, height: 6, justifyContent: 'center' },
  staticLoader: { height: 3, borderRadius: 2, backgroundColor: '#0F6E5B' },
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
