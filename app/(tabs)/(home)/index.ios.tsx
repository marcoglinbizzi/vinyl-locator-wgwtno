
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
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/styles/commonStyles';
import { VinylRecord } from '@/types/Record';
import { IconSymbol } from '@/components/IconSymbol';

export default function CollectionScreen() {
  console.log('CollectionScreen (iOS): Component rendered');
  
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [records, setRecords] = useState<VinylRecord[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<VinylRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  
  const [genres, setGenres] = useState<string[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [years, setYears] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);

  useEffect(() => {
    console.log('CollectionScreen (iOS): Fetching records on mount');
    fetchRecords();
  }, []);

  useEffect(() => {
    console.log('CollectionScreen (iOS): Applying filters', { searchQuery, selectedGenre, selectedLocation, selectedYear, selectedType });
    applyFilters();
  }, [records, searchQuery, selectedGenre, selectedLocation, selectedYear, selectedType]);

  const fetchRecords = async () => {
    console.log('CollectionScreen (iOS): fetchRecords called');
    try {
      const { apiCall } = await import('@/utils/api');
      
      // Fetch all records from backend
      const data = await apiCall<VinylRecord[]>('/records');
      
      setRecords(data);
      
      // Extract unique values for filters
      const uniqueGenres = [...new Set(data.map(r => r.genre).filter(Boolean))] as string[];
      const uniqueLocations = [...new Set(data.map(r => r.location))];
      const uniqueYears = [...new Set(data.map(r => r.year?.toString()).filter(Boolean))] as string[];
      const uniqueTypes = [...new Set(data.map(r => r.type).filter(Boolean))] as string[];
      
      setGenres(uniqueGenres.sort());
      setLocations(uniqueLocations.sort());
      setYears(uniqueYears.sort((a, b) => parseInt(b) - parseInt(a)));
      setTypes(uniqueTypes.sort());
      
      console.log('CollectionScreen (iOS): Records fetched successfully', data.length);
    } catch (error) {
      console.error('CollectionScreen (iOS): Error fetching records:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...records];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        record =>
          record.artist.toLowerCase().includes(query) ||
          record.album.toLowerCase().includes(query)
      );
    }

    // Genre filter
    if (selectedGenre) {
      filtered = filtered.filter(record => record.genre === selectedGenre);
    }

    // Location filter
    if (selectedLocation) {
      filtered = filtered.filter(record => record.location === selectedLocation);
    }

    // Year filter
    if (selectedYear) {
      filtered = filtered.filter(record => record.year?.toString() === selectedYear);
    }

    // Type filter
    if (selectedType) {
      filtered = filtered.filter(record => record.type === selectedType);
    }

    setFilteredRecords(filtered);
  };

  const clearFilters = () => {
    console.log('CollectionScreen (iOS): Clearing all filters');
    setSearchQuery('');
    setSelectedGenre(null);
    setSelectedLocation(null);
    setSelectedYear(null);
    setSelectedType(null);
  };

  const handleAddPress = () => {
    console.log('CollectionScreen (iOS): User tapped Add button in header');
    router.push('/add-record-modal');
  };

  const hasActiveFilters = searchQuery || selectedGenre || selectedLocation || selectedYear || selectedType;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'My Collection',
          headerLargeTitle: true,
          headerTransparent: false,
          headerBlurEffect: 'systemMaterial',
          headerRight: () => (
            <TouchableOpacity onPress={handleAddPress} style={styles.headerButton}>
              <View style={styles.addButtonCircle}>
                <IconSymbol
                  ios_icon_name="plus"
                  android_material_icon_name="add"
                  size={22}
                  color="#FFFFFF"
                />
              </View>
            </TouchableOpacity>
          ),
        }}
      />

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <IconSymbol
          ios_icon_name="magnifyingglass"
          android_material_icon_name="search"
          size={20}
          color={colors.textSecondary}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search artist or album..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <IconSymbol
              ios_icon_name="xmark.circle.fill"
              android_material_icon_name="cancel"
              size={20}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filtersContainer}
        contentContainerStyle={styles.filtersContent}
      >
        {/* Type Filter */}
        <View style={styles.filterGroup}>
          <Text style={styles.filterLabel}>Type:</Text>
          <TouchableOpacity
            style={[styles.filterPill, !selectedType && styles.filterPillActive]}
            onPress={() => setSelectedType(null)}
          >
            <Text style={[styles.filterPillText, !selectedType && styles.filterPillTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          {types.map((type, index) => (
            <React.Fragment key={index}>
              <TouchableOpacity
                style={[styles.filterPill, selectedType === type && styles.filterPillActive]}
                onPress={() => setSelectedType(type)}
              >
                <Text style={[styles.filterPillText, selectedType === type && styles.filterPillTextActive]}>
                  {type}
                </Text>
              </TouchableOpacity>
            </React.Fragment>
          ))}
        </View>

        {/* Genre Filter */}
        <View style={styles.filterGroup}>
          <Text style={styles.filterLabel}>Genre:</Text>
          <TouchableOpacity
            style={[styles.filterPill, !selectedGenre && styles.filterPillActive]}
            onPress={() => setSelectedGenre(null)}
          >
            <Text style={[styles.filterPillText, !selectedGenre && styles.filterPillTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          {genres.map((genre, index) => (
            <React.Fragment key={index}>
              <TouchableOpacity
                style={[styles.filterPill, selectedGenre === genre && styles.filterPillActive]}
                onPress={() => setSelectedGenre(genre)}
              >
                <Text style={[styles.filterPillText, selectedGenre === genre && styles.filterPillTextActive]}>
                  {genre}
                </Text>
              </TouchableOpacity>
            </React.Fragment>
          ))}
        </View>

        {/* Location Filter */}
        <View style={styles.filterGroup}>
          <Text style={styles.filterLabel}>Location:</Text>
          <TouchableOpacity
            style={[styles.filterPill, !selectedLocation && styles.filterPillActive]}
            onPress={() => setSelectedLocation(null)}
          >
            <Text style={[styles.filterPillText, !selectedLocation && styles.filterPillTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          {locations.map((location, index) => (
            <React.Fragment key={index}>
              <TouchableOpacity
                style={[styles.filterPill, selectedLocation === location && styles.filterPillActive]}
                onPress={() => setSelectedLocation(location)}
              >
                <Text style={[styles.filterPillText, selectedLocation === location && styles.filterPillTextActive]}>
                  {location}
                </Text>
              </TouchableOpacity>
            </React.Fragment>
          ))}
        </View>

        {/* Year Filter */}
        <View style={styles.filterGroup}>
          <Text style={styles.filterLabel}>Year:</Text>
          <TouchableOpacity
            style={[styles.filterPill, !selectedYear && styles.filterPillActive]}
            onPress={() => setSelectedYear(null)}
          >
            <Text style={[styles.filterPillText, !selectedYear && styles.filterPillTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          {years.map((year, index) => (
            <React.Fragment key={index}>
              <TouchableOpacity
                style={[styles.filterPill, selectedYear === year && styles.filterPillActive]}
                onPress={() => setSelectedYear(year)}
              >
                <Text style={[styles.filterPillText, selectedYear === year && styles.filterPillTextActive]}>
                  {year}
                </Text>
              </TouchableOpacity>
            </React.Fragment>
          ))}
        </View>
      </ScrollView>

      {/* Clear Filters Button */}
      {hasActiveFilters && (
        <TouchableOpacity style={styles.clearFiltersButton} onPress={clearFilters}>
          <Text style={styles.clearFiltersText}>Clear Filters</Text>
        </TouchableOpacity>
      )}

      {/* Records Grid */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView style={styles.recordsContainer} contentContainerStyle={styles.recordsContent}>
          <Text style={styles.resultCount}>
            {filteredRecords.length} {filteredRecords.length === 1 ? 'record' : 'records'}
          </Text>
          <View style={styles.grid}>
            {filteredRecords.map((record, index) => (
              <React.Fragment key={index}>
                <TouchableOpacity style={styles.recordCard}>
                  <Image
                    source={{ uri: record.coverUrl || 'https://images.unsplash.com/photo-1619983081563-430f63602796?w=400' }}
                    style={styles.coverImage}
                  />
                  <View style={styles.recordInfo}>
                    <Text style={styles.albumTitle} numberOfLines={2}>
                      {record.album}
                    </Text>
                    <Text style={styles.artistName} numberOfLines={1}>
                      {record.artist}
                    </Text>
                    <View style={styles.recordMeta}>
                      {record.year && (
                        <Text style={styles.metaText}>{record.year}</Text>
                      )}
                      {record.type && (
                        <Text style={styles.typeBadge}>{record.type}</Text>
                      )}
                      <Text style={styles.locationBadge}>{record.location}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </React.Fragment>
            ))}
          </View>
          
          {filteredRecords.length === 0 && (
            <View style={styles.emptyState}>
              <IconSymbol
                ios_icon_name="opticaldisc"
                android_material_icon_name="album"
                size={64}
                color={colors.textSecondary}
              />
              <Text style={styles.emptyStateText}>No records found</Text>
              <Text style={styles.emptyStateSubtext}>
                {hasActiveFilters ? 'Try adjusting your filters' : 'Add your first record to get started'}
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
  headerButton: {
    marginRight: 0,
  },
  addButtonCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundSecondary,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 16,
    paddingHorizontal: 12,
    borderRadius: 10,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
  },
  filtersContainer: {
    maxHeight: 120,
    marginBottom: 12,
  },
  filtersContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  filterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  filterLabel: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterPillText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  clearFiltersButton: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 8,
  },
  clearFiltersText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '600',
  },
  recordsContainer: {
    flex: 1,
  },
  recordsContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  resultCount: {
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  recordCard: {
    width: '48%',
    marginBottom: 12,
  },
  coverImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 4,
    backgroundColor: colors.backgroundSecondary,
  },
  recordInfo: {
    marginTop: 8,
  },
  albumTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  artistName: {
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: 4,
  },
  recordMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  metaText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  typeBadge: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '600',
  },
  locationBadge: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
