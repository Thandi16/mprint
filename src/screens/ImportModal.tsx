import { getDocumentAsync } from 'expo-document-picker';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { importBook } from '../storage/database';

interface ImportModalProps {
  visible: boolean;
  onClose: () => void;
  onBookImported: () => void;
}

export default function ImportModal({ visible, onClose, onBookImported }: ImportModalProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [pageCount, setPageCount] = useState('');
  const [loading, setLoading] = useState(false);
  const [fileUri, setFileUri] = useState('');
  const [filename, setFilename] = useState('');
  const [step, setStep] = useState<'pick' | 'details'>('pick');

  const pickPDF = async () => {
    try {
      const result = await getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const file = result.assets[0];
      const sizeMb = (file.size ?? 0) / (1024 * 1024);

      if (sizeMb > 50) {
        Alert.alert(
          'Large file warning',
          `This PDF is ${sizeMb.toFixed(1)}MB. Large files may take longer to import. Continue?`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Continue', onPress: () => proceedWithFile(file) },
          ]
        );
        return;
      }

      proceedWithFile(file);
    } catch (error) {
      Alert.alert('Error', 'Could not open file picker.');
    }
  };
  const proceedWithFile = (file: any) => {
    setFileUri(file.uri);
    const name = file.name ?? 'book.pdf';
    setFilename(name);
    const guessedTitle = name.replace('.pdf', '').replace(/_/g, ' ');
    setTitle(guessedTitle);
    setStep('details');
  };

  const handleImport = () => {
    if (!title.trim()) {
      Alert.alert('Missing title', 'Please enter a title for this book.');
      return;
    }
    setLoading(true);
    importBook(
      fileUri,
      filename,
      { title: title.trim(), author: author.trim(), pageCount: parseInt(pageCount) || 0 },
      () => {
        setLoading(false);
        resetForm();
        onBookImported();
        onClose();
      }
    );
  };

  const resetForm = () => {
    setTitle('');
    setAuthor('');
    setPageCount('');
    setFileUri('');
    setFilename('');
    setStep('pick');
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {step === 'pick' ? 'Import a book' : 'Book details'}
          </Text>
          <TouchableOpacity onPress={() => { resetForm(); onClose(); }}>
            <Text style={styles.cancelButton}>Cancel</Text>
          </TouchableOpacity>
        </View>

        {step === 'pick' ? (
          <View style={styles.pickStep}>
            <Text style={styles.pickHint}>Select a PDF from your device</Text>
            <TouchableOpacity style={styles.pickButton} onPress={pickPDF}>
              <Text style={styles.pickButtonText}>Browse files</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.detailsStep}>
            <Text style={styles.fileSelected}>📄 {filename}</Text>

            <Text style={styles.label}>Title *</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Book title"
              placeholderTextColor="#aaa"
            />

            <Text style={styles.label}>Author</Text>
            <TextInput
              style={styles.input}
              value={author}
              onChangeText={setAuthor}
              placeholder="Author name"
              placeholderTextColor="#aaa"
            />

            <Text style={styles.label}>Page count</Text>
            <TextInput
              style={styles.input}
              value={pageCount}
              onChangeText={setPageCount}
              placeholder="e.g. 320"
              placeholderTextColor="#aaa"
              keyboardType="number-pad"
            />

            <TouchableOpacity
              style={styles.importButton}
              onPress={handleImport}
              disabled={loading}>
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.importButtonText}>Import book</Text>
              }
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F6F1',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 0.5,
    borderBottomColor: '#ddd',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  cancelButton: {
    fontSize: 16,
    color: '#4A90D9',
  },
  pickStep: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
  },
  pickHint: {
    fontSize: 16,
    color: '#888',
  },
  pickButton: {
    backgroundColor: '#1A1A1A',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  pickButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  detailsStep: {
    padding: 20,
    gap: 6,
  },
  fileSelected: {
    fontSize: 14,
    color: '#888',
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    color: '#444',
    marginTop: 12,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    color: '#1A1A1A',
    borderWidth: 0.5,
    borderColor: '#ddd',
  },
  importButton: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  importButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});