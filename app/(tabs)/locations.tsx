
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { colors } from '@/styles/commonStyles';
import { LocationData } from '@/types/Record';
import { IconSymbol } from '@/components/IconSymbol';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function LocationsScreen() {
  console.log('LocationsScreen: Component rendered');
  
  const router = useRouter();
  const [locations, setLocations] = useState<LocationData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log('LocationsScreen: Fetching locations on mount');
    fetchLocations();
  }, []);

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

  const handleLocationPress = (location: string) => {
    console.log('LocationsScreen: User tapped location:', location);
    router.push(`/location/${encodeURIComponent(location)}`);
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
              <React.Fragment key={index}>
                <TouchableOpacity
                  style={styles.locationCard}
                  onPress={() => handleLocationPress(loc.location)}
                >
                  <View style={styles.locationHeader}>
                    <IconSymbol
                      ios_icon_name="location.fill"
                      android_material_icon_name="location-on"
                      size={24}
                      color={colors.primary}
                    />
                    <Text style={styles.locationName}>
                      {loc.location}
                    </Text>
                  </View>
                  <Text style={styles.locationCount}>
                    {loc.count} {loc.count === 1 ? 'record' : 'records'}
                  </Text>
                  <View style={styles.chevronContainer}>
                    <IconSymbol
                      ios_icon_name="chevron.right"
                      android_material_icon_name="chevron-right"
                      size={18}
                      color={colors.textSecondary}
                    />
                  </View>
                </TouchableOpacity>
              </React.Fragment>
            ))}
          </View>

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
    position: 'relative',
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
  locationCount: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  chevronContainer: {
    position: 'absolute',
    bottom: 12,
    right: 12,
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
