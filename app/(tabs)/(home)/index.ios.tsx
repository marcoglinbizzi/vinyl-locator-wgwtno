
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
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/styles/commonStyles';
import { VinylRecord } from '@/types/Record';
import { IconSymbol } from '@/components/IconSymbol';
import { Picker } from '@react-native-picker/picker';

type ViewMode = 'grid' | 'list';

export default function CollectionScreen() {
  console.log('CollectionScreen (iOS): Component rendered');
  
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [records, setRecords] = useState<VinylRecord[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<VinylRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  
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

  const handleRecordPress = (record: VinylRecord) => {
    console.log('CollectionScreen (iOS): User tapped record:', record.id);
    router.push(`/record/${record.id}`);
  };

  const handleScanCollection = async () => {
    console.log('CollectionScreen (iOS): User initiated collection scan');
    
    Alert.alert(
      'Scan Collection',
      'This will search Discogs for all records that don\'t have album artwork. This may take a few minutes.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Scan',
          onPress: async () => {
            setScanning(true);
            try {
              const { apiCall } = await import('@/utils/api');
              
              // TODO: Backend Integration - POST /api/records/scan-collection
              // This endpoint will scan all records and fetch Discogs data
              const result = await apiCall<{ scanned: number; updated: number; skipped: number }>(
                '/records/scan-collection',
                { method: 'POST', body: JSON.stringify({}) }
              );
              
              console.log('CollectionScreen (iOS): Scan completed', result);
              Alert.alert(
                'Scan Complete',
                `Scanned ${result.scanned} records\nUpdated ${result.updated} records\nSkipped ${result.skipped} records`,
                [{ text: 'OK', onPress: () => fetchRecords() }]
              );
            } catch (error) {
              console.error('CollectionScreen (iOS): Error scanning collection:', error);
              Alert.alert('Error', 'Failed to scan collection. Please try again.');
            } finally {
              setScanning(false);
            }
          },
        },
      ]
    );
  };

  const toggleViewMode = () => {
    const newMode = viewMode === 'grid' ? 'list' : 'grid';
    console.log('CollectionScreen (iOS): Toggling view mode to:', newMode);
    setViewMode(newMode);
  };

  const toggleFilters = () => {
    console.log('CollectionScreen (iOS): Toggling filters visibility');
    setShowFilters(!showFilters);
  };

  const hasActiveFilters = searchQuery || selectedGenre || selectedLocation || selectedYear || selectedType;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'My Collection',
          headerLargeTitle: false,
          headerTransparent: false,
          headerBlurEffect: 'systemMaterial',
          headerRight: () => (
            <View style={styles.headerButtons}>
              <TouchableOpacity onPress={handleScanCollection} style={styles.headerButton} disabled={scanning}>
                {scanning ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <IconSymbol
                    ios_icon_name="arrow.clockwise"
                    android_material_icon_name="sync"
                    size={22}
                    color={colors.primary}
                  />
                )}
              </TouchableOpacity>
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
            </View>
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

      {/* Filters Toggle Button */}
      <View style={styles.filtersToggleContainer}>
        <TouchableOpacity style={styles.filtersToggleButton} onPress={toggleFilters}>
          <IconSymbol
            ios_icon_name="line.3.horizontal.decrease.circle"
            android_material_icon_name="filter-list"
            size={20}
            color={hasActiveFilters ? colors.primary : colors.text}
          />
          <Text style={[styles.filtersToggleText, hasActiveFilters && styles.filtersToggleTextActive]}>
            Filters{hasActiveFilters ? ' •' : ''}
          </Text>
          <IconSymbol
            ios_icon_name={showFilters ? "chevron.up" : "chevron.down"}
            android_material_icon_name={showFilters ? "expand-less" : "expand-more"}
            size={20}
            color={colors.text}
          />
        </TouchableOpacity>
        {hasActiveFilters && (
          <TouchableOpacity style={styles.clearFiltersButton} onPress={clearFilters}>
            <Text style={styles.clearFiltersText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Dropdowns - Collapsible */}
      {showFilters && (
        <View style={styles.filtersContainer}>
          <View style={styles.filtersRow}>
            {/* Type Filter */}
            <View style={styles.filterDropdown}>
              <Text style={styles.filterLabel}>Type</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={selectedType || 'all'}
                  onValueChange={(value) => setSelectedType(value === 'all' ? null : value)}
                  style={styles.picker}
                  itemStyle={styles.pickerItem}
                >
                  <Picker.Item label="All" value="all" />
                  {types.map((type, index) => (
                    <Picker.Item key={index} label={type} value={type} />
                  ))}
                </Picker>
              </View>
            </View>

            {/* Genre Filter */}
            <View style={styles.filterDropdown}>
              <Text style={styles.filterLabel}>Genre</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={selectedGenre || 'all'}
                  onValueChange={(value) => setSelectedGenre(value === 'all' ? null : value)}
                  style={styles.picker}
                  itemStyle={styles.pickerItem}
                >
                  <Picker.Item label="All" value="all" />
                  {genres.map((genre, index) => (
                    <Picker.Item key={index} label={genre} value={genre} />
                  ))}
                </Picker>
              </View>
            </View>
          </View>

          <View style={styles.filtersRow}>
            {/* Location Filter */}
            <View style={styles.filterDropdown}>
              <Text style={styles.filterLabel}>Location</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={selectedLocation || 'all'}
                  onValueChange={(value) => setSelectedLocation(value === 'all' ? null : value)}
                  style={styles.picker}
                  itemStyle={styles.pickerItem}
                >
                  <Picker.Item label="All" value="all" />
                  {locations.map((location, index) => (
                    <Picker.Item key={index} label={location} value={location} />
                  ))}
                </Picker>
              </View>
            </View>

            {/* Year Filter */}
            <View style={styles.filterDropdown}>
              <Text style={styles.filterLabel}>Year</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={selectedYear || 'all'}
                  onValueChange={(value) => setSelectedYear(value === 'all' ? null : value)}
                  style={styles.picker}
                  itemStyle={styles.pickerItem}
                >
                  <Picker.Item label="All" value="all" />
                  {years.map((year, index) => (
                    <Picker.Item key={index} label={year} value={year} />
                  ))}
                </Picker>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* View Toggle */}
      <View style={styles.controlsRow}>
        <Text style={styles.resultCount}>
          {filteredRecords.length} {filteredRecords.length === 1 ? 'record' : 'records'}
        </Text>
        <View style={{ flex: 1 }} />
        <TouchableOpacity style={styles.viewToggleButton} onPress={toggleViewMode}>
          <IconSymbol
            ios_icon_name={viewMode === 'grid' ? 'list.bullet' : 'square.grid.2x2'}
            android_material_icon_name={viewMode === 'grid' ? 'view-list' : 'grid-view'}
            size={20}
            color={colors.primary}
          />
          <Text style={styles.viewToggleText}>{viewMode === 'grid' ? 'List' : 'Grid'}</Text>
        </TouchableOpacity>
      </View>

      {/* Records Grid or List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView style={styles.recordsContainer} contentContainerStyle={styles.recordsContent}>
          {viewMode === 'grid' ? (
            <View style={styles.grid}>
              {filteredRecords.map((record, index) => (
                <React.Fragment key={index}>
                  <TouchableOpacity style={styles.recordCard} onPress={() => handleRecordPress(record)}>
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
                        <Text style={styles.locationBadge}>{record.location}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                </React.Fragment>
              ))}
            </View>
          ) : (
            <View style={styles.list}>
              {filteredRecords.map((record, index) => (
                <React.Fragment key={index}>
                  <TouchableOpacity style={styles.listItem} onPress={() => handleRecordPress(record)}>
                    <Image
                      source={{ uri: record.coverUrl || 'https://images.unsplash.com/photo-1619983081563-430f63602796?w=200' }}
                      style={styles.listCoverImage}
                    />
                    <View style={styles.listInfo}>
                      <Text style={styles.listAlbumTitle} numberOfLines={1}>
                        {record.album}
                      </Text>
                      <Text style={styles.listArtistName} numberOfLines={1}>
                        {record.artist}
                      </Text>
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
          )}
          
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
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerButton: {
    padding: 4,
  },
  addButtonCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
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
  filtersToggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
    gap: 12,
  },
  filtersToggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filtersToggleText: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  filtersToggleTextActive: {
    color: colors.primary,
  },
  clearFiltersButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.accent,
    borderRadius: 10,
  },
  clearFiltersText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  filtersContainer: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  filtersRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  filterDropdown: {
    flex: 1,
  },
  filterLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  pickerContainer: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  picker: {
    color: colors.text,
    height: 44,
  },
  pickerItem: {
    fontSize: 16,
    height: 120,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  resultCount: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  viewToggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 8,
  },
  viewToggleText: {
    color: colors.primary,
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
    marginBottom: 2,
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
  locationBadge: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  list: {
    gap: 1,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundSecondary,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  listCoverImage: {
    width: 60,
    height: 60,
    borderRadius: 4,
    backgroundColor: colors.background,
    marginRight: 12,
  },
  listInfo: {
    flex: 1,
  },
  listAlbumTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  listArtistName: {
    color: colors.textSecondary,
    fontSize: 14,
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
