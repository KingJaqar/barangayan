import type { ComponentProps } from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';

export function FloatingTabHighlight({ style }: { style?: ComponentProps<typeof Animated.View>['style'] }) {
  const { resident } = useTheme();
  return <Animated.View pointerEvents="none" testID="floating-tab-highlight" style={[styles.highlight, { backgroundColor: resident.accentSoft }, style]} />;
}

const styles = StyleSheet.create({
  highlight: { position: 'absolute', borderRadius: 24 },
});
