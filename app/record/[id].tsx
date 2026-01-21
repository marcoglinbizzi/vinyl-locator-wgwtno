
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/styles/commonStyles';
import { VinylRecord } from '@/types/Record';
import { IconSymbol } from '@/components/IconSymbol';
import { apiCall } from '@/utils/api';

export default function RecordDetailScreen() {
  console.log('RecordDetailScreen: Component rendered');
  
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [record, setRecord] = useState<VinylRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log('RecordDetailScreen: Fetching record details for ID:', id);
    fetchRecordDetails();
  }, [id]);

  const handleEditPress = () => {
    if (!record) return;
    console.log('RecordDetailScreen: User tapped Edit button');
    router.push({
      pathname: '/edit-record',
      params: {
        id: record.id,
        artist: record.artist,
        album: record.album,
        year: record.year?.toString() || '',
        genre: record.genre || '',
        location: record.location,
        type: record.type || '',
        discogsId: record.discogsId || '',
        coverUrl: record.coverUrl || '',
        itunesAlbumUrl: record.itunesAlbumUrl || '',
      },
    });
  };

  const fetchRecordDetails = async () => {
    try {
      // Fetch all records and find the one with matching ID
      const records = await apiCall<VinylRecord[]>('/records');
      const foundRecord = records.find(r => r.id === id);
      
      if (foundRecord) {
        console.log('RecordDetailScreen: Record found:', foundRecord);
        setRecord(foundRecord);
      } else {
        console.warn('RecordDetailScreen: Record not found for ID:', id);
        Alert.alert('Error', 'Record not found');
        router.back();
      }
    } catch (error) {
      console.error('RecordDetailScreen: Error fetching record:', error);
      Alert.alert('Error', 'Failed to load record details');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDiscogs = () => {
    if (!record?.discogsId) {
      Alert.alert('No Discogs Link', 'This record does not have a Discogs ID');
      return;
    }

    const discogsUrl = `https://www.discogs.com/release/${record.discogsId}`;
    console.log('RecordDetailScreen: Opening Discogs URL:', discogsUrl);
    
    Linking.openURL(discogsUrl).catch(err => {
      console.error('RecordDetailScreen: Error opening Discogs URL:', err);
      Alert.alert('Error', 'Failed to open Discogs link');
    });
  };

  const handleOpenAppleMusic = () => {
    if (!record?.itunesAlbumUrl) {
      Alert.alert('No Apple Music Link', 'This record does not have an Apple Music URL');
      return;
    }

    console.log('RecordDetailScreen: Opening Apple Music URL:', record.itunesAlbumUrl);
    
    Linking.openURL(record.itunesAlbumUrl).catch(err => {
      console.error('RecordDetailScreen: Error opening Apple Music URL:', err);
      Alert.alert('Error', 'Failed to open Apple Music link');
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Stack.Screen
          options={{
            headerShown: true,
            title: 'Record Details',
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.text,
            headerShadowVisible: false,
          }}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!record) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Stack.Screen
          options={{
            headerShown: true,
            title: 'Record Details',
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.text,
            headerShadowVisible: false,
          }}
        />
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Record not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: record.album,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          headerRight: () => (
            <TouchableOpacity onPress={handleEditPress} style={{ marginRight: 8 }}>
              <IconSymbol
                ios_icon_name="pencil"
                android_material_icon_name="edit"
                size={24}
                color={colors.primary}
              />
            </TouchableOpacity>
          ),
        }}
      />
      
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Album Cover */}
        <View style={styles.coverContainer}>
          <Image
            source={{ uri: record.coverUrl || 'https://images.unsplash.com/photo-1619983081563-430f63602796?w=800' }}
            style={styles.coverImage}
            resizeMode="cover"
          />
        </View>

        {/* Album Info */}
        <View style={styles.infoSection}>
          <Text style={styles.albumTitle}>{record.album}</Text>
          <Text style={styles.artistName}>{record.artist}</Text>
          
          {record.year ? (
            <Text style={styles.yearText}>{record.year}</Text>
          ) : null}
        </View>

        {/* Details Grid */}
        <View style={styles.detailsGrid}>
          {record.genre ? (
            <View style={styles.detailCard}>
              <IconSymbol
                ios_icon_name="music.note"
                android_material_icon_name="music-note"
                size={24}
                color={colors.primary}
                style={styles.detailIcon}
              />
              <Text style={styles.detailLabel}>Genre</Text>
              <Text style={styles.detailValue}>{record.genre}</Text>
            </View>
          ) : null}

          <View style={styles.detailCard}>
            <IconSymbol
              ios_icon_name="location.fill"
              android_material_icon_name="location-on"
              size={24}
              color={colors.primary}
              style={styles.detailIcon}
            />
            <Text style={styles.detailLabel}>Location</Text>
            <Text style={styles.detailValue}>{record.location}</Text>
          </View>

          {record.type ? (
            <View style={styles.detailCard}>
              <IconSymbol
                ios_icon_name="opticaldisc"
                android_material_icon_name="album"
                size={24}
                color={colors.primary}
                style={styles.detailIcon}
              />
              <Text style={styles.detailLabel}>Type</Text>
              <Text style={styles.detailValue}>{record.type}</Text>
            </View>
          ) : null}

          {record.discogsId ? (
            <View style={styles.detailCard}>
              <IconSymbol
                ios_icon_name="number"
                android_material_icon_name="tag"
                size={24}
                color={colors.primary}
                style={styles.detailIcon}
              />
              <Text style={styles.detailLabel}>Discogs ID</Text>
              <Text style={styles.detailValue}>{record.discogsId}</Text>
            </View>
          ) : null}
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonsContainer}>
          {/* Apple Music Button */}
          {record.itunesAlbumUrl ? (
            <TouchableOpacity style={styles.appleMusicButton} onPress={handleOpenAppleMusic}>
              <IconSymbol
                ios_icon_name="music.note"
                android_material_icon_name="music-note"
                size={20}
                color="#FFFFFF"
                style={styles.buttonIcon}
              />
              <Text style={styles.buttonText}>Listen on Apple Music</Text>
            </TouchableOpacity>
          ) : null}

          {/* Discogs Button */}
          {record.discogsId ? (
            <TouchableOpacity style={styles.discogsButton} onPress={handleOpenDiscogs}>
              <IconSymbol
                ios_icon_name="link"
                android_material_icon_name="open-in-new"
                size={20}
                color="#FFFFFF"
                style={styles.buttonIcon}
              />
              <Text style={styles.buttonText}>View on Discogs</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Metadata */}
        <View style={styles.metadataSection}>
          <Text style={styles.metadataLabel}>Added</Text>
          <Text style={styles.metadataValue}>
            {new Date(record.createdAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </Text>
          
          {record.updatedAt !== record.createdAt ? (
            <>
              <Text style={styles.metadataLabel}>Last Updated</Text>
              <Text style={styles.metadataValue}>
                {new Date(record.updatedAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </Text>
            </>
          ) : null}
        </View>
      </ScrollView>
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 16,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  coverContainer: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  infoSection: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  albumTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  artistName: {
    fontSize: 20,
    fontWeight: '500',
    color: colors.textSecondary,
    marginBottom: 8,
  },
  yearText: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
  },
  detailCard: {
    width: '47%',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    margin: '1.5%',
  },
  detailIcon: {
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '600',
    textAlign: 'center',
  },
  buttonsContainer: {
    paddingHorizontal: 20,
    marginTop: 20,
    gap: 12,
  },
  appleMusicButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FA243C',
    paddingVertical: 16,
    borderRadius: 12,
  },
  discogsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  metadataSection: {
    padding: 20,
    marginTop: 20,
  },
  metadataLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 12,
    marginBottom: 4,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  metadataValue: {
    fontSize: 14,
    color: colors.text,
  },
});
