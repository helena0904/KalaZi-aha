import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';
import { colors } from '@/theme';

function initials(name: string): string {
  const clean = name.trim().replace(/^@/, '');
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

interface AvatarProps {
  name: string;
  color: string;
  size?: number;
  ring?: boolean;
}

export function Avatar({ name, color, size = 40, ring = false }: AvatarProps) {
  return (
    <View
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          borderColor: ring ? colors.bg : 'transparent',
          borderWidth: ring ? 2 : 0,
        },
      ]}
    >
      <Text
        weight="800"
        color="#071018"
        style={{ fontSize: size * 0.36, letterSpacing: -0.3 }}
        numberOfLines={1}
      >
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
