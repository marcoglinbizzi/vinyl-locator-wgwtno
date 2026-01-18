
import React from 'react';
import { NativeTabs, Label } from 'expo-router/unstable-native-tabs';

export default function TabLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="(home)">
        <Label>Collection</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="locations">
        <Label>Locations</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
