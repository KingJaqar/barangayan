import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useRainfallAdvisory } from '@/hooks/use-rainfall-advisory';
import { useTheme } from '@/hooks/use-theme';
import { MANILA_TIME_ZONE } from '@/lib/rainfall-advisory';

const sampleTime = new Intl.DateTimeFormat('en-PH', {
  timeZone: MANILA_TIME_ZONE, dateStyle: 'medium', timeStyle: 'short',
});

const LEVEL_LABELS = ['No warning', 'Heavy rain', 'Intense rain', 'Torrential rain'];

export function RainfallAdvisory({ active }: { active: boolean }) {
  const { resident } = useTheme();
  const { configured, loading, failed, reading, stale, refresh } = useRainfallAdvisory(active);
  const [open, setOpen] = useState(false);
  const current = stale ? null : reading;
  const status = stale ? 'Stale' : current ? `Level ${current.level}` : loading ? 'Loading…' : 'Unavailable';
  const levelColors = [resident.accentText, resident.rainfallYellow, resident.warning, resident.danger];
  const color = stale ? resident.warning : levelColors[current?.level ?? 0];

  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={`Rainfall advisory, ${status}`}
      onPress={() => setOpen(true)} style={({ pressed }) => [
        styles.summary, { backgroundColor: pressed ? resident.pressed : resident.card, borderColor: resident.border },
      ]}>
      <ThemedText type="smallBold">Rainfall</ThemedText>
      <ThemedText type="small" style={{ color }} accessibilityLiveRegion="polite">{status}</ThemedText>
    </Pressable>
    <Modal visible={open && active} transparent onRequestClose={() => setOpen(false)}>
      <View style={[styles.backdrop, { backgroundColor: resident.scrim }]}>
        <View accessibilityViewIsModal style={[styles.panel, { backgroundColor: resident.card }]}>
          <ScrollView contentContainerStyle={styles.details}>
            <ThemedText type="heading" accessibilityRole="header">Ampid I rainfall advisory</ThemedText>
            <ThemedText type="smallBold" accessibilityLiveRegion="polite" style={{ color }}>
              {stale ? 'Rainfall information is not current.'
                : current ? `Level ${current.level} · ${LEVEL_LABELS[current.level]}`
                : loading ? 'Checking rainfall…' : 'Rainfall information is unavailable.'}
            </ThemedText>
            {reading ? <>
              <ThemedText type="small" style={{ color: resident.muted }}>
                {stale ? 'Last reading' : 'Sample time'} · {sampleTime.format(reading.hour)} (Asia/Manila)
              </ThemedText>
              <ThemedText type="small">Latest completed hour · {reading.r1} mm</ThemedText>
              <ThemedText type="small">Heaviest forecast hour in the next 3 hours · {reading.f3} mm</ThemedText>
            </> : null}
            {failed && current ? <ThemedText type="small">Update unavailable. Showing the last accepted reading.</ThemedText> : null}
            <ThemedText type="small" style={{ color: resident.muted }}>Weather data by Open-Meteo (ECMWF IFS). Follow official DRRM alerts.</ThemedText>
            <View style={styles.actions}>
              {configured ? <Pressable accessibilityRole="button" disabled={loading} onPress={() => void refresh()} style={styles.action}>
                <ThemedText type="smallBold" style={{ color: loading ? resident.muted : resident.accentText }}>
                  {loading ? 'Checking…' : 'Refresh rainfall'}
                </ThemedText>
              </Pressable> : null}
              <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={styles.action}>
                <ThemedText type="smallBold" style={{ color: resident.accentText }}>Close</ThemedText>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  summary: { minHeight: 44, borderRadius: 12, paddingHorizontal: Spacing.two, borderWidth: 1, justifyContent: 'center' },
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.four },
  panel: { width: '100%', maxWidth: 440, maxHeight: '90%', borderRadius: 16 },
  details: { padding: Spacing.three, gap: Spacing.two },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: Spacing.two },
  action: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.two },
});
