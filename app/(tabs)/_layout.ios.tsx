
import React from 'react';
import { NativeTabs, Icon, Label } from 'expo-router/unstable-native-tabs';

export default function TabLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="(home)">
        <Label>Collection</Label>
        <Icon 
          sf={{ default: 'music.note.list', selected: 'music.note.list' }} 
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="locations">
        <Label>Locations</Label>
        <Icon 
          sf={{ default: 'location', selected: 'location.fill' }} 
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
