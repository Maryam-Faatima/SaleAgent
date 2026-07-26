import React from 'react';
import { View, Text, StyleSheet, Pressable, Modal, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { theme } from '../constants/theme';
import { saveCode } from '../services/api';

export function AddCodeBottomSheet({ visible, onClose, token, onSuccess }) {
  const [brand, setBrand] = React.useState('');
  const [code, setCode] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async () => {
    if (!brand.trim() || !code.trim()) {
      Alert.alert('Missing Info', 'Please enter both store name and code.');
      return;
    }

    setLoading(true);
    try {
      await saveCode(token, {
        brand: brand.trim(),
        code: code.trim(),
        description: description.trim() || undefined,
      });
      setBrand('');
      setCode('');
      setDescription('');
      onSuccess();
      onClose();
    } catch (error) {
      Alert.alert('SalePop Error', error.message || 'Failed to save discount code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.backdrop}
      >
        <Pressable style={styles.overlayPress} onPress={onClose} />
        <View style={styles.sheetContainer}>
          <View style={styles.dragHandle} />
          
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.heading}>Save Discount Code</Text>
            <Text style={styles.subheading}>
              Keep your promo codes organized and tap to copy them instantly at checkout.
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Brand / Store Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Nike, Amazon, Sephora"
                placeholderTextColor={theme.colors.textSecondary}
                value={brand}
                onChangeText={setBrand}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Promo Code *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. SAVE20"
                placeholderTextColor={theme.colors.textSecondary}
                value={code}
                onChangeText={setCode}
                autoCapitalize="characters"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Description (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 20% off all shoes"
                placeholderTextColor={theme.colors.textSecondary}
                value={description}
                onChangeText={setDescription}
              />
            </View>

            <View style={styles.buttonRow}>
              <Pressable style={[styles.btn, styles.btnCancel]} onPress={onClose} disabled={loading}>
                <Text style={styles.btnCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.btn, styles.btnSubmit]} onPress={handleSubmit} disabled={loading}>
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.btnSubmitText}>Save Code</Text>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(46, 27, 51, 0.6)',
    justifyContent: 'flex-end',
  },
  overlayPress: {
    flex: 1,
  },
  sheetContainer: {
    backgroundColor: theme.colors.bgSurface,
    borderTopLeftRadius: theme.radius.modal,
    borderTopRightRadius: theme.radius.modal,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '85%',
    ...theme.shadows.modal,
  },
  dragHandle: {
    width: 40,
    height: 5,
    borderRadius: 999,
    backgroundColor: theme.colors.borderSubtle,
    alignSelf: 'center',
    marginBottom: 16,
  },
  content: {
    paddingBottom: 20,
  },
  heading: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    marginBottom: 4,
  },
  subheading: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: 20,
    lineHeight: 18,
  },
  inputGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: theme.colors.bgSurfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    borderRadius: theme.radius.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: theme.colors.textPrimary,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
  },
  btn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: theme.radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCancel: {
    backgroundColor: theme.colors.bgSurfaceAlt,
  },
  btnCancelText: {
    color: theme.colors.textPrimary,
    fontWeight: '600',
    fontSize: 15,
  },
  btnSubmit: {
    backgroundColor: theme.colors.purpleDeep,
  },
  btnSubmitText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
