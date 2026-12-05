import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/Text';
import { colors, radius, spacing } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

interface BadgeProps {
  label: string;
  fg?: string;
  bg?: string;
  icon?: IconName;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
}

export function Badge({
  label,
  fg = colors.primary,
  bg = colors.primarySoft,
  icon,
  size = 'sm',
  style,
}: BadgeProps) {
  return (
    <View
      style={[
        styles.base,
        { backgroundColor: bg },
        size === 'md' && styles.md,
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={size === 'md' ? 13 : 11} color={fg} /> : null}
      <Text
        variant="tiny"
        color={fg}
        weight="700"
        numberOfLines={1}
        style={styles.label}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  md: { paddingHorizontal: spacing.sm, paddingVertical: 5 },
  label: { letterSpacing: 0.2 },
});
