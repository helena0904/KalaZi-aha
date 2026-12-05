import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/Text';
import { colors, radius, spacing } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  fg?: string;
  bg?: string;
  size?: 'sm' | 'md';
}

export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  fg,
  bg,
  size = 'md',
}: ChipProps) {
  const activeFg = fg ?? colors.primary;
  const activeBg = bg ?? colors.primarySoft;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      disabled={!onPress}
      style={[
        styles.base,
        size === 'sm' && styles.sm,
        {
          backgroundColor: selected ? activeBg : colors.bgElevated,
          borderColor: selected ? activeFg : colors.border,
        },
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={size === 'sm' ? 12 : 14}
          color={selected ? activeFg : colors.textMuted}
        />
      ) : null}
      <Text
        variant={size === 'sm' ? 'tiny' : 'small'}
        weight="700"
        color={selected ? activeFg : colors.textMuted}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  sm: { paddingVertical: 5, paddingHorizontal: spacing.sm },
});
