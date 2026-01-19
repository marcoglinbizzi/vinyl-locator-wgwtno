
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/styles/commonStyles';
import { VinylRecord } from '@/types/Record';
import { IconSymbol } from '@/components/IconSymbol';

export default function LocationDetailScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const router = useRouter();
  const [records, setRecords] = useState<VinylRecord[]>([]);
  const [loading, setLoading] = useState(true);

  console.log('LocationDetailScreen: Viewing location:', name);

  useEffect(() => {
    if (name) {
      fetchLocationRecords(name);
    }
  }, [name]);

  const fetchLocationRecords = async (location: string) => {
    console.log('LocationDetailScreen: Fetching records for location:', location);
    try {
      const { apiCall } = await import('@/utils/api');
      
      const data = await apiCall<VinylRecord[]>(`/records?location=${encodeURIComponent(location)}`);
      
      setRecords(data);
      console.log('LocationDetailScreen: Records fetched successfully', data.length);
    } catch (error) {
      console.error('LocationDetailScreen: Error fetching location records:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRecordPress = (record: VinylRecord) => {
    console.log('LocationDetailScreen: User tapped record:', record.id);
    router.push(`/record/${record.id}`);
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: name || 'Location',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          headerBackTitle: 'Locations',
        }}
      />

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
          <View style={styles.header}>
            <IconSymbol
              ios_icon_name="location.fill"
              android_material_icon_name="location-on"
              size={32}
              color={colors.primary}
            />
            <Text style={styles.locationName}>{name}</Text>
            <Text style={styles.recordCount}>
              {records.length} {records.length === 1 ? 'record' : 'records'}
            </Text>
          </View>

          <View style={styles.recordsList}>
            {records.map((record, index) => (
              <React.Fragment key={index}>
                <TouchableOpacity
                  style={styles.recordItem}
                  onPress={() => handleRecordPress(record)}
                >
                  <Image
                    source={{
                      uri: record.coverUrl || 'https://images.unsplash.com/photo-1619983081563-430f63602796?w=200',
                    }}
                    style={styles.coverImage}
                  />
                  <View style={styles.recordInfo}>
                    <Text style={styles.albumTitle} numberOfLines={2}>
                      {record.album}
                    </Text>
                    <Text style={styles.artistName} numberOfLines={1}>
                      {record.artist}
                    </Text>
                    {record.year && (
                      <Text style={styles.yearText}>{record.year}</Text>
                    )}
                  </View>
                  <IconSymbol
                    ios_icon_name="chevron.right"
                    android_material_icon_name="chevron-right"
                    size={20}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              </React.Fragment>
            ))}
          </View>

          {records.length === 0 && (
            <View style={styles.emptyState}>
              <IconSymbol
                ios_icon_name="opticaldisc"
                android_material_icon_name="album"
                size={64}
                color={colors.textSecondary}
              />
              <Text style={styles.emptyStateText}>No records in this location</Text>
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
    paddingBottom: 100,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  locationName: {
    color: colors.text,
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 12,
    textAlign: 'center',
  },
  recordCount: {
    color: colors.textSecondary,
    fontSize: 16,
    marginTop: 4,
  },
  recordsList: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  recordItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  coverImage: {
    width: 70,
    height: 70,
    borderRadius: 8,
    backgroundColor: colors.background,
    marginRight: 12,
  },
  recordInfo: {
    flex: 1,
  },
  albumTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  artistName: {
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: 2,
  },
  yearText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyStateText: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
});
