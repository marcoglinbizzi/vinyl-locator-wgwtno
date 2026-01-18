
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { colors } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  overlay: {
    flex: 1,
  },
  sheet: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  grabber: {
    width: 40,
    height: 4,
    backgroundColor: colors.textSecondary,
    opacity: 0.3,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 20,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: colors.background,
    borderRadius: 12,
    marginBottom: 12,
  },
  optionIcon: {
    marginRight: 16,
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  chevron: {
    marginLeft: 8,
  },
});

export default function AddRecordModal() {
  const router = useRouter();

  console.log('[AddRecordModal] Rendered');

  const handleSearchOnline = () => {
    console.log('[AddRecordModal] User tapped Search Online');
    router.push('/search-discogs');
  };

  const handleAddManually = () => {
    console.log('[AddRecordModal] User tapped Add Manually');
    router.push('/add-manual');
  };

  const handleImport = () => {
    console.log('[AddRecordModal] User tapped Import CSV');
    router.push('/import');
  };

  const handleClose = () => {
    console.log('[AddRecordModal] User closed modal');
    router.back();
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          presentation: 'transparentModal',
          headerShown: false,
          animation: 'slide_from_bottom',
        }}
      />
      
      <TouchableOpacity 
        style={styles.overlay} 
        activeOpacity={1} 
        onPress={handleClose}
      />
      
      <View style={styles.sheet}>
        <View style={styles.grabber} />
        
        <Text style={styles.title}>Add New Record</Text>

        <TouchableOpacity style={styles.option} onPress={handleAddManually}>
          <View style={styles.optionIcon}>
            <IconSymbol
              ios_icon_name="pencil"
              android_material_icon_name="edit"
              size={28}
              color={colors.accent}
            />
          </View>
          <View style={styles.optionContent}>
            <Text style={styles.optionTitle}>Add Manually</Text>
            <Text style={styles.optionDescription}>
              Enter record details yourself
            </Text>
          </View>
          <View style={styles.chevron}>
            <IconSymbol
              ios_icon_name="chevron.right"
              android_material_icon_name="chevron-right"
              size={20}
              color={colors.textSecondary}
            />
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.option} onPress={handleSearchOnline}>
          <View style={styles.optionIcon}>
            <IconSymbol
              ios_icon_name="magnifyingglass"
              android_material_icon_name="search"
              size={28}
              color={colors.primary}
            />
          </View>
          <View style={styles.optionContent}>
            <Text style={styles.optionTitle}>Search Online</Text>
            <Text style={styles.optionDescription}>
              Find records on Discogs with album art
            </Text>
          </View>
          <View style={styles.chevron}>
            <IconSymbol
              ios_icon_name="chevron.right"
              android_material_icon_name="chevron-right"
              size={20}
              color={colors.textSecondary}
            />
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.option} onPress={handleImport}>
          <View style={styles.optionIcon}>
            <IconSymbol
              ios_icon_name="square.and.arrow.up"
              android_material_icon_name="upload"
              size={28}
              color={colors.text}
            />
          </View>
          <View style={styles.optionContent}>
            <Text style={styles.optionTitle}>Import CSV</Text>
            <Text style={styles.optionDescription}>
              Upload a CSV file with multiple records
            </Text>
          </View>
          <View style={styles.chevron}>
            <IconSymbol
              ios_icon_name="chevron.right"
              android_material_icon_name="chevron-right"
              size={20}
              color={colors.textSecondary}
            />
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}
