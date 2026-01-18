
import React from 'react';
import { Stack } from 'expo-router';
import FloatingTabBar, { TabBarItem } from '@/components/FloatingTabBar';

const tabs: TabBarItem[] = [
  {
    name: 'collection',
    route: '/(tabs)/(home)',
    icon: 'home',
    label: 'Collection',
  },
  {
    name: 'locations',
    route: '/(tabs)/locations',
    icon: 'place',
    label: 'Locations',
  },
  {
    name: 'import',
    route: '/(tabs)/import',
    icon: 'upload',
    label: 'Import',
  },
];

export default function TabLayout() {
  console.log('iOS TabLayout: Component rendered with X-style tabs');

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="(home)" />
        <Stack.Screen name="locations" />
        <Stack.Screen name="import" />
      </Stack>
      <FloatingTabBar tabs={tabs} />
    </>
  );
}
