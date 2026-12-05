import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';
import { colors, radius, spacing } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

interface StatTileProps {
  icon: IconName;
  value: string | number;
  label: string;
  tint?: string;
  tintBg?: string;
}

export function StatTile({
  icon,
  value,
  label,
  tint = colors.primary,
  tintBg = colors.primarySoft,
}: StatTileProps) {
  return (
    <View style={styles.wrap}>
      <View style={[styles.icon, { backgroundColor: tintBg }]}>
        <Ionicons name={icon} size={16} color={tint} />
      </View>
      <Text variant="h2" style={styles.value}>
        {value}
      </Text>
      <Text variant="tiny" color={colors.textMuted} weight="600" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 2,
  },
  icon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  value: { letterSpacing: -0.5 },
});
