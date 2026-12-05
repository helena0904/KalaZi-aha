import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Text } from '@/components/Text';
import { colors, gradients, radius, spacing } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

type Tone = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  tone?: Tone;
  size?: Size;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const heights: Record<Size, number> = { sm: 36, md: 46, lg: 54 };
const fontSizes: Record<Size, number> = { sm: 12.5, md: 14.5, lg: 16 };

export function Button({
  label,
  onPress,
  tone = 'primary',
  size = 'md',
  icon,
  disabled = false,
  loading = false,
  full = false,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const height = heights[size];
  const fontSize = fontSizes[size];
  const iconSize = size === 'sm' ? 14 : size === 'lg' ? 20 : 17;
  const isPrimary = tone === 'primary';

  const textColor =
    tone === 'primary'
      ? '#04121A'
      : tone === 'danger'
        ? '#FFFFFF'
        : tone === 'subtle'
          ? colors.primary
          : colors.text;

  const content = (
    <View style={styles.content}>
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : icon ? (
        <Ionicons name={icon} size={iconSize} color={textColor} />
      ) : null}
      <Text
        weight="700"
        color={textColor}
        style={{ fontSize, letterSpacing: 0.1 }}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || loading }}
      onPress={disabled || loading ? undefined : onPress}
      style={({ pressed }) => [
        styles.pressable,
        { height, opacity: disabled ? 0.45 : pressed ? 0.82 : 1 },
        full && styles.full,
        style,
      ]}
    >
      {isPrimary ? (
        <LinearGradient
          colors={gradients.brandBright}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.fill, { borderRadius: radius.md }]}
        >
          {content}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.fill,
            styles.filled,
            {
              borderRadius: radius.md,
              backgroundColor:
                tone === 'secondary'
                  ? colors.surfaceAlt
                  : tone === 'danger'
                    ? colors.rose
                    : tone === 'subtle'
                      ? colors.primarySoft
                      : 'transparent',
              borderColor:
                tone === 'secondary'
                  ? colors.borderStrong
                  : tone === 'ghost'
                    ? colors.border
                    : 'transparent',
            },
          ]}
        >
          {content}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: { alignSelf: 'flex-start', borderRadius: radius.md },
  full: { alignSelf: 'stretch' },
  fill: { flex: 1, justifyContent: 'center' },
  filled: { borderWidth: 1, paddingHorizontal: spacing.md },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
  },
});
