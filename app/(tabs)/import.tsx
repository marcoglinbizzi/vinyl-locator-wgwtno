
import { colors } from '@/styles/commonStyles';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import React, { useState } from 'react';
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

interface ImportResultData {
  success: boolean;
  imported: number;
  errors: Array<{ row: number; error: string }>;
  duplicates?: DuplicateInfo[];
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
  const [importResult, setImportResult] = useState<ImportResultData | null>(null);

  console.log('[ImportScreen] Rendered');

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
        setImportResult(null);
        console.log('[ImportScreen] File selected:', result.assets[0].name);
      }
    } catch (error) {
      console.error('[ImportScreen] Error picking document:', error);
      Alert.alert('Error', 'Failed to select file. Please try again.');
    }
  };

  const uploadCSV = async () => {
    if (!selectedFile) {
      console.log('[ImportScreen] No file selected');
      return;
    }

    console.log('[ImportScreen] User tapped Import Records button');
    setIsUploading(true);
    setImportResult(null);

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
        const errorText = await response.text();
        console.error('[ImportScreen] Upload error:', errorText);
        throw new Error(`Upload failed: ${response.status}`);
      }

      const result = await response.json();
      console.log('[ImportScreen] Import result:', result);
      
      setImportResult(result);
      
      let alertMessage = `Successfully imported ${result.imported} record${result.imported !== 1 ? 's' : ''}.`;
      if (result.errors && result.errors.length > 0) {
        alertMessage += ` ${result.errors.length} row${result.errors.length !== 1 ? 's' : ''} had errors.`;
      }
      if (result.duplicates && result.duplicates.length > 0) {
        alertMessage += ` ${result.duplicates.length} duplicate${result.duplicates.length !== 1 ? 's' : ''} detected.`;
      }
      
      if (result.success && result.imported > 0) {
        Alert.alert('Success!', alertMessage, [{ text: 'OK' }]);
      } else if (result.errors && result.errors.length > 0) {
        Alert.alert('Import Failed', 'No records were imported. Please check the error details below.', [{ text: 'OK' }]);
      }
    } catch (error) {
      console.error('[ImportScreen] Upload failed:', error);
      Alert.alert('Error', 'Failed to upload CSV. Please try again.');
    } finally {
      setIsUploading(false);
    }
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

          {selectedFile && (
            <TouchableOpacity
              style={[styles.importButton, isUploading && styles.importButtonDisabled]}
              onPress={uploadCSV}
              disabled={isUploading}
            >
              {isUploading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.importButtonText}>Import Records</Text>
              )}
            </TouchableOpacity>
          )}
        </View>

        {importResult && (
          <View style={styles.resultSection}>
            <Text style={styles.resultTitle}>Import Results</Text>
            
            {importResult.imported > 0 && (
              <Text style={styles.successText}>
                ✓ Successfully imported {importResult.imported} record{importResult.imported !== 1 ? 's' : ''}
              </Text>
            )}

            {importResult.duplicates && importResult.duplicates.length > 0 && (
              <View style={styles.duplicatesSection}>
                <Text style={styles.duplicatesTitle}>
                  ⚠️ Duplicates Detected: {importResult.duplicates.length}
                </Text>
                <Text style={styles.duplicatesSubtitle}>
                  These records were imported but match existing entries:
                </Text>
                <ScrollView style={styles.duplicatesList} nestedScrollEnabled>
                  {importResult.duplicates.map((dup, index) => (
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

            {importResult.errors && importResult.errors.length > 0 && (
              <View style={{ marginTop: 12 }}>
                <Text style={[styles.instructionText, { marginBottom: 8 }]}>
                  Errors ({importResult.errors.length}):
                </Text>
                {importResult.errors.map((error, index) => (
                  <Text key={index} style={styles.errorText}>
                    Row {error.row}: {error.error}
                  </Text>
                ))}
              </View>
            )}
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
