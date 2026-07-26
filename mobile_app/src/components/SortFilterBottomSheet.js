import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable } from 'react-native';
import { theme } from '../constants/theme';

export function SortFilterBottomSheet({ visible, onClose, activeSort, onSelectSort }) {
  const options = [
    { label: 'Recently Added', value: 'date' },
    { label: 'Target Proximity (Highest %)', value: 'proximity' },
    { label: 'Biggest Price Drop', value: 'drop' },
  ];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.overlayPress} onPress={onClose} />
        <View style={styles.sheetContainer}>
          <View style={styles.dragHandle} />
          <Text style={styles.title}>Filter & Sort Products</Text>
          {options.map((opt) => (
            <Pressable
              key={opt.value}
              style={[
                styles.optionRow,
                activeSort === opt.value && styles.optionSelected,
              ]}
              onPress={() => {
                onSelectSort(opt.value);
                onClose();
              }}
            >
              <Text
                style={[
                  styles.optionText,
                  activeSort === opt.value && styles.optionTextSelected,
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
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
    paddingBottom: 34,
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
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    marginBottom: 16,
  },
  optionRow: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: theme.radius.button,
    marginBottom: 8,
    backgroundColor: theme.colors.bgSurfaceAlt,
  },
  optionSelected: {
    backgroundColor: theme.colors.purpleDeep,
  },
  optionText: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  optionTextSelected: {
    color: '#FFFFFF',
  },
});
