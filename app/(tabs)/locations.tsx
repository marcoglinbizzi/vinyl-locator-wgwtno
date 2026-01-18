
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Stack } from 'expo-router';
import { colors } from '@/styles/commonStyles';
import { LocationData, VinylRecord } from '@/types/Record';
import { IconSymbol } from '@/components/IconSymbol';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function LocationsScreen() {
  console.log('LocationsScreen: Component rendered');
  
  const [locations, setLocations] = useState<LocationData[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [locationRecords, setLocationRecords] = useState<VinylRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log('LocationsScreen: Fetching locations on mount');
    fetchLocations();
  }, []);

  useEffect(() => {
    if (selectedLocation) {
      console.log('LocationsScreen: Fetching records for location:', selectedLocation);
      fetchLocationRecords(selectedLocation);
    }
  }, [selectedLocation]);

  const fetchLocations = async () => {
    console.log('LocationsScreen: fetchLocations called');
    try {
      const { apiCall } = await import('@/utils/api');
      
      // Fetch locations from backend
      const data = await apiCall<LocationData[]>('/locations');
      
      setLocations(data);
      console.log('LocationsScreen: Locations fetched successfully', data.length);
    } catch (error) {
      console.error('LocationsScreen: Error fetching locations:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLocationRecords = async (location: string) => {
    console.log('LocationsScreen: fetchLocationRecords called for:', location);
    try {
      const { apiCall } = await import('@/utils/api');
      
      // Fetch records for specific location from backend
      const data = await apiCall<VinylRecord[]>(`/records?location=${encodeURIComponent(location)}`);
      
      setLocationRecords(data);
      console.log('LocationsScreen: Records fetched for location', data.length);
    } catch (error) {
      console.error('LocationsScreen: Error fetching location records:', error);
    }
  };

  const handleLocationPress = (location: string) => {
    console.log('LocationsScreen: User tapped location:', location);
    if (selectedLocation === location) {
      setSelectedLocation(null);
      setLocationRecords([]);
    } else {
      setSelectedLocation(location);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Locations',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
        }}
      />

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
          <Text style={styles.sectionTitle}>Location Map</Text>
          <Text style={styles.sectionSubtitle}>
            Tap a location to view records stored there
          </Text>

          {/* Location Grid */}
          <View style={styles.locationGrid}>
            {locations.map((loc, index) => (
              <React.Fragment key={loc.location}>
                <TouchableOpacity
                  style={[
                    styles.locationCard,
                    selectedLocation === loc.location && styles.locationCardActive,
                  ]}
                  onPress={() => handleLocationPress(loc.location)}
                >
                  <View style={styles.locationHeader}>
                    <IconSymbol
                      ios_icon_name="location.fill"
                      android_material_icon_name="location-on"
                      size={24}
                      color={selectedLocation === loc.location ? colors.background : colors.primary}
                    />
                    <Text
                      style={[
                        styles.locationName,
                        selectedLocation === loc.location && styles.locationNameActive,
                      ]}
                    >
                      {loc.location}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.locationCount,
                      selectedLocation === loc.location && styles.locationCountActive,
                    ]}
                  >
                    {loc.count} {loc.count === 1 ? 'record' : 'records'}
                  </Text>
                </TouchableOpacity>
              </React.Fragment>
            ))}
          </View>

          {/* Selected Location Records */}
          {selectedLocation && (
            <View style={styles.recordsSection}>
              <Text style={styles.recordsSectionTitle}>
                Records in {selectedLocation}
              </Text>
              <View style={styles.recordsList}>
                {locationRecords.map((record, index) => (
                  <React.Fragment key={record.id}>
                    <View style={styles.recordItem}>
                      <View style={styles.recordItemInfo}>
                        <Text style={styles.recordItemAlbum}>{record.album}</Text>
                        <Text style={styles.recordItemArtist}>{record.artist}</Text>
                        {record.year && (
                          <Text style={styles.recordItemYear}>{record.year}</Text>
                        )}
                      </View>
                      <IconSymbol
                        ios_icon_name="chevron.right"
                        android_material_icon_name="chevron-right"
                        size={20}
                        color={colors.textSecondary}
                      />
                    </View>
                  </React.Fragment>
                ))}
              </View>
            </View>
          )}

          {locations.length === 0 && (
            <View style={styles.emptyState}>
              <IconSymbol
                ios_icon_name="map"
                android_material_icon_name="map"
                size={64}
                color={colors.textSecondary}
              />
              <Text style={styles.emptyStateText}>No locations yet</Text>
              <Text style={styles.emptyStateSubtext}>
                Add records with locations to see them here
              </Text>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: Platform.OS === 'android' ? 48 : 0,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 4,
  },
  sectionSubtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: 20,
  },
  locationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  locationCard: {
    width: '48%',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: colors.border,
  },
  locationCardActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  locationName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  locationNameActive: {
    color: colors.background,
  },
  locationCount: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  locationCountActive: {
    color: colors.background,
    opacity: 0.9,
  },
  recordsSection: {
    marginTop: 32,
  },
  recordsSectionTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  recordsList: {
    gap: 12,
  },
  recordItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 8,
    padding: 16,
  },
  recordItemInfo: {
    flex: 1,
  },
  recordItemAlbum: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  recordItemArtist: {
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: 2,
  },
  recordItemYear: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptyStateSubtext: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});
