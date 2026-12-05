import { StyleSheet, Text as RNText, type TextProps } from 'react-native';
import { colors, font } from '@/theme';

type Variant = 'h1' | 'h2' | 'h3' | 'title' | 'body' | 'small' | 'tiny' | 'label';

const variantStyle = StyleSheet.create({
  h1: { fontSize: font.h1, fontWeight: '800', letterSpacing: -0.6, lineHeight: 34 },
  h2: { fontSize: font.h2, fontWeight: '800', letterSpacing: -0.4, lineHeight: 28 },
  h3: { fontSize: font.h3, fontWeight: '700', letterSpacing: -0.2, lineHeight: 24 },
  title: { fontSize: font.title, fontWeight: '700', lineHeight: 22 },
  body: { fontSize: font.body, fontWeight: '400', lineHeight: 21 },
  small: { fontSize: font.small, fontWeight: '500', lineHeight: 18 },
  tiny: { fontSize: font.tiny, fontWeight: '600', lineHeight: 15 },
  label: {
    fontSize: font.tiny,
    fontWeight: '700',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
});

export interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: string;
  weight?: '400' | '500' | '600' | '700' | '800';
}

export function Text({
  variant = 'body',
  color = colors.text,
  weight,
  style,
  ...rest
}: AppTextProps) {
  return (
    <RNText
      style={[variantStyle[variant], { color }, weight ? { fontWeight: weight } : null, style]}
      {...rest}
    />
  );
}
