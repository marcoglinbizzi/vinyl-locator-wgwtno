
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
  Platform,
  Alert,
  KeyboardAvoidingView,
} from 'react-native';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import { BACKEND_URL } from '@/utils/api';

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
    width: 160,
    height: 160,
    borderRadius: 12,
    backgroundColor: colors.cardBackground,
  },
  coverPlaceholder: {
    width: 160,
    height: 160,
    borderRadius: 12,
    backgroundColor: colors.cardBackground,
    justifyContent: 'center',
    alignItems: 'center',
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
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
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
});

export default function AddManualScreen() {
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

  const [isSaving, setIsSaving] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  console.log('[AddManualScreen] Rendered with params:', params);

  // Pre-fill form if coming from Discogs search
  useEffect(() => {
    if (params.artist) setArtist(params.artist as string);
    if (params.album) setAlbum(params.album as string);
    if (params.year) setYear(params.year as string);
    if (params.genre) setGenre(params.genre as string);
    if (params.discogsId) setDiscogsId(params.discogsId as string);
    if (params.coverUrl) setCoverUrl(params.coverUrl as string);
  }, [params]);

  const canSave = artist.trim() && album.trim() && location.trim();

  const handleSave = async () => {
    if (!canSave) {
      console.log('[AddManualScreen] Cannot save - missing required fields');
      return;
    }

    console.log('[AddManualScreen] User tapped Save button');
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
      };

      console.log('[AddManualScreen] Saving record:', recordData);

      const response = await fetch(`${BACKEND_URL}/records`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(recordData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[AddManualScreen] Save error:', errorText);
        throw new Error('Failed to save record');
      }

      const savedRecord = await response.json();
      console.log('[AddManualScreen] Record saved successfully:', savedRecord);

      Alert.alert(
        'Success!',
        'Record added to your collection.',
        [
          {
            text: 'OK',
            onPress: () => {
              console.log('[AddManualScreen] Navigating back to collection');
              router.push('/(tabs)/(home)/');
            },
          },
        ]
      );
    } catch (error) {
      console.error('[AddManualScreen] Save failed:', error);
      Alert.alert('Error', 'Failed to save record. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Add Record',
          headerStyle: {
            backgroundColor: colors.background,
          },
          headerTintColor: colors.text,
          headerShadowVisible: false,
        }}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {coverUrl ? (
            <View style={styles.coverSection}>
              <Image
                source={{ uri: coverUrl }}
                style={styles.coverImage}
                resizeMode="cover"
              />
            </View>
          ) : (
            <View style={styles.coverSection}>
              <View style={styles.coverPlaceholder}>
                <IconSymbol
                  ios_icon_name="opticaldisc"
                  android_material_icon_name="album"
                  size={64}
                  color={colors.textSecondary}
                />
              </View>
            </View>
          )}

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

          {!params.discogsId && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Discogs ID (Optional)</Text>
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
              <Text style={styles.hint}>
                For automatic cover art lookup
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.saveButton, (!canSave || isSaving) && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={!canSave || isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>Save Record</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
