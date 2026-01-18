
import React from 'react';
import { NativeTabs, Label } from 'expo-router/unstable-native-tabs';
import { useColorScheme } from 'react-native';

export default function TabLayout() {
  console.log('iOS TabLayout: Component rendered');
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <NativeTabs
      tabBarStyle={{
        backgroundColor: isDark ? '#000000' : '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
      }}
      tabBarActiveTintColor={isDark ? '#FFFFFF' : '#0F1419'}
      tabBarInactiveTintColor={isDark ? '#71767B' : '#536471'}
    >
      <NativeTabs.Trigger name="(home)">
        <Label>Collection</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="locations">
        <Label>Locations</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
