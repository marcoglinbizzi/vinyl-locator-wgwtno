
import { colors } from '@/styles/commonStyles';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import React, { useState, useEffect, useRef } from 'react';
import { IconSymbol } from '@/components/IconSymbol';
import * as DocumentPicker from 'expo-document-picker';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';
import { BACKEND_URL } from '@/utils/api';

interface DuplicateInfo {
  row: number;
  artist: string;
  album: string;
  existingRecordId: string;
  message: string;
}

interface ImportStatus {
  jobId: string;
  status: 'processing' | 'completed' | 'failed';
  progress: number;
  processedRows: number;
  totalRows: number;
  estimatedTimeRemaining: number;
  currentRow: number;
  startedAt: string;
  completedAt?: string;
  errors: Array<{ row: number; error: string }>;
  duplicates?: DuplicateInfo[];
  imported?: number;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  uploadSection: {
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    alignItems: 'center',
  },
  uploadIcon: {
    marginBottom: 16,
  },
  uploadButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  uploadButtonDisabled: {
    opacity: 0.5,
  },
  uploadButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  selectedFile: {
    marginTop: 16,
    padding: 12,
    backgroundColor: colors.background,
    borderRadius: 8,
    width: '100%',
  },
  selectedFileText: {
    color: colors.text,
    fontSize: 14,
  },
  instructionsSection: {
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  instructionText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 8,
  },
  codeBlock: {
    backgroundColor: colors.background,
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    marginBottom: 12,
  },
  codeText: {
    fontFamily: 'Courier',
    fontSize: 12,
    color: colors.text,
  },
  importButton: {
    backgroundColor: colors.accent,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  importButtonDisabled: {
    opacity: 0.5,
  },
  importButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  clearButton: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
  },
  clearButtonDisabled: {
    opacity: 0.5,
  },
  clearButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  progressSection: {
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 16,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: colors.background,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  progressStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressStat: {
    flex: 1,
  },
  progressStatLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  progressStatValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  progressPercentage: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  progressMessage: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  resultSection: {
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  successText: {
    fontSize: 16,
    color: '#4CAF50',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: '#FF5252',
    marginBottom: 4,
  },
  duplicatesSection: {
    marginTop: 12,
    marginBottom: 12,
    padding: 12,
    backgroundColor: colors.background,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#FFA726',
  },
  duplicatesTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFA726',
    marginBottom: 4,
  },
  duplicatesSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  duplicatesList: {
    maxHeight: 200,
  },
  duplicateItem: {
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBackground,
  },
  duplicateText: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '500',
  },
  duplicateMessage: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  noteText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginTop: 8,
  },
});

