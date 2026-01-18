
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
        {Platform.select({
          ios: <Icon sf={{ default: 'opticaldisc', selected: 'opticaldisc.fill' }} />,
          default: <Icon src={<VectorIcon family={MaterialIcons} name="album" />} />,
        })}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="locations">
        <Label>Locations</Label>
        {Platform.select({
          ios: <Icon sf={{ default: 'map', selected: 'map.fill' }} />,
          default: <Icon src={<VectorIcon family={MaterialIcons} name="map" />} />,
        })}
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
