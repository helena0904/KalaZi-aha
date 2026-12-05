import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/store/AppProvider';
import { colors } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

type TabIconArgs = {
  focused: boolean;
  color: unknown;
  size: number;
};

function tabIcon(active: IconName, inactive: IconName) {
  const Icon = ({ color, focused, size }: TabIconArgs) => (
    <Ionicons
      name={focused ? active : inactive}
      size={size}
      color={(color as string | undefined) ?? colors.textMuted}
    />
  );
  Icon.displayName = `TabIcon(${active})`;
  return Icon;
}

export default function TabsLayout() {
  const { stats } = useApp();
  const insets = useSafeAreaInsets();
  const pending = stats.pendingReview;
  const barHeight = 68 + insets.bottom;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarHideOnKeyboard: true,
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: {
          height: barHeight,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 6),
          backgroundColor: colors.bgElevated,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
        },
        tabBarLabelStyle: {
          fontSize: 10.5,
          fontWeight: '700',
          letterSpacing: 0.1,
          marginTop: 2,
        },
        tabBarItemStyle: { paddingBottom: 0 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Feed',
          tabBarIcon: tabIcon('shield', 'shield-outline'),
        }}
      />
      <Tabs.Screen
        name="report"
        options={{
          title: 'Report',
          tabBarIcon: tabIcon('flag', 'flag-outline'),
        }}
      />
      <Tabs.Screen
        name="shield"
        options={{
          title: 'Shield',
          tabBarIcon: tabIcon('shield-checkmark', 'shield-checkmark-outline'),
          tabBarBadge: pending > 0 ? pending : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.amber,
            color: '#1A1405',
            fontSize: 10,
            fontWeight: '800',
          },
        }}
      />
      <Tabs.Screen
        name="wall"
        options={{
          title: 'Wall',
          tabBarIcon: tabIcon('people', 'people-outline'),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: tabIcon('person-circle', 'person-circle-outline'),
        }}
      />
    </Tabs>
  );
}
