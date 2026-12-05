import { type ReactNode } from 'react';
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { colors, radius, spacing } from '@/theme';

interface CardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  tone?: 'default' | 'elevated' | 'soft' | 'transparent';
}

export function Card({ children, style, padded = true, tone = 'default' }: CardProps) {
  return (
    <View
      style={[
        styles.base,
        padded && styles.padded,
        tone === 'elevated' && styles.elevated,
        tone === 'soft' && styles.soft,
        tone === 'transparent' && styles.transparent,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  padded: { padding: spacing.md },
  elevated: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.borderStrong,
  },
  soft: { backgroundColor: colors.bgElevated, borderColor: colors.border },
  transparent: { backgroundColor: 'transparent', borderColor: 'transparent' },
});
