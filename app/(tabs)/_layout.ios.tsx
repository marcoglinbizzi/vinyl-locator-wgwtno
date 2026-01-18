
import React from 'react';
import { NativeTabs, Icon, Label } from 'expo-router/unstable-native-tabs';
import { Platform, TouchableOpacity } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { IconSymbol } from '@/components/IconSymbol';
import { colors } from '@/styles/commonStyles';

export default function TabLayout() {
  const router = useRouter();

  const handleAddPress = () => {
    console.log('[TabLayout iOS] User tapped Add button');
    router.push('/add-record-modal');
  };

  return (
    <>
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

      {/* Floating Add Button */}
      <TouchableOpacity
        style={{
          position: 'absolute',
          bottom: 90,
          right: 20,
          width: 60,
          height: 60,
          borderRadius: 30,
          backgroundColor: colors.primary,
          justifyContent: 'center',
          alignItems: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 8,
        }}
        onPress={handleAddPress}
        activeOpacity={0.8}
      >
        <IconSymbol
          ios_icon_name="plus"
          android_material_icon_name="add"
          size={28}
          color="#FFFFFF"
        />
      </TouchableOpacity>
    </>
  );
}
