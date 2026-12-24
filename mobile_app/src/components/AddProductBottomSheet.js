import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { theme } from '../constants/theme';
import { trackProduct } from '../services/api';

export function AddProductBottomSheet({ visible, onClose, token, groups = [], onSuccess }) {
  const [url, setUrl] = React.useState('');
  const [title, setTitle] = React.useState('');
  const [targetPrice, setTargetPrice] = React.useState('');
  const [groupId, setGroupId] = React.useState(null);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async () => {
    if (!url.trim()) {
      Alert.alert('Missing URL', 'Please enter a valid product URL.');
      return;
    }

    setLoading(true);
    try {
      await trackProduct(token, {
        url: url.trim(),
        title: title.trim() || undefined,
        target_price: targetPrice ? parseFloat(targetPrice) : null,
        group_id: groupId,
      });
      setUrl('');
      setTitle('');
      setTargetPrice('');
      setGroupId(null);
      onSuccess();
      onClose();
    } catch (error) {
      Alert.alert('SalePop Error', error.message || 'Failed to track product.');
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
            <Text style={styles.heading}>Track New Product</Text>
            <Text style={styles.subheading}>
              Paste a link to any store page. SalePop will auto-fetch the current price, title, and product image.
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Product URL *</Text>
              <TextInput
                style={styles.input}
                placeholder="https://..."
                placeholderTextColor={theme.colors.textSecondary}
                value={url}
                onChangeText={setUrl}
                autoCapitalize="none"
                keyboardType="url"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Title (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="Auto-detected if left empty"
                placeholderTextColor={theme.colors.textSecondary}
                value={title}
                onChangeText={setTitle}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Target Price (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 89.99"
                placeholderTextColor={theme.colors.textSecondary}
                value={targetPrice}
                onChangeText={setTargetPrice}
                keyboardType="decimal-pad"
              />
            </View>

            {groups.length > 0 && (
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Group (Optional)</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  <Pressable
                    style={[styles.groupChip, groupId === null && styles.groupChipActive]}
                    onPress={() => setGroupId(null)}
                  >
                    <Text style={[styles.groupChipText, groupId === null && styles.groupChipTextActive]}>
                      All Items only
                    </Text>
                  </Pressable>
                  {groups.map((g) => (
                    <Pressable
                      key={g.id}
                      style={[styles.groupChip, groupId === g.id && styles.groupChipActive]}
                      onPress={() => setGroupId(g.id)}
                    >
                      <Text style={[styles.groupChipText, groupId === g.id && styles.groupChipTextActive]}>
                        {g.name}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}

            <View style={styles.buttonRow}>
              <Pressable style={[styles.btn, styles.btnCancel]} onPress={onClose} disabled={loading}>
                <Text style={styles.btnCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.btn, styles.btnSubmit]} onPress={handleSubmit} disabled={loading}>
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.btnSubmitText}>Start Tracking</Text>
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
  groupChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: theme.colors.bgSurfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  groupChipActive: {
    backgroundColor: theme.colors.purpleDeep,
    borderColor: theme.colors.purpleDeep,
  },
  groupChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  groupChipTextActive: {
    color: '#FFFFFF',
  },
});
