
import React, { useState } from 'react';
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
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import { apiCall, BACKEND_URL } from '@/utils/api';
import { DiscogsSearchResult } from '@/types/Record';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchContainer: {
    padding: 16,
    backgroundColor: colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: colors.background,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  searchButton: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignItems: 'center',
  },
  searchButtonDisabled: {
    opacity: 0.5,
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultItem: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: colors.cardBackground,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
  },
  coverImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: colors.background,
  },
  resultInfo: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'center',
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  resultArtist: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  resultMeta: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  chevron: {
    justifyContent: 'center',
    marginLeft: 8,
  },
});

export default function SearchDiscogsScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<DiscogsSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  console.log('[SearchDiscogsScreen] Rendered');

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      console.log('[SearchDiscogsScreen] Empty search query');
      return;
    }

    console.log('[SearchDiscogsScreen] User initiated search:', searchQuery);
    setIsSearching(true);
    setHasSearched(true);

    try {
      // Parse the search query to extract artist and album
      // If the query contains " - ", split it into artist and album
      // Otherwise, use the query for both artist and album search
      const parts = searchQuery.split(' - ').map(p => p.trim());
      const artist = parts[0] || searchQuery;
      const album = parts.length > 1 ? parts[1] : searchQuery;

      console.log('[SearchDiscogsScreen] Searching with artist:', artist, 'album:', album);

      const response = await fetch(
        `${BACKEND_URL}/discogs/search?artist=${encodeURIComponent(artist)}&album=${encodeURIComponent(album)}`
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[SearchDiscogsScreen] Search error response:', errorText);
        throw new Error('Search failed');
      }

      const data = await response.json();
      console.log('[SearchDiscogsScreen] Search results:', data);
      setResults(data);
    } catch (error) {
      console.error('[SearchDiscogsScreen] Search error:', error);
      Alert.alert('Error', 'Failed to search Discogs. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectResult = (result: DiscogsSearchResult) => {
    console.log('[SearchDiscogsScreen] User selected result:', result);
    router.push({
      pathname: '/add-manual',
      params: {
        discogsId: result.id,
        artist: result.artist,
        album: result.title,
        year: result.year.toString(),
        genre: result.genre,
        coverUrl: result.coverUrl,
      },
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Search Discogs',
          headerStyle: {
            backgroundColor: colors.background,
          },
          headerTintColor: colors.text,
          headerShadowVisible: false,
        }}
      />

      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <View style={styles.searchIcon}>
            <IconSymbol
              ios_icon_name="magnifyingglass"
              android_material_icon_name="search"
              size={20}
              color={colors.textSecondary}
            />
          </View>
          <TextInput
            style={styles.searchInput}
            placeholder="Artist - Album (or just artist/album)"
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
            autoFocus
          />
        </View>

        <TouchableOpacity
          style={[styles.searchButton, (!searchQuery.trim() || isSearching) && styles.searchButtonDisabled]}
          onPress={handleSearch}
          disabled={!searchQuery.trim() || isSearching}
        >
          {isSearching ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.searchButtonText}>Search</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {isSearching ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : !hasSearched ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <IconSymbol
                ios_icon_name="magnifyingglass"
                android_material_icon_name="search"
                size={64}
                color={colors.textSecondary}
              />
            </View>
            <Text style={styles.emptyText}>
              Search for vinyl records on Discogs
            </Text>
            <Text style={[styles.emptyText, { fontSize: 14, marginTop: 8 }]}>
              Try: "Pink Floyd - The Wall" or just "Beatles"
            </Text>
          </View>
        ) : results.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <IconSymbol
                ios_icon_name="exclamationmark.circle"
                android_material_icon_name="error"
                size={64}
                color={colors.textSecondary}
              />
            </View>
            <Text style={styles.emptyText}>
              No results found. Try a different search.
            </Text>
          </View>
        ) : (
          <>
            {results.map((result, index) => (
              <TouchableOpacity
                key={index}
                style={styles.resultItem}
                onPress={() => handleSelectResult(result)}
              >
                <Image
                  source={{ uri: result.coverUrl }}
                  style={styles.coverImage}
                  resizeMode="cover"
                />
                <View style={styles.resultInfo}>
                  <Text style={styles.resultTitle} numberOfLines={1}>
                    {result.title}
                  </Text>
                  <Text style={styles.resultArtist} numberOfLines={1}>
                    {result.artist}
                  </Text>
                  <Text style={styles.resultMeta}>
                    {result.year} • {result.genre}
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
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
