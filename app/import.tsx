
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { IconSymbol } from '@/components/IconSymbol';
import { BACKEND_URL } from '@/utils/api';
import { colors } from '@/styles/commonStyles';
import { SafeAreaView } from 'react-native-safe-area-context';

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

export default function ImportScreen() {
  console.log('ImportScreen: Component rendered');
  
  const router = useRouter();
  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [uploading, setUploading] = useState(false);
  const [importStatus, setImportStatus] = useState<ImportStatus | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  const pickDocument = async () => {
    console.log('ImportScreen: User tapped Pick CSV File button');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'text/csv',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setSelectedFile(result.assets[0]);
        setImportStatus(null);
        console.log('ImportScreen: File selected:', result.assets[0].name);
      } else {
        console.log('ImportScreen: File selection cancelled');
      }
    } catch (error) {
      console.error('ImportScreen: Error picking document:', error);
      Alert.alert('Error', 'Failed to pick file');
    }
  };

  const pollImportStatus = async (jobId: string) => {
    try {
      console.log('ImportScreen: Polling import status for job:', jobId);
      const response = await fetch(`${BACKEND_URL}/records/import-status/${jobId}`);
      
      if (!response.ok) {
        console.error('ImportScreen: Failed to fetch import status:', response.status);
        return;
      }

      const status: ImportStatus = await response.json();
      console.log('ImportScreen: Import status update:', status);
      setImportStatus(status);

      // Stop polling if completed or failed
      if (status.status === 'completed' || status.status === 'failed') {
        console.log('ImportScreen: Import finished with status:', status.status);
        setIsPolling(false);
        setUploading(false);
        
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
      console.error('ImportScreen: Error polling import status:', error);
    }
  };

  const uploadCSV = async () => {
    if (!selectedFile) {
      console.log('ImportScreen: No file selected');
      Alert.alert('Error', 'Please select a CSV file first');
      return;
    }

    console.log('ImportScreen: Starting CSV upload');
    setUploading(true);
    setImportStatus(null);

    try {
      const formData = new FormData();

      const fileToUpload: any = {
        uri: selectedFile.uri,
        type: selectedFile.mimeType || 'text/csv',
        name: selectedFile.name,
      };
      formData.append('file', fileToUpload);

      console.log('ImportScreen: Uploading to backend:', `${BACKEND_URL}/records/import-csv`);
      const response = await fetch(`${BACKEND_URL}/records/import-csv`, {
        method: 'POST',
        body: formData,
        headers: {
          Accept: 'application/json',
        },
      });

      const data = await response.json();
      console.log('ImportScreen: Upload response:', data);

      if (response.ok && data.jobId) {
        // Start polling for status updates
        console.log('ImportScreen: Starting status polling for jobId:', data.jobId);
        setIsPolling(true);
        pollImportStatus(data.jobId);
        
        pollingIntervalRef.current = setInterval(() => {
          pollImportStatus(data.jobId);
        }, 1500); // Poll every 1.5 seconds
      } else {
        const errorMessage = data.error || 'Upload failed';
        console.error('ImportScreen: Upload failed:', errorMessage);
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error('ImportScreen: Error uploading CSV:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to upload CSV file';
      Alert.alert(
        'Upload Error', 
        errorMessage + '\n\nPlease check that your CSV has the required columns: artist, album, and location.'
      );
      setUploading(false);
    }
  };

  const clearAllData = async () => {
    console.log('ImportScreen: User tapped Clear All Data button');
    
    Alert.alert(
      'Clear All Data',
      'Are you sure you want to delete all records from your collection? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => console.log('ImportScreen: Clear all data cancelled'),
        },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: async () => {
            console.log('ImportScreen: User confirmed delete all data');
            setIsDeleting(true);
            
            try {
              console.log('ImportScreen: Calling DELETE /records/all');
              const response = await fetch(`${BACKEND_URL}/records/all`, {
                method: 'DELETE',
              });

              if (!response.ok) {
                throw new Error('Failed to delete records');
              }

              const result = await response.json();
              console.log('ImportScreen: Delete result:', result);
              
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
              console.error('ImportScreen: Error deleting all records:', error);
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
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Import CSV',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          headerBackTitle: 'Back',
        }}
      />

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.header}>
          <IconSymbol
            ios_icon_name="square.and.arrow.up"
            android_material_icon_name="upload"
            size={64}
            color={colors.primary}
          />
          <Text style={styles.title}>Import Records from CSV</Text>
          <Text style={styles.subtitle}>
            Upload a CSV file with your vinyl collection data
          </Text>
        </View>

        <View style={styles.instructions}>
          <Text style={styles.instructionsTitle}>CSV Format:</Text>
          <Text style={styles.instructionsText}>
            Your CSV file should have the following columns:
          </Text>
          <Text style={styles.instructionsCode}>
            artist, album, year, genre, location, type
          </Text>
          <Text style={styles.instructionsText}>
            Example:
          </Text>
          <Text style={styles.instructionsCode}>
            Pink Floyd, The Dark Side of the Moon, 1973, Rock, Shelf A, LP
          </Text>
          <Text style={styles.instructionsNote}>
            Note: All text will be converted to proper case (Title Case). Duplicates will be imported and flagged for your review.
          </Text>
        </View>

        <TouchableOpacity 
          style={[styles.pickButton, uploading && styles.buttonDisabled]} 
          onPress={pickDocument}
          disabled={uploading}
        >
          <IconSymbol
            ios_icon_name="doc.text"
            android_material_icon_name="description"
            size={24}
            color={colors.background}
          />
          <Text style={styles.pickButtonText}>
            {selectedFile ? 'Change File' : 'Pick CSV File'}
          </Text>
        </TouchableOpacity>

        {selectedFile && (
          <View style={styles.fileInfo}>
            <IconSymbol
              ios_icon_name="checkmark.circle.fill"
              android_material_icon_name="check-circle"
              size={24}
              color={colors.primary}
            />
            <Text style={styles.fileName}>{selectedFile.name}</Text>
          </View>
        )}

        {selectedFile && !isPolling && (
          <TouchableOpacity
            style={[styles.uploadButton, uploading && styles.buttonDisabled]}
            onPress={uploadCSV}
            disabled={uploading}
          >
            {uploading && !isPolling ? (
              <ActivityIndicator color={colors.background} />
            ) : (
              <React.Fragment>
                <IconSymbol
                  ios_icon_name="arrow.up.circle.fill"
                  android_material_icon_name="cloud-upload"
                  size={24}
                  color={colors.background}
                />
                <Text style={styles.uploadButtonText}>Import Records</Text>
              </React.Fragment>
            )}
          </TouchableOpacity>
        )}

        {/* Clear All Data Button */}
        <TouchableOpacity
          style={[styles.clearButton, isDeleting && styles.buttonDisabled]}
          onPress={clearAllData}
          disabled={isDeleting || uploading || isPolling}
        >
          {isDeleting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <React.Fragment>
              <IconSymbol
                ios_icon_name="trash.fill"
                android_material_icon_name="delete"
                size={24}
                color="#FFFFFF"
              />
              <Text style={styles.clearButtonText}>Clear All Data</Text>
            </React.Fragment>
          )}
        </TouchableOpacity>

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
                <Text style={styles.progressStatLabel}>Time Left</Text>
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
          <View style={styles.result}>
            <Text style={styles.resultTitle}>Import Results:</Text>
            <Text style={styles.resultSuccess}>
              ✓ Successfully imported: {importStatus.imported || importStatus.processedRows}
            </Text>
            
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
              <React.Fragment>
                <Text style={styles.resultFailed}>
                  ✗ Errors: {importStatus.errors.length}
                </Text>
                <View style={styles.errors}>
                  <Text style={styles.errorsTitle}>Error Details:</Text>
                  {importStatus.errors.map((error, index) => (
                    <Text key={index} style={styles.errorText}>
                      • Row {error.row}: {error.error}
                    </Text>
                  ))}
                </View>
              </React.Fragment>
            )}
          </View>
        )}

        {importStatus && importStatus.status === 'failed' && (
          <View style={styles.result}>
            <Text style={styles.resultTitle}>Import Failed</Text>
            <Text style={styles.resultFailed}>
              The import process encountered an error. Please check your CSV file and try again.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
  },
  instructions: {
    backgroundColor: colors.backgroundSecondary,
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  instructionsText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  instructionsCode: {
    fontSize: 13,
    color: colors.primary,
    fontFamily: 'Courier',
    backgroundColor: colors.background,
    padding: 8,
    borderRadius: 4,
    marginBottom: 8,
  },
  instructionsNote: {
    fontSize: 12,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginTop: 8,
  },
  pickButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  pickButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.background,
  },
  fileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundSecondary,
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    gap: 12,
  },
  fileName: {
    fontSize: 14,
    color: colors.text,
    flex: 1,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 16,
    gap: 8,
  },
  uploadButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.background,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF3B30',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 24,
    gap: 8,
  },
  clearButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  progressSection: {
    backgroundColor: colors.backgroundSecondary,
    padding: 20,
    borderRadius: 12,
    marginTop: 24,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 16,
    textAlign: 'center',
  },
  progressPercentage: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.primary,
    textAlign: 'center',
    marginBottom: 12,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: colors.background,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  progressStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  progressStat: {
    flex: 1,
    alignItems: 'center',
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
  progressMessage: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  result: {
    backgroundColor: colors.backgroundSecondary,
    padding: 16,
    borderRadius: 12,
    marginTop: 24,
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  resultSuccess: {
    fontSize: 14,
    color: colors.primary,
    marginBottom: 8,
  },
  resultFailed: {
    fontSize: 14,
    color: colors.accent,
    marginBottom: 8,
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
    borderBottomColor: colors.backgroundSecondary,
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
  errors: {
    marginTop: 8,
  },
  errorsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
});
