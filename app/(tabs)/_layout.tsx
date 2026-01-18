
import React from 'react';
import { Stack } from 'expo-router';
import FloatingTabBar, { TabBarItem } from '@/components/FloatingTabBar';

export default function TabLayout() {
  console.log('Android/Web TabLayout: Component rendered');
  
  const tabs: TabBarItem[] = [
    {
      name: '(home)',
      route: '/(tabs)/(home)/',
      icon: 'album',
      label: 'Collection',
    },
    {
      name: 'locations',
      route: '/(tabs)/locations',
      icon: 'map',
      label: 'Locations',
    },
  ];

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'none',
        }}
      >
        <Stack.Screen key="home" name="(home)" />
        <Stack.Screen key="locations" name="locations" />
        <Stack.Screen key="import" name="import" />
      </Stack>
      <FloatingTabBar tabs={tabs} />
    </>
  );
}
