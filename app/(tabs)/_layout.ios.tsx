
import React from 'react';
import { NativeTabs, Icon, Label } from 'expo-router/unstable-native-tabs';
import { Platform } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { VectorIcon } from 'expo-router/unstable-native-tabs';

export default function TabLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="(home)">
        <Label>Collection</Label>
        <Icon 
          sf={{ default: 'opticaldisc', selected: 'opticaldisc.fill' }} 
          drawable="album" 
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="locations">
        <Label>Locations</Label>
        <Icon 
          sf={{ default: 'map', selected: 'map.fill' }} 
          drawable="map" 
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
