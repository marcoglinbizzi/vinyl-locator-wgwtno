
import React from 'react';
import { Stack, useRouter } from 'expo-router';
import { TouchableOpacity, Platform } from 'react-native';
import FloatingTabBar, { TabBarItem } from '@/components/FloatingTabBar';
import { IconSymbol } from '@/components/IconSymbol';
import { colors } from '@/styles/commonStyles';

export default function TabLayout() {
  const router = useRouter();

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
    {
      name: 'import',
      route: '/(tabs)/import',
      icon: 'upload',
      label: 'Import',
    },
  ];

  const handleAddPress = () => {
    console.log('[TabLayout] User tapped Add button');
    router.push('/add-record-modal');
  };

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
      
      {/* Floating Add Button */}
      <TouchableOpacity
        style={{
          position: 'absolute',
          bottom: Platform.OS === 'ios' ? 90 : 80,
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
