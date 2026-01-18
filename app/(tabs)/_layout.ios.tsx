
import React from 'react';
import { NativeTabs, Icon, Label } from 'expo-router/unstable-native-tabs';
import { Platform } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

export default function TabLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="(home)">
        <Label>Collection</Label>
        {Platform.select({
          ios: <Icon sf={{ default: 'opticaldisc', selected: 'opticaldisc.fill' }} />,
          default: <Icon src={<MaterialIcons name="album" size={24} />} />,
        })}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="locations">
        <Label>Locations</Label>
        {Platform.select({
          ios: <Icon sf={{ default: 'map', selected: 'map.fill' }} />,
          default: <Icon src={<MaterialIcons name="map" size={24} />} />,
        })}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="import">
        <Label>Import</Label>
        {Platform.select({
          ios: <Icon sf={{ default: 'square.and.arrow.up', selected: 'square.and.arrow.up.fill' }} />,
          default: <Icon src={<MaterialIcons name="upload" size={24} />} />,
        })}
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
