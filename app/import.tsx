
import React, { useState } from 'react';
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

interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
  duplicates?: DuplicateInfo[];
}

export default function ImportScreen() {
  console.log('ImportScreen: Component rendered');
  
  const router = useRouter();
  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<ImportResult | null>(null);

  const pickDocument = async () => {
    console.log('ImportScreen: User tapped Pick CSV File button');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'text/csv',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setSelectedFile(result.assets[0]);
        setUploadResult(null);
        console.log('ImportScreen: File selected:', result.assets[0].name);
      } else {
        console.log('ImportScreen: File selection cancelled');
      }
    } catch (error) {
      console.error('ImportScreen: Error picking document:', error);
      Alert.alert('Error', 'Failed to pick file');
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
    setUploadResult(null);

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

      if (response.ok) {
        const result: ImportResult = {
          success: data.imported || 0,
          failed: data.failed || 0,
          errors: data.errors || [],
          duplicates: data.duplicates || [],
        };
        setUploadResult(result);
        
        let alertMessage = `Successfully imported ${data.imported || 0} records.`;
        if (data.failed > 0) {
          alertMessage += ` ${data.failed} failed.`;
        }
        if (data.duplicates && data.duplicates.length > 0) {
          alertMessage += ` ${data.duplicates.length} duplicate(s) detected and imported.`;
        }
        
        Alert.alert('Import Complete', alertMessage);
      } else {
        throw new Error(data.error || 'Upload failed');
      }
    } catch (error) {
      console.error('ImportScreen: Error uploading CSV:', error);
      Alert.alert('Error', 'Failed to upload CSV file');
    } finally {
      setUploading(false);
    }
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

        <TouchableOpacity style={styles.pickButton} onPress={pickDocument}>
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

        {selectedFile && (
          <TouchableOpacity
            style={[styles.uploadButton, uploading && styles.uploadButtonDisabled]}
            onPress={uploadCSV}
            disabled={uploading}
          >
            {uploading ? (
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

        {uploadResult && (
          <View style={styles.result}>
            <Text style={styles.resultTitle}>Import Results:</Text>
            <Text style={styles.resultSuccess}>
              ✓ Successfully imported: {uploadResult.success}
            </Text>
            
            {uploadResult.duplicates && uploadResult.duplicates.length > 0 && (
              <View style={styles.duplicatesSection}>
                <Text style={styles.duplicatesTitle}>
                  ⚠️ Duplicates Detected: {uploadResult.duplicates.length}
                </Text>
                <Text style={styles.duplicatesSubtitle}>
                  These records were imported but match existing entries:
                </Text>
                <ScrollView style={styles.duplicatesList} nestedScrollEnabled>
                  {uploadResult.duplicates.map((dup, index) => (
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
            
            {uploadResult.failed > 0 && (
              <React.Fragment>
                <Text style={styles.resultFailed}>
                  ✗ Failed: {uploadResult.failed}
                </Text>
                {uploadResult.errors.length > 0 && (
                  <View style={styles.errors}>
                    <Text style={styles.errorsTitle}>Errors:</Text>
                    {uploadResult.errors.map((error, index) => (
                      <Text key={index} style={styles.errorText}>• {error}</Text>
                    ))}
                  </View>
                )}
              </React.Fragment>
            )}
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
  uploadButtonDisabled: {
    opacity: 0.6,
  },
  uploadButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.background,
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
