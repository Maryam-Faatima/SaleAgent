import React from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Pressable, Modal, TextInput, Alert } from 'react-native';
import { theme } from '../constants/theme';
import { Package, SlidersHorizontal, Plus, FolderPlus, Folder, ArrowLeft, TrendingDown, CheckCircle, Trash2 } from 'lucide-react-native';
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
  const [activeTab, setActiveTab] = React.useState('all'); // 'all' | 'groups'
  const [selectedGroupId, setSelectedGroupId] = React.useState(null); // null | number
  const [groupModalVisible, setGroupModalVisible] = React.useState(false);
  const [newGroupName, setNewGroupName] = React.useState('');
  const [creatingGroup, setCreatingGroup] = React.useState(false);

  const selectedGroup = React.useMemo(
    () => (activeTab === 'groups' && selectedGroupId !== null ? groups.find((g) => g.id === selectedGroupId) || null : null),
    [groups, selectedGroupId, activeTab]
  );

  const productInGroup = (p, gid) =>
    Array.isArray(p.group_ids) ? p.group_ids.includes(gid) : p.group_id === gid;

  const displayedSource = React.useMemo(() => {
    if (activeTab === 'groups' && selectedGroup) {
      return products.filter((p) => productInGroup(p, selectedGroup.id));
    }
    return products;
  }, [products, activeTab, selectedGroup]);

  const getGroupMetrics = (items) => {
    const drops = items.filter(
      (p) => p.initial_price && p.current_price !== null && p.current_price < p.initial_price
    ).length;
    const hits = items.filter(
      (p) => p.target_price && p.current_price !== null && p.current_price <= p.target_price
    ).length;
    const totalCurrent = items.reduce((sum, p) => sum + (p.current_price ?? 0), 0);
    const totalSavings = items.reduce((sum, p) => {
      if (p.initial_price && p.current_price !== null && p.current_price < p.initial_price) {
        return sum + (p.initial_price - p.current_price);
      }
      return sum;
    }, 0);
    const symbol = items[0]?.currency_symbol || 'Rs';
    return { drops, hits, totalCurrent, totalSavings, symbol };
  };

  const groupStats = React.useMemo(() => getGroupMetrics(displayedSource), [displayedSource]);

  const sortedProducts = React.useMemo(() => {
    const list = [...displayedSource];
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
  }, [displayedSource, activeSort]);

  const handleSaveGroup = async () => {
    const trimmed = newGroupName.trim();
    if (!trimmed || creatingGroup || !onCreateGroup) return;
    setCreatingGroup(true);
    try {
      const created = await onCreateGroup(trimmed);
      if (created) {
        setNewGroupName('');
        setGroupModalVisible(false);
      }
    } finally {
      setCreatingGroup(false);
    }
  };

  const confirmDeleteGroup = (group) => {
    if (!onDeleteGroup) return;
    Alert.alert(
      'Delete Group',
      `Remove group "${group.name}"? All items inside will stay in All Products.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (selectedGroupId === group.id) setSelectedGroupId(null);
            onDeleteGroup(group.id);
          },
        },
      ]
    );
  };

  const showProductList = activeTab === 'all' || selectedGroup !== null;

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

      {/* Main 2-Tab Switcher: All Products | Groups */}
      <View style={styles.segmentRow}>
        <Pressable
          style={[styles.segmentBtn, activeTab === 'all' && styles.segmentBtnActive]}
          onPress={() => {
            setActiveTab('all');
            setSelectedGroupId(null);
          }}
        >
          <Text style={[styles.segmentText, activeTab === 'all' && styles.segmentTextActive]}>
            All Products ({products.length})
          </Text>
        </Pressable>
        <Pressable
          style={[styles.segmentBtn, activeTab === 'groups' && styles.segmentBtnActive]}
          onPress={() => setActiveTab('groups')}
        >
          <Folder size={14} color={activeTab === 'groups' ? '#FFFFFF' : theme.colors.textPrimary} />
          <Text style={[styles.segmentText, activeTab === 'groups' && styles.segmentTextActive]}>
            Groups ({groups.length})
          </Text>
        </Pressable>
      </View>

      {/* GROUPS LIST VIEW */}
      {activeTab === 'groups' && !selectedGroup && (
        <View style={{ flex: 1 }}>
          <View style={styles.groupsTopAction}>
            <Text style={styles.groupsHint}>Tap a group to view its prices & drops</Text>
            <Pressable style={styles.makeGroupBtn} onPress={() => setGroupModalVisible(true)}>
              <FolderPlus size={14} color="#FFFFFF" />
              <Text style={styles.makeGroupBtnText}>Make a new group</Text>
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.loadingList}>
              <SkeletonLoader height={100} />
              <SkeletonLoader height={100} />
            </View>
          ) : groups.length === 0 ? (
            <View style={styles.emptyWrap}>
              <EmptyState
                icon={Folder}
                title="No groups yet"
                description="Create a group to track prices and drops for a specific collection of items."
                actionLabel="+ Make a new group"
                onAction={() => setGroupModalVisible(true)}
              />
            </View>
          ) : (
            <FlatList
              data={groups}
              keyExtractor={(g) => String(g.id)}
              contentContainerStyle={styles.listContent}
              refreshControl={
                <RefreshControl
                  refreshing={loading}
                  onRefresh={onRefresh}
                  tintColor={theme.colors.roseDusty}
                  colors={[theme.colors.roseDusty]}
                />
              }
              renderItem={({ item: g }) => {
                const gItems = products.filter((p) => productInGroup(p, g.id));
                const m = getGroupMetrics(gItems);
                return (
                  <Pressable style={styles.groupFolderCard} onPress={() => setSelectedGroupId(g.id)}>
                    <View style={styles.groupFolderHeader}>
                      <View style={styles.groupFolderTitleRow}>
                        <Folder size={18} color={theme.colors.roseDustyDark} />
                        <Text style={styles.groupFolderTitle}>{g.name}</Text>
                      </View>
                      <Pressable onPress={() => confirmDeleteGroup(g)} hitSlop={8}>
                        <Trash2 size={15} color={theme.colors.textSecondary} />
                      </Pressable>
                    </View>
                    <Text style={styles.groupFolderCount}>
                      {gItems.length} {gItems.length === 1 ? 'item' : 'items'}
                    </Text>
                    <View style={styles.groupStatsRow}>
                      <View style={styles.groupStat}>
                        <Text style={styles.groupStatLabel}>Combined</Text>
                        <Text style={styles.groupStatVal}>{m.symbol}{m.totalCurrent.toFixed(2)}</Text>
                      </View>
                      <View style={styles.groupStat}>
                        <Text style={styles.groupStatLabel}>Drops</Text>
                        <Text style={[styles.groupStatVal, { color: theme.colors.successMint }]}>{m.drops}</Text>
                      </View>
                      <View style={styles.groupStat}>
                        <Text style={styles.groupStatLabel}>Targets Hit</Text>
                        <Text style={styles.groupStatVal}>{m.hits}</Text>
                      </View>
                    </View>
                  </Pressable>
                );
              }}
            />
          )}
        </View>
      )}

      {/* SELECTED GROUP SUMMARY CARD */}
      {selectedGroup && (
        <View style={styles.groupSummaryCard}>
          <View style={styles.groupSummaryHeader}>
            <Pressable style={styles.backGroupsBtn} onPress={() => setSelectedGroupId(null)}>
              <ArrowLeft size={14} color={theme.colors.purpleDeep} />
              <Text style={styles.backGroupsText}>Back to Groups</Text>
            </Pressable>
            <Pressable onPress={() => confirmDeleteGroup(selectedGroup)}>
              <Text style={styles.deleteGroupLink}>Delete Group</Text>
            </Pressable>
          </View>
          <Text style={styles.groupSummaryTitle}>{selectedGroup.name}</Text>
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

      {/* PRODUCT LIST (All Products OR Selected Group) */}
      {showProductList && (
        loading ? (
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
                  ? 'Tap the three dots (⋮) on any product in All Products to add it to this group.'
                  : 'Add products from your favorite stores to monitor prices and target drops.'
              }
              actionLabel={selectedGroup ? undefined : '+ Track Product'}
              onAction={selectedGroup ? undefined : onOpenAddProduct}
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
                onCreateGroup={onCreateGroup}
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
        )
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
  segmentRow: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 12,
    gap: 10,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.bgSurface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  segmentBtnActive: {
    backgroundColor: theme.colors.purpleDeep,
    borderColor: theme.colors.purpleDeep,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  groupsTopAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 12,
    gap: 8,
  },
  groupsHint: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    flex: 1,
  },
  makeGroupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.purpleDeep,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
  },
  makeGroupBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  groupFolderCard: {
    backgroundColor: theme.colors.bgSurface,
    borderRadius: theme.radius.card,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    marginBottom: 12,
    ...theme.shadows.card,
  },
  groupFolderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  groupFolderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  groupFolderTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.purpleDeep,
  },
  groupFolderCount: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
    marginBottom: 10,
  },
  backGroupsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.bgSurfaceAlt,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.pill,
  },
  backGroupsText: {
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
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.purpleDeep,
    marginBottom: 8,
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