export default function ImportScreen() {
  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [importStatus, setImportStatus] = useState<ImportStatus | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  console.log('[ImportScreen] Rendered');

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  const pickDocument = async () => {
    console.log('[ImportScreen] User tapped Select CSV File button');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'text/csv',
        copyToCacheDirectory: true,
      });

      console.log('[ImportScreen] Document picker result:', result);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setSelectedFile(result.assets[0]);
        setImportStatus(null);
        console.log('[ImportScreen] File selected:', result.assets[0].name);
      }
    } catch (error) {
      console.error('[ImportScreen] Error picking document:', error);
      Alert.alert('Error', 'Failed to select file. Please try again.');
    }
  };

  const pollImportStatus = async (jobId: string) => {
    try {
      console.log('[ImportScreen] Polling import status for job:', jobId);
      const response = await fetch(`${BACKEND_URL}/records/import-status/${jobId}`);
      
      if (!response.ok) {
        console.error('[ImportScreen] Failed to fetch import status:', response.status);
        return;
      }

      const status: ImportStatus = await response.json();
      console.log('[ImportScreen] Import status update:', status);
      setImportStatus(status);

      // Stop polling if completed or failed
      if (status.status === 'completed' || status.status === 'failed') {
        console.log('[ImportScreen] Import finished with status:', status.status);
        setIsPolling(false);
        setIsUploading(false);
        
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }

        // Show completion alert
        if (status.status === 'completed') {
          let message = `Successfully imported ${status.imported || status.processedRows} records.`;
          if (status.errors && status.errors.length > 0) {
            message += ` ${status.errors.length} errors occurred.`;
          }
          if (status.duplicates && status.duplicates.length > 0) {
            message += ` ${status.duplicates.length} duplicates detected.`;
          }
          Alert.alert('Import Complete', message);
        } else {
          Alert.alert('Import Failed', 'The import process encountered an error.');
        }
      }
    } catch (error) {
      console.error('[ImportScreen] Error polling import status:', error);
    }
  };

  const uploadCSV = async () => {
    if (!selectedFile) {
      console.log('[ImportScreen] No file selected');
      return;
    }

    console.log('[ImportScreen] User tapped Import Records button');
    setIsUploading(true);
    setImportStatus(null);

    try {
      const formData = new FormData();
      
      const fileToUpload: any = {
        uri: selectedFile.uri,
        type: 'text/csv',
        name: selectedFile.name,
      };
      formData.append('file', fileToUpload);

      console.log('[ImportScreen] Uploading CSV to backend:', `${BACKEND_URL}/records/import-csv`);

      const response = await fetch(`${BACKEND_URL}/records/import-csv`, {
        method: 'POST',
        body: formData,
      });

      console.log('[ImportScreen] Upload response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Upload failed' }));
        const errorMessage = errorData.error || `Upload failed with status ${response.status}`;
        console.error('[ImportScreen] Upload error:', errorMessage);
        throw new Error(errorMessage);
      }

      const result = await response.json();
      console.log('[ImportScreen] Import started with jobId:', result.jobId);
      
      // Start polling for status updates
      setIsPolling(true);
      pollImportStatus(result.jobId);
      
      pollingIntervalRef.current = setInterval(() => {
        pollImportStatus(result.jobId);
      }, 1500); // Poll every 1.5 seconds

    } catch (error) {
      console.error('[ImportScreen] Upload failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to upload CSV';
      Alert.alert(
        'Upload Error',
        errorMessage + '\n\nPlease check that your CSV has the required columns: artist, album, and location.'
      );
      setIsUploading(false);
    }
  };

  const clearAllData = async () => {
    console.log('[ImportScreen] User tapped Clear All Data button');
    
    Alert.alert(
      'Clear All Data',
      'Are you sure you want to delete all records from your collection? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => console.log('[ImportScreen] Clear all data cancelled'),
        },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: async () => {
            console.log('[ImportScreen] User confirmed delete all data');
            setIsDeleting(true);
            
            try {
              console.log('[ImportScreen] Calling DELETE /records/all');
              const response = await fetch(`${BACKEND_URL}/records/all`, {
                method: 'DELETE',
              });

              if (!response.ok) {
                throw new Error('Failed to delete records');
              }

              const result = await response.json();
              console.log('[ImportScreen] Delete result:', result);
              
              Alert.alert(
                'Success',
                `Successfully deleted ${result.deletedCount} record${result.deletedCount !== 1 ? 's' : ''} from your collection.`,
                [
                  {
                    text: 'OK',
                    onPress: () => {
                      // Reset state
                      setSelectedFile(null);
                      setImportStatus(null);
                    },
                  },
                ]
              );
            } catch (error) {
              console.error('[ImportScreen] Error deleting all records:', error);
              Alert.alert('Error', 'Failed to delete records. Please try again.');
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  };

  const formatTime = (seconds: number): string => {
    if (seconds < 60) {
      return `${Math.round(seconds)}s`;
    }
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.round(seconds % 60);
    return `${minutes}m ${remainingSeconds}s`;
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Import CSV',
          headerStyle: {
            backgroundColor: colors.background,
          },
          headerTintColor: colors.text,
          headerShadowVisible: false,
        }}
      />
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Import Your Collection</Text>
          <Text style={styles.subtitle}>
            Upload a CSV file to bulk import your vinyl records
          </Text>
        </View>

        <View style={styles.uploadSection}>
          <View style={styles.uploadIcon}>
            <IconSymbol
              ios_icon_name="doc.text.fill"
              android_material_icon_name="description"
              size={48}
              color={colors.primary}
            />
          </View>

          <TouchableOpacity
            style={[styles.uploadButton, isUploading && styles.uploadButtonDisabled]}
            onPress={pickDocument}
            disabled={isUploading}
          >
            <IconSymbol
              ios_icon_name="folder.fill"
              android_material_icon_name="folder"
              size={20}
              color="#FFFFFF"
            />
            <Text style={styles.uploadButtonText}>Select CSV File</Text>
          </TouchableOpacity>

          {selectedFile && (
            <View style={styles.selectedFile}>
              <Text style={styles.selectedFileText}>
                📄 {selectedFile.name}
              </Text>
            </View>
          )}

          {selectedFile && !isPolling && (
            <TouchableOpacity
              style={[styles.importButton, isUploading && styles.importButtonDisabled]}
              onPress={uploadCSV}
              disabled={isUploading}
            >
              {isUploading && !isPolling ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.importButtonText}>Import Records</Text>
              )}
            </TouchableOpacity>
          )}

          {/* Clear All Data Button */}
          <TouchableOpacity
            style={[styles.clearButton, (isDeleting || isUploading || isPolling) && styles.clearButtonDisabled]}
            onPress={clearAllData}
            disabled={isDeleting || isUploading || isPolling}
          >
            {isDeleting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <React.Fragment>
                <IconSymbol
                  ios_icon_name="trash.fill"
                  android_material_icon_name="delete"
                  size={20}
                  color="#FFFFFF"
                />
                <Text style={styles.clearButtonText}>Clear All Data</Text>
              </React.Fragment>
            )}
          </TouchableOpacity>
        </View>

        {/* Progress Section */}
        {isPolling && importStatus && importStatus.status === 'processing' && (
          <View style={styles.progressSection}>
            <Text style={styles.progressTitle}>Importing Records...</Text>
            
            <Text style={styles.progressPercentage}>
              {Math.round(importStatus.progress)}%
            </Text>

            <View style={styles.progressBarContainer}>
              <View 
                style={[
                  styles.progressBarFill, 
                  { width: `${importStatus.progress}%` }
                ]} 
              />
            </View>

            <View style={styles.progressStats}>
              <View style={styles.progressStat}>
                <Text style={styles.progressStatLabel}>Processed</Text>
                <Text style={styles.progressStatValue}>
                  {importStatus.processedRows} / {importStatus.totalRows}
                </Text>
              </View>

              <View style={styles.progressStat}>
                <Text style={styles.progressStatLabel}>Current Row</Text>
                <Text style={styles.progressStatValue}>
                  {importStatus.currentRow}
                </Text>
              </View>

              <View style={styles.progressStat}>
                <Text style={styles.progressStatLabel}>Time Remaining</Text>
                <Text style={styles.progressStatValue}>
                  {formatTime(importStatus.estimatedTimeRemaining)}
                </Text>
              </View>
            </View>

            <Text style={styles.progressMessage}>
              Please wait while we import your records...
            </Text>
          </View>
        )}

        {/* Results Section */}
        {importStatus && importStatus.status === 'completed' && (
          <View style={styles.resultSection}>
            <Text style={styles.resultTitle}>Import Results</Text>
            
            {importStatus.imported !== undefined && importStatus.imported > 0 && (
              <Text style={styles.successText}>
                ✓ Successfully imported {importStatus.imported} record{importStatus.imported !== 1 ? 's' : ''}
              </Text>
            )}

            {importStatus.duplicates && importStatus.duplicates.length > 0 && (
              <View style={styles.duplicatesSection}>
                <Text style={styles.duplicatesTitle}>
                  ⚠️ Duplicates Detected: {importStatus.duplicates.length}
                </Text>
                <Text style={styles.duplicatesSubtitle}>
                  These records were imported but match existing entries:
                </Text>
                <ScrollView style={styles.duplicatesList} nestedScrollEnabled>
                  {importStatus.duplicates.map((dup, index) => (
                    <View key={index} style={styles.duplicateItem}>
                      <Text style={styles.duplicateText}>
                        Row {dup.row}: {dup.artist} - {dup.album}
                      </Text>
                      <Text style={styles.duplicateMessage}>{dup.message}</Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}

            {importStatus.errors && importStatus.errors.length > 0 && (
              <View style={{ marginTop: 12 }}>
                <Text style={[styles.instructionText, { marginBottom: 8 }]}>
                  Errors ({importStatus.errors.length}):
                </Text>
                {importStatus.errors.map((error, index) => (
                  <Text key={index} style={styles.errorText}>
                    Row {error.row}: {error.error}
                  </Text>
                ))}
              </View>
            )}
          </View>
        )}

        {importStatus && importStatus.status === 'failed' && (
          <View style={styles.resultSection}>
            <Text style={styles.resultTitle}>Import Failed</Text>
            <Text style={styles.errorText}>
              The import process encountered an error. Please check your CSV file and try again.
            </Text>
          </View>
        )}

        <View style={styles.instructionsSection}>
          <Text style={styles.instructionsTitle}>CSV Format Instructions</Text>
          
          <Text style={styles.instructionText}>
            Your CSV file should have the following columns:
          </Text>

          <View style={styles.codeBlock}>
            <Text style={styles.codeText}>
              artist,album,year,genre,location,type,discogsId
            </Text>
          </View>

          <Text style={styles.instructionText}>
            - <Text style={{ fontWeight: '600' }}>artist</Text>: Artist name (required)
          </Text>
          <Text style={styles.instructionText}>
            - <Text style={{ fontWeight: '600' }}>album</Text>: Album title (required)
          </Text>
          <Text style={styles.instructionText}>
            - <Text style={{ fontWeight: '600' }}>year</Text>: Release year (optional)
          </Text>
          <Text style={styles.instructionText}>
            - <Text style={{ fontWeight: '600' }}>genre</Text>: Music genre (optional)
          </Text>
          <Text style={styles.instructionText}>
            - <Text style={{ fontWeight: '600' }}>location</Text>: Physical location (required)
          </Text>
          <Text style={styles.instructionText}>
            - <Text style={{ fontWeight: '600' }}>type</Text>: Record type (optional, e.g., LP, EP, Single, Reissue)
          </Text>
          <Text style={styles.instructionText}>
            - <Text style={{ fontWeight: '600' }}>discogsId</Text>: Discogs release ID (optional)
          </Text>

          <Text style={[styles.instructionText, { marginTop: 12, fontWeight: '600' }]}>
            Example:
          </Text>

          <View style={styles.codeBlock}>
            <Text style={styles.codeText}>
              The Beatles,Abbey Road,1969,Rock,Shelf A1,LP,123456{'\n'}
              Pink Floyd,The Wall,1979,Rock,Shelf A2,Original Pressing,789012
            </Text>
          </View>

          <Text style={styles.noteText}>
            Note: All text will be automatically converted to proper case (Title Case). Duplicates will be imported and flagged for your review.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
