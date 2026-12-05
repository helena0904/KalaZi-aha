import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
import { useApp } from '@/store/AppProvider';
import { colors, radius, spacing } from '@/theme';

export function ToastBanner() {
  const { toast, dismissToast } = useApp();
  const insets = useSafeAreaInsets();
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!toast) return;
    anim.setValue(0);
    Animated.spring(anim, {
      toValue: 1,
      useNativeDriver: true,
      damping: 16,
      stiffness: 180,
      mass: 0.8,
    }).start();
  }, [toast, anim]);

  if (!toast) return null;

  const tone =
    toast.tone === 'success'
      ? { fg: colors.green, bg: '#0E2A25', icon: 'checkmark-circle' as const }
      : toast.tone === 'warn'
        ? { fg: colors.amber, bg: '#2A2110', icon: 'alert-circle' as const }
        : { fg: colors.blue, bg: '#101F32', icon: 'information-circle' as const };

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        {
          top: insets.top + 8,
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [-18, 0],
              }),
            },
          ],
        },
      ]}
    >
      <Pressable
        accessibilityRole="alert"
        onPress={dismissToast}
        style={[styles.toast, { backgroundColor: tone.bg }]}
      >
        <Ionicons name={tone.icon} size={18} color={tone.fg} />
        <Text variant="small" weight="600" style={styles.message} numberOfLines={3}>
          {toast.message}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    zIndex: 100,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  message: { flex: 1, lineHeight: 18 },
});
