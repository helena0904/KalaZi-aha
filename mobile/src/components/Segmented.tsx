import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';
import { colors, radius, spacing } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export interface SegmentOption {
  label: string;
  value: string;
  icon?: IconName;
}

interface SegmentedProps {
  options: SegmentOption[];
  value: string;
  onChange: (value: string) => void;
  scroll?: boolean;
}

export function Segmented({ options, value, onChange, scroll = false }: SegmentedProps) {
  const content = (
    <View style={styles.wrap}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            style={[styles.item, scroll && styles.itemScroll, active && styles.itemActive]}
          >
            {option.icon ? (
              <Ionicons
                name={option.icon}
                size={14}
                color={active ? colors.text : colors.textMuted}
              />
            ) : null}
            <Text
              variant="small"
              weight="700"
              color={active ? colors.text : colors.textMuted}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  if (scroll) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {content}
      </ScrollView>
    );
  }
  return content;
}

const styles = StyleSheet.create({
  scroll: { paddingRight: spacing.lg },
  wrap: {
    flexDirection: 'row',
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 3,
    gap: 3,
  },
  item: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.xs + 1,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
  },
  itemScroll: { flex: 0, flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  itemActive: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
});
