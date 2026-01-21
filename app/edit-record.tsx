
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  FlatList,
  Dimensions,
} from 'react-native';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import { BACKEND_URL } from '@/utils/api';

interface ImageSearchResult {
  url: string;
  thumbnail: string;
  title: string;
}

export default function EditRecordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  // Form state
  const [artist, setArtist] = useState('');
  const [album, setAlbum] = useState('');
  const [year, setYear] = useState('');
  const [genre, setGenre] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState('');
  const [discogsId, setDiscogsId] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [itunesAlbumUrl, setItunesAlbumUrl] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  // Image search state
  const [showImageSearch, setShowImageSearch] = useState(false);
  const [searchingImages, setSearchingImages] = useState(false);
  const [imageResults, setImageResults] = useState<ImageSearchResult[]>([]);

  console.log('[EditRecordScreen] Rendered with params:', params);

  // Pre-fill form with existing record data
  useEffect(() => {
    if (params.artist) setArtist(params.artist as string);
    if (params.album) setAlbum(params.album as string);
    if (params.year) setYear(params.year as string);
    if (params.genre) setGenre(params.genre as string);
    if (params.location) setLocation(params.location as string);
    if (params.type) setType(params.type as string);
    if (params.discogsId) setDiscogsId(params.discogsId as string);
    if (params.coverUrl) setCoverUrl(params.coverUrl as string);
    if (params.itunesAlbumUrl) setItunesAlbumUrl(params.itunesAlbumUrl as string);
  }, [params]);

  const canSave = artist.trim() && album.trim() && location.trim();

  const handleSave = async () => {
    if (!canSave) {
      console.log('[EditRecordScreen] Cannot save - missing required fields');
      return;
    }

    console.log('[EditRecordScreen] User tapped Save button');
    setIsSaving(true);

    try {
      const recordData = {
        artist: artist.trim(),
        album: album.trim(),
        year: year.trim() ? parseInt(year.trim()) : undefined,
        genre: genre.trim() || undefined,
        location: location.trim(),
        type: type.trim() || undefined,
        discogsId: discogsId.trim() || undefined,
        coverUrl: coverUrl.trim() || undefined,
        itunesAlbumUrl: itunesAlbumUrl.trim() || undefined,
      };

      console.log('[EditRecordScreen] Updating record:', recordData);

      const response = await fetch(`${BACKEND_URL}/records/${params.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(recordData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[EditRecordScreen] Update error:', errorText);
        throw new Error('Failed to update record');
      }

      const updatedRecord = await response.json();
      console.log('[EditRecordScreen] Record updated successfully:', updatedRecord);

      Alert.alert(
        'Success!',
        'Record updated successfully.',
        [
          {
            text: 'OK',
            onPress: () => {
              console.log('[EditRecordScreen] Navigating back');
              router.back();
            },
          },
        ]
      );
    } catch (error) {
      console.error('[EditRecordScreen] Update failed:', error);
      Alert.alert('Error', 'Failed to update record. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSearchImages = async () => {
    if (!artist.trim() || !album.trim()) {
      Alert.alert('Missing Information', 'Please enter artist and album name first.');
      return;
    }

    console.log('[EditRecordScreen] User tapped Search Images button');
    setSearchingImages(true);
    setShowImageSearch(true);

    try {
      const response = await fetch(
        `${BACKEND_URL}/records/search-images?artist=${encodeURIComponent(artist.trim())}&album=${encodeURIComponent(album.trim())}`
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[EditRecordScreen] Image search error:', errorText);
        throw new Error('Failed to search images');
      }

      const results = await response.json();
      console.log('[EditRecordScreen] Image search results:', results.length);
      setImageResults(results);
    } catch (error) {
      console.error('[EditRecordScreen] Image search failed:', error);
      Alert.alert('Error', 'Failed to search for images. Please try again.');
      setShowImageSearch(false);
    } finally {
      setSearchingImages(false);
    }
  };

  const handleSelectImage = (imageUrl: string) => {
    console.log('[EditRecordScreen] User selected image:', imageUrl);
    setCoverUrl(imageUrl);
    setShowImageSearch(false);
  };

  const renderImageItem = ({ item }: { item: ImageSearchResult }) => {
    return (
      <TouchableOpacity
        style={styles.imageItem}
        onPress={() => handleSelectImage(item.url)}
      >
        <Image
          source={{ uri: item.thumbnail }}
          style={styles.thumbnailImage}
          resizeMode="cover"
        />
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Edit Record',
          headerStyle: {
            backgroundColor: colors.background,
          },
          headerTintColor: colors.text,
          headerShadowVisible: false,
        }}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        keyboardVerticalOffset={90}
      >
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Album Cover Section */}
          <View style={styles.coverSection}>
            {coverUrl ? (
              <Image
                source={{ uri: coverUrl }}
                style={styles.coverImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.coverPlaceholder}>
                <IconSymbol
                  ios_icon_name="opticaldisc"
                  android_material_icon_name="album"
                  size={64}
                  color={colors.textSecondary}
                />
              </View>
            )}
            
            <TouchableOpacity
              style={styles.searchImagesButton}
              onPress={handleSearchImages}
            >
              <IconSymbol
                ios_icon_name="magnifyingglass"
                android_material_icon_name="search"
                size={18}
                color="#FFFFFF"
                style={styles.searchIcon}
              />
              <Text style={styles.searchImagesText}>Search Album Art</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Artist <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, focusedField === 'artist' && styles.inputFocused]}
              placeholder="Enter artist name"
              placeholderTextColor={colors.textSecondary}
              value={artist}
              onChangeText={setArtist}
              onFocus={() => setFocusedField('artist')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Album <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, focusedField === 'album' && styles.inputFocused]}
              placeholder="Enter album title"
              placeholderTextColor={colors.textSecondary}
              value={album}
              onChangeText={setAlbum}
              onFocus={() => setFocusedField('album')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Year</Text>
            <TextInput
              style={[styles.input, focusedField === 'year' && styles.inputFocused]}
              placeholder="e.g., 1969"
              placeholderTextColor={colors.textSecondary}
              value={year}
              onChangeText={setYear}
              keyboardType="number-pad"
              maxLength={4}
              onFocus={() => setFocusedField('year')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Genre</Text>
            <TextInput
              style={[styles.input, focusedField === 'genre' && styles.inputFocused]}
              placeholder="e.g., Rock, Jazz, Classical"
              placeholderTextColor={colors.textSecondary}
              value={genre}
              onChangeText={setGenre}
              onFocus={() => setFocusedField('genre')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Location <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, focusedField === 'location' && styles.inputFocused]}
              placeholder="e.g., Shelf A1, Box 3"
              placeholderTextColor={colors.textSecondary}
              value={location}
              onChangeText={setLocation}
              onFocus={() => setFocusedField('location')}
              onBlur={() => setFocusedField(null)}
            />
            <Text style={styles.hint}>
              Where is this record stored?
            </Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Type</Text>
            <TextInput
              style={[styles.input, focusedField === 'type' && styles.inputFocused]}
              placeholder="e.g., LP, EP, Single, Reissue"
              placeholderTextColor={colors.textSecondary}
              value={type}
              onChangeText={setType}
              onFocus={() => setFocusedField('type')}
              onBlur={() => setFocusedField(null)}
            />
            <Text style={styles.hint}>
              Record format or special notes
            </Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Discogs ID</Text>
            <TextInput
              style={[styles.input, focusedField === 'discogsId' && styles.inputFocused]}
              placeholder="e.g., 123456"
              placeholderTextColor={colors.textSecondary}
              value={discogsId}
              onChangeText={setDiscogsId}
              keyboardType="number-pad"
              onFocus={() => setFocusedField('discogsId')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Apple Music URL</Text>
            <TextInput
              style={[styles.input, focusedField === 'itunesAlbumUrl' && styles.inputFocused]}
              placeholder="https://music.apple.com/..."
              placeholderTextColor={colors.textSecondary}
              value={itunesAlbumUrl}
              onChangeText={setItunesAlbumUrl}
              autoCapitalize="none"
              keyboardType="url"
              onFocus={() => setFocusedField('itunesAlbumUrl')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          <TouchableOpacity
            style={[styles.saveButton, (!canSave || isSaving) && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={!canSave || isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>Save Changes</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Image Search Modal */}
      <Modal
        visible={showImageSearch}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowImageSearch(false)}
      >
        <SafeAreaView style={styles.modalContainer} edges={['top']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Album Art</Text>
            <TouchableOpacity
              onPress={() => setShowImageSearch(false)}
              style={styles.closeButton}
            >
              <IconSymbol
                ios_icon_name="xmark"
                android_material_icon_name="close"
                size={24}
                color={colors.text}
              />
            </TouchableOpacity>
          </View>

          {searchingImages ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>Searching for album art...</Text>
            </View>
          ) : imageResults.length > 0 ? (
            <FlatList
              data={imageResults}
              renderItem={renderImageItem}
              keyExtractor={(item, index) => index.toString()}
              numColumns={2}
              contentContainerStyle={styles.imageGrid}
              columnWrapperStyle={styles.imageRow}
            />
          ) : (
            <View style={styles.emptyContainer}>
              <IconSymbol
                ios_icon_name="photo"
                android_material_icon_name="image"
                size={64}
                color={colors.textSecondary}
              />
              <Text style={styles.emptyText}>No images found</Text>
            </View>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const { width } = Dimensions.get('window');
const imageSize = (width - 60) / 2;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
  },
  coverSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  coverImage: {
    width: 200,
    height: 200,
    borderRadius: 12,
    backgroundColor: colors.cardBackground,
  },
  coverPlaceholder: {
    width: 200,
    height: 200,
    borderRadius: 12,
    backgroundColor: colors.cardBackground,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchImagesButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchImagesText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  required: {
    color: colors.accent,
  },
  input: {
    backgroundColor: colors.cardBackground,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  inputFocused: {
    borderColor: colors.primary,
  },
  saveButton: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 40,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  hint: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  closeButton: {
    padding: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.textSecondary,
  },
  imageGrid: {
    padding: 20,
  },
  imageRow: {
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  imageItem: {
    width: imageSize,
    height: imageSize,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.cardBackground,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.textSecondary,
  },
});
