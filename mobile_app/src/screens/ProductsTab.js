import React from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Pressable, ScrollView, Modal, TextInput, Alert } from 'react-native';
import { theme } from '../constants/theme';
import { Package, SlidersHorizontal, Plus, FolderPlus, TrendingDown, CheckCircle } from 'lucide-react-native';
import { ProductCard } from '../components/ProductCard';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { EmptyState } from '../components/EmptyState';
import { SortFilterBottomSheet } from '../components/SortFilterBottomSheet';

export function ProductsTab({
  products,
  groups = [],
  loading,
  onRefresh,
  onDeleteProduct,
  onCreateGroup,
  onDeleteGroup,
  onAssignProductGroup,
  onOpenAddProduct,
}) {
  const [sortModalVisible, setSortModalVisible] = React.useState(false);
  const [activeSort, setActiveSort] = React.useState('date');
  const [selectedGroupId, setSelectedGroupId] = React.useState('all'); // 'all' | number
  const [groupModalVisible, setGroupModalVisible] = React.useState(false);
  const [newGroupName, setNewGroupName] = React.useState('');
  const [creatingGroup, setCreatingGroup] = React.useState(false);

  const groupProducts = React.useMemo(() => {
    if (selectedGroupId === 'all') return products;
    return products.filter((p) => p.group_id === selectedGroupId);
  }, [products, selectedGroupId]);

  const selectedGroup = React.useMemo(
    () => groups.find((g) => g.id === selectedGroupId) || null,
    [groups, selectedGroupId]
  );

  const groupStats = React.useMemo(() => {
    const drops = groupProducts.filter(
      (p) => p.initial_price && p.current_price !== null && p.current_price < p.initial_price
    ).length;
    const hits = groupProducts.filter(
      (p) => p.target_price && p.current_price !== null && p.current_price <= p.target_price
    ).length;
    const totalCurrent = groupProducts.reduce((sum, p) => sum + (p.current_price ?? 0), 0);
    const totalSavings = groupProducts.reduce((sum, p) => {
      if (p.initial_price && p.current_price !== null && p.current_price < p.initial_price) {
        return sum + (p.initial_price - p.current_price);
      }
      return sum;
    }, 0);
    const symbol = groupProducts[0]?.currency_symbol || 'Rs';
    return { drops, hits, totalCurrent, totalSavings, symbol };
  }, [groupProducts]);

  const sortedProducts = React.useMemo(() => {
    const list = [...groupProducts];
    if (activeSort === 'drop') {
      return list.sort((a, b) => {
        const dropA = a.initial_price && a.current_price ? a.initial_price - a.current_price : 0;
        const dropB = b.initial_price && b.current_price ? b.initial_price - b.current_price : 0;
        return dropB - dropA;
      });
    } else if (activeSort === 'proximity') {
      return list.sort((a, b) => {
        const targetA = a.target_price || 0;
        const targetB = b.target_price || 0;
        return targetB - targetA;
      });
    }
    return list;
  }, [groupProducts, activeSort]);

  const handleSaveGroup = async () => {
    const trimmed = newGroupName.trim();
    if (!trimmed || creatingGroup || !onCreateGroup) return;
    setCreatingGroup(true);
    try {
      const created = await onCreateGroup(trimmed);
      if (created) {
        setNewGroupName('');
        setGroupModalVisible(false);
        setSelectedGroupId(created.id);
      }
    } finally {
      setCreatingGroup(false);
    }
  };

  const confirmDeleteGroup = (group) => {
    if (!onDeleteGroup) return;
    Alert.alert(
      'Delete Group',
      `Remove group "${group.name}"? All items inside will stay in All Items.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (selectedGroupId === group.id) setSelectedGroupId('all');
            onDeleteGroup(group.id);
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Tracked Products</Text>
          <Text style={styles.subtitle}>
            {selectedGroup
              ? `${selectedGroup.name} · ${sortedProducts.length} items`
              : `${products.length} items currently monitored`}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable style={styles.iconBtn} onPress={() => setSortModalVisible(true)}>
            <SlidersHorizontal size={18} color={theme.colors.purpleDeep} />
          </Pressable>
          <Pressable style={styles.addBtn} onPress={onOpenAddProduct}>
            <Plus size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Group Filter Pills */}
      <View style={styles.groupBarWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groupBar}>
          <Pressable
            style={[styles.groupChip, selectedGroupId === 'all' && styles.groupChipActive]}
            onPress={() => setSelectedGroupId('all')}
          >
            <Text style={[styles.groupChipText, selectedGroupId === 'all' && styles.groupChipTextActive]}>
              All Items ({products.length})
            </Text>
          </Pressable>

          {groups.map((g) => {
            const count = products.filter((p) => p.group_id === g.id).length;
            const active = selectedGroupId === g.id;
            return (
              <Pressable
                key={g.id}
                style={[styles.groupChip, active && styles.groupChipActive]}
                onPress={() => setSelectedGroupId(g.id)}
                onLongPress={() => confirmDeleteGroup(g)}
              >
                <Text style={[styles.groupChipText, active && styles.groupChipTextActive]}>
                  {g.name} ({count})
                </Text>
              </Pressable>
            );
          })}

          <Pressable style={styles.addGroupChip} onPress={() => setGroupModalVisible(true)}>
            <FolderPlus size={14} color={theme.colors.purpleDeep} />
            <Text style={styles.addGroupChipText}>New Group</Text>
          </Pressable>
        </ScrollView>
      </View>

      {/* Group Summary Card */}
      {selectedGroup && (
        <View style={styles.groupSummaryCard}>
          <View style={styles.groupSummaryHeader}>
            <Text style={styles.groupSummaryTitle}>{selectedGroup.name} Summary</Text>
            <Pressable onPress={() => confirmDeleteGroup(selectedGroup)}>
              <Text style={styles.deleteGroupLink}>Delete Group</Text>
            </Pressable>
          </View>
          <View style={styles.groupStatsRow}>
            <View style={styles.groupStat}>
              <Text style={styles.groupStatLabel}>Total Current</Text>
              <Text style={styles.groupStatVal}>
                {groupStats.symbol}{groupStats.totalCurrent.toFixed(2)}
              </Text>
            </View>
            <View style={styles.groupStat}>
              <Text style={styles.groupStatLabel}>Price Drops</Text>
              <View style={styles.groupStatInline}>
                <TrendingDown size={13} color={theme.colors.successMint} />
                <Text style={[styles.groupStatVal, { color: theme.colors.successMint }]}>
                  {groupStats.drops}
                  {groupStats.totalSavings > 0 ? ` (-${groupStats.symbol}${groupStats.totalSavings.toFixed(0)})` : ''}
                </Text>
              </View>
            </View>
            <View style={styles.groupStat}>
              <Text style={styles.groupStatLabel}>Targets Hit</Text>
              <View style={styles.groupStatInline}>
                <CheckCircle size={13} color={theme.colors.purpleDeep} />
                <Text style={styles.groupStatVal}>{groupStats.hits}</Text>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* Main List */}
      {loading ? (
        <View style={styles.loadingList}>
          <SkeletonLoader height={220} />
          <SkeletonLoader height={220} />
        </View>
      ) : sortedProducts.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={Package}
            title={selectedGroup ? `No items in "${selectedGroup.name}"` : 'No tracked items yet'}
            description={
              selectedGroup
                ? 'Assign existing items from All Items or tap + to track a product in this group.'
                : 'Add products from your favorite stores to monitor prices and target drops.'
            }
            actionLabel="+ Track Product"
            onAction={onOpenAddProduct}
          />
        </View>
      ) : (
        <FlatList
          data={sortedProducts}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              groups={groups}
              onAssignGroup={onAssignProductGroup}
              onDelete={onDeleteProduct}
            />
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

      {/* Sort Sheet */}
      <SortFilterBottomSheet
        visible={sortModalVisible}
        onClose={() => setSortModalVisible(false)}
        activeSort={activeSort}
        onSelectSort={setActiveSort}
      />

      {/* Create Group Modal */}
      <Modal
        visible={groupModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setGroupModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New Product Group</Text>
            <Text style={styles.modalSub}>
              Group items together (e.g. Eid Outfit, Desk Setup) to track their combined prices and drops.
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Group name"
              placeholderTextColor={theme.colors.textSecondary}
              value={newGroupName}
              onChangeText={setNewGroupName}
              maxLength={80}
              autoFocus
            />
            <View style={styles.modalBtnRow}>
              <Pressable
                style={[styles.modalBtn, styles.modalBtnCancel]}
                onPress={() => setGroupModalVisible(false)}
              >
                <Text style={styles.modalBtnCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalBtn, styles.modalBtnSave]}
                onPress={handleSaveGroup}
                disabled={creatingGroup}
              >
                <Text style={styles.modalBtnSaveText}>{creatingGroup ? 'Saving…' : 'Create'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: theme.colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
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
  groupBarWrap: {
    marginBottom: 10,
  },
  groupBar: {
    paddingHorizontal: 20,
    gap: 8,
    alignItems: 'center',
  },
  groupChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.bgSurface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  groupChipActive: {
    backgroundColor: theme.colors.purpleDeep,
    borderColor: theme.colors.purpleDeep,
  },
  groupChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  groupChipTextActive: {
    color: '#FFFFFF',
  },
  addGroupChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.bgSurfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  addGroupChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.purpleDeep,
  },
  groupSummaryCard: {
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 12,
    borderRadius: theme.radius.card - 2,
    backgroundColor: theme.colors.bgSurface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    ...theme.shadows.card,
  },
  groupSummaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  groupSummaryTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.purpleDeep,
  },
  deleteGroupLink: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.dangerMuted,
  },
  groupStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  groupStat: {
    flex: 1,
  },
  groupStatLabel: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginBottom: 2,
  },
  groupStatInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  groupStatVal: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(46, 27, 51, 0.55)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: theme.colors.bgSurface,
    borderRadius: theme.radius.card,
    padding: 20,
    ...theme.shadows.modal,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.purpleDeep,
    marginBottom: 4,
  },
  modalSub: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: 14,
    lineHeight: 18,
  },
  modalInput: {
    backgroundColor: theme.colors.bgSurfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    borderRadius: theme.radius.input,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: theme.colors.textPrimary,
    marginBottom: 16,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: theme.radius.button,
    alignItems: 'center',
  },
  modalBtnCancel: {
    backgroundColor: theme.colors.bgSurfaceAlt,
  },
  modalBtnCancelText: {
    color: theme.colors.textPrimary,
    fontWeight: '600',
  },
  modalBtnSave: {
    backgroundColor: theme.colors.purpleDeep,
  },
  modalBtnSaveText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
