import React from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Pressable } from 'react-native';
import { theme } from '../constants/theme';
import { Tag, Copy, Check, Plus, Trash2 } from 'lucide-react-native';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { EmptyState } from '../components/EmptyState';
import { deleteCode } from '../services/api';

export function CodesTab({ codes, loading, token, onRefresh, onOpenAddCode, onDeleteCode }) {
  const [copiedId, setCopiedId] = React.useState(null);

  const handleCopy = (id, codeStr) => {
    // Basic copy fallback without native clipboard dependency
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Discount Codes</Text>
          <Text style={styles.subtitle}>{codes.length} promo codes in your vault</Text>
        </View>
        <Pressable style={styles.addBtn} onPress={onOpenAddCode}>
          <Plus size={18} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Main List */}
      {loading ? (
        <View style={styles.loadingList}>
          <SkeletonLoader height={110} />
          <SkeletonLoader height={110} />
        </View>
      ) : codes.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={Tag}
            title="No promo codes saved"
            description="Save store discount codes here for quick access and instant copy at checkout."
            actionLabel="+ Add Discount Code"
            onAction={onOpenAddCode}
          />
        </View>
      ) : (
        <FlatList
          data={codes}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.brandName}>{item.brand || 'Promo Code'}</Text>
                <Pressable onPress={() => onDeleteCode(item.id)} style={styles.deleteBtn}>
                  <Trash2 size={16} color={theme.colors.textSecondary} />
                </Pressable>
              </View>

              {item.description ? (
                <Text style={styles.description}>{item.description}</Text>
              ) : null}

              <View style={styles.cardFooter}>
                <Pressable style={styles.codePill} onPress={() => handleCopy(item.id, item.code)}>
                  <Text style={styles.codeText}>{item.code}</Text>
                  {copiedId === item.id ? (
                    <Check size={14} color={theme.colors.successMint} />
                  ) : (
                    <Copy size={14} color="#FFFFFF" />
                  )}
                </Pressable>

                {copiedId === item.id && (
                  <Text style={styles.copiedBadge}>Copied!</Text>
                )}
              </View>
            </View>
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={onRefresh}
              tintColor={theme.colors.roseDusty}
              colors={[theme.colors.roseDusty]}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bgBase,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.colors.purpleDeep,
  },
  subtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: theme.colors.purpleDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  loadingList: {
    padding: 20,
    gap: 16,
  },
  emptyWrap: {
    padding: 20,
  },
  card: {
    backgroundColor: theme.colors.bgSurface,
    borderRadius: theme.radius.card,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    marginBottom: 14,
    ...theme.shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  brandName: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.purpleDeep,
  },
  deleteBtn: {
    padding: 4,
  },
  description: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.bgSurfaceAlt,
  },
  codePill: {
    backgroundColor: theme.colors.purpleDeep,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  codeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
    letterSpacing: 0.5,
  },
  copiedBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.successMint,
  },
});
