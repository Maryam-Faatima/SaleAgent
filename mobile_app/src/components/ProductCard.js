import React from 'react';
import { View, Text, StyleSheet, Image, Pressable, Linking, Modal, TextInput } from 'react-native';
import { theme } from '../constants/theme';
import { ShoppingBag, CheckCircle, ExternalLink, Trash2, Folder, MoreVertical, FolderPlus, FolderMinus, Check, X, ChevronRight, ChevronDown } from 'lucide-react-native';

export function ProductCard({ product, onDelete, groups = [], onAssignGroup, onCreateGroup }) {
  const [imgError, setImgError] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [groupPickerVisible, setGroupPickerVisible] = React.useState(false);
  const [expandedSection, setExpandedSection] = React.useState(null); // null | 'add' | 'remove'
  const [detailVisible, setDetailVisible] = React.useState(false);
  const [creatingGroup, setCreatingGroup] = React.useState(false);
  const [newGroupName, setNewGroupName] = React.useState('');
  const [savingGroup, setSavingGroup] = React.useState(false);

  const memberIds = Array.isArray(product.group_ids)
    ? product.group_ids
    : product.group_id
    ? [product.group_id]
    : [];
  const memberNames = Array.isArray(product.group_names)
    ? product.group_names
    : product.group_name
    ? [product.group_name]
    : [];
  const memberGroups = groups.filter((g) => memberIds.includes(g.id));

  const handleConfirmDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await onDelete(product.id);
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  };

  const imageUrl = !imgError ? (product.image_url || null) : null;
  const originalPrice = product.initial_price || product.original_price || null;
  const currentPrice = product.current_price ?? originalPrice ?? null;
  const targetPrice = product.target_price || null;

  const isPriceDropped = originalPrice && currentPrice !== null && currentPrice < originalPrice;
  const isTargetHit = targetPrice && currentPrice !== null && currentPrice <= targetPrice;

  let progressPercent = 0;
  if (targetPrice && originalPrice && originalPrice > targetPrice) {
    const totalDiff = originalPrice - targetPrice;
    const currentDiff = originalPrice - (currentPrice ?? originalPrice);
    progressPercent = Math.min(100, Math.max(0, Math.round((currentDiff / totalDiff) * 100)));
  } else if (isTargetHit) {
    progressPercent = 100;
  }

  const getDomain = (urlStr) => {
    try {
      const parsed = new URL(urlStr);
      return parsed.hostname.replace('www.', '');
    } catch {
      return 'View Store';
    }
  };

  const getSafeHttpUrl = (urlStr) => {
    try {
      const parsed = new URL(urlStr);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : null;
    } catch {
      return null;
    }
  };

  const safeProductUrl = getSafeHttpUrl(product.url);
  const symbol = product.currency_symbol || 'Rs';

  const handleCreateAndAssign = async () => {
    const trimmed = newGroupName.trim();
    if (!trimmed || savingGroup || !onCreateGroup) return;
    setSavingGroup(true);
    try {
      const created = await onCreateGroup(trimmed);
      if (created && onAssignGroup) {
        await onAssignGroup(product.id, created.id, 'add');
      }
      setNewGroupName('');
      setCreatingGroup(false);
      setExpandedSection(null);
      setGroupPickerVisible(false);
    } finally {
      setSavingGroup(false);
    }
  };

  return (
    <Pressable style={[styles.card, isTargetHit && styles.cardTargetHit]} onPress={() => setDetailVisible(true)}>
      {/* Top Bar: Group badge (only if in a group) + 3-dots menu */}
      <View style={styles.topBar}>
        <View style={styles.topBadges}>
          {memberNames.length > 0 ? (
            <View style={styles.groupBadge}>
              <Folder size={11} color={theme.colors.purpleDeep} />
              <Text style={styles.groupBadgeText} numberOfLines={1}>
                {memberNames[0]}{memberNames.length > 1 ? ' ...' : ''}
              </Text>
            </View>
          ) : null}
          {isTargetHit && (
            <View style={styles.targetBadge}>
              <CheckCircle size={12} color="#FFFFFF" />
              <Text style={styles.targetBadgeText}>Target Hit!</Text>
            </View>
          )}
        </View>

        <Pressable
          style={styles.dotsBtn}
          onPress={() => {
            setExpandedSection(null);
            setCreatingGroup(false);
            setGroupPickerVisible(true);
          }}
          hitSlop={8}
        >
          <MoreVertical size={17} color={theme.colors.purpleDeep} />
        </Pressable>
      </View>

      {/* Image Banner */}
      <View style={styles.imageWrap}>
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={styles.image}
            onError={() => setImgError(true)}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <ShoppingBag size={32} color={theme.colors.mauve} />
          </View>
        )}
      </View>

      {/* Product Content */}
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {product.title || 'Untitled Product'}
        </Text>

        {safeProductUrl && (
          <Pressable style={styles.storeLink} onPress={() => Linking.openURL(safeProductUrl)}>
            <ExternalLink size={12} color={theme.colors.mauve} />
            <Text style={styles.storeLinkText}>{getDomain(safeProductUrl)}</Text>
          </Pressable>
        )}

        {/* Prices */}
        <View style={styles.priceRow}>
          {originalPrice && originalPrice !== currentPrice && (
            <Text style={styles.originalPrice}>{symbol}{Number(originalPrice).toFixed(2)}</Text>
          )}
          {currentPrice !== null ? (
            <Text style={[styles.currentPrice, isPriceDropped && styles.droppedPrice]}>
              {isPriceDropped ? `↓ ${symbol}${Number(currentPrice).toFixed(2)}` : `${symbol}${Number(currentPrice).toFixed(2)}`}
            </Text>
          ) : (
            <Text style={styles.pendingPrice}>Price pending…</Text>
          )}
        </View>

        {/* Target Progress Bar */}
        {targetPrice && (
          <View style={styles.progressSection}>
            <View style={styles.progressMeta}>
              <Text style={styles.targetLabel}>
                Target: <Text style={styles.targetVal}>{symbol}{Number(targetPrice).toFixed(2)}</Text>
              </Text>
              {progressPercent > 0 && (
                <Text
                  style={[
                    styles.progressPercent,
                    { color: isTargetHit ? theme.colors.successMint : theme.colors.roseDusty },
                  ]}
                >
                  {progressPercent}%
                </Text>
              )}
            </View>
            <View style={styles.progressBarBg}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${progressPercent}%`,
                    backgroundColor: isTargetHit ? theme.colors.successMint : theme.colors.roseDusty,
                  },
                ]}
              />
            </View>
          </View>
        )}

        {/* Actions */}
        <View style={styles.cardActions}>
          {confirming ? (
            <View style={styles.confirmRow}>
              <Text style={styles.confirmText}>Remove?</Text>
              <Pressable
                style={[styles.btnDanger, deleting && { opacity: 0.6 }]}
                onPress={handleConfirmDelete}
                disabled={deleting}
              >
                <Text style={styles.btnDangerText}>{deleting ? 'Removing…' : 'Yes'}</Text>
              </Pressable>
              <Pressable style={styles.btnCancel} onPress={() => setConfirming(false)} disabled={deleting}>
                <Text style={styles.btnCancelText}>No</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable style={styles.deleteBtn} onPress={() => setConfirming(true)}>
              <Trash2 size={16} color={theme.colors.textSecondary} />
            </Pressable>
          )}
        </View>
      </View>

      {/* 3-Dots Expandable Group Options Modal */}
      <Modal
        visible={groupPickerVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setGroupPickerVisible(false)}
      >
        <Pressable style={styles.pickerBackdrop} onPress={() => setGroupPickerVisible(false)}>
          <View style={styles.pickerCard} onStartShouldSetResponder={() => true}>
            {/* Expandable Option 1: Add to a group */}
            <Pressable
              style={styles.pickerOption}
              onPress={() => setExpandedSection((prev) => (prev === 'add' ? null : 'add'))}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <FolderPlus size={15} color={theme.colors.purpleDeep} />
                <Text style={[styles.pickerOptionText, { fontWeight: '700' }]}>Add to a group</Text>
              </View>
              {expandedSection === 'add' ? (
                <ChevronDown size={16} color={theme.colors.purpleDeep} />
              ) : (
                <ChevronRight size={16} color={theme.colors.purpleDeep} />
              )}
            </Pressable>

            {expandedSection === 'add' && (
              <View style={styles.submenuWrap}>
                {groups.map((g) => {
                  const active = memberIds.includes(g.id);
                  return (
                    <Pressable
                      key={g.id}
                      style={[styles.pickerOption, active && styles.pickerOptionActive]}
                      disabled={active}
                      onPress={() => {
                        setGroupPickerVisible(false);
                        setExpandedSection(null);
                        onAssignGroup && onAssignGroup(product.id, g.id, 'add');
                      }}
                    >
                      <Text style={[styles.pickerOptionText, active && styles.pickerOptionTextActive]}>
                        {g.name}
                      </Text>
                      {active && <Check size={15} color="#FFFFFF" />}
                    </Pressable>
                  );
                })}

                {creatingGroup ? (
                  <View style={styles.newGroupForm}>
                    <TextInput
                      style={styles.newGroupInput}
                      placeholder="New group name"
                      placeholderTextColor={theme.colors.textSecondary}
                      value={newGroupName}
                      onChangeText={setNewGroupName}
                      maxLength={80}
                      autoFocus
                    />
                    <Pressable style={styles.newGroupSaveBtn} onPress={handleCreateAndAssign} disabled={savingGroup}>
                      <Text style={styles.newGroupSaveText}>{savingGroup ? '…' : 'Add'}</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    style={[styles.pickerOption, styles.pickerOptionNew]}
                    onPress={() => setCreatingGroup(true)}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <FolderPlus size={15} color={theme.colors.purpleDeep} />
                      <Text style={[styles.pickerOptionText, { color: theme.colors.purpleDeep, fontWeight: '700' }]}>
                        Make a new group
                      </Text>
                    </View>
                  </Pressable>
                )}
              </View>
            )}

            {/* Expandable Option 2 (only if already in a group): Remove from group */}
            {memberIds.length > 0 && (
              <>
                <Pressable
                  style={[styles.pickerOption, styles.pickerOptionRemove]}
                  onPress={() => setExpandedSection((prev) => (prev === 'remove' ? null : 'remove'))}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <FolderMinus size={15} color={theme.colors.dangerMuted} />
                    <Text style={styles.pickerOptionRemoveText}>Remove from group</Text>
                  </View>
                  {expandedSection === 'remove' ? (
                    <ChevronDown size={16} color={theme.colors.dangerMuted} />
                  ) : (
                    <ChevronRight size={16} color={theme.colors.dangerMuted} />
                  )}
                </Pressable>

                {expandedSection === 'remove' && (
                  <View style={styles.submenuWrap}>
                    {memberGroups.map((g) => (
                      <Pressable
                        key={g.id}
                        style={[styles.pickerOption, styles.pickerOptionRemove]}
                        onPress={() => {
                          setGroupPickerVisible(false);
                          setExpandedSection(null);
                          onAssignGroup && onAssignGroup(product.id, g.id, 'remove');
                        }}
                      >
                        <Text style={styles.pickerOptionRemoveText}>{g.name}</Text>
                        <X size={15} color={theme.colors.dangerMuted} />
                      </Pressable>
                    ))}
                    {memberGroups.length > 1 && (
                      <Pressable
                        style={[styles.pickerOption, styles.pickerOptionRemove]}
                        onPress={() => {
                          setGroupPickerVisible(false);
                          setExpandedSection(null);
                          onAssignGroup && onAssignGroup(product.id, null, 'remove');
                        }}
                      >
                        <Text style={styles.pickerOptionRemoveText}>Remove from all</Text>
                        <X size={15} color={theme.colors.dangerMuted} />
                      </Pressable>
                    )}
                  </View>
                )}
              </>
            )}
          </View>
        </Pressable>
      </Modal>
      {/* Full Product Detail Modal */}
      <Modal
        visible={detailVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setDetailVisible(false)}
      >
        <Pressable style={styles.pickerBackdrop} onPress={() => setDetailVisible(false)}>
          <View style={styles.detailCard} onStartShouldSetResponder={() => true}>
            <View style={styles.detailImageWrap}>
              {imageUrl ? (
                <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <ShoppingBag size={42} color={theme.colors.mauve} />
                </View>
              )}
              <Pressable style={styles.detailCloseBtn} onPress={() => setDetailVisible(false)}>
                <X size={18} color="#FFFFFF" />
              </Pressable>
            </View>
            <View style={styles.detailBody}>
              {memberNames.length > 0 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                  {memberNames.map((gName) => (
                    <View key={gName} style={styles.groupBadge}>
                      <Folder size={11} color={theme.colors.purpleDeep} />
                      <Text style={styles.groupBadgeText}>{gName}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
              <Text style={styles.detailTitle}>{product.title || 'Untitled Product'}</Text>
              <View style={styles.detailPriceGrid}>
                <View style={styles.detailPriceBox}>
                  <Text style={styles.detailPriceLabel}>Starting</Text>
                  <Text style={styles.detailPriceVal}>
                    {originalPrice !== null ? `${symbol}${Number(originalPrice).toFixed(2)}` : '—'}
                  </Text>
                </View>
                <View style={styles.detailPriceBox}>
                  <Text style={styles.detailPriceLabel}>Current</Text>
                  <Text style={[styles.detailPriceVal, isPriceDropped && { color: theme.colors.successMint }]}>
                    {currentPrice !== null ? `${symbol}${Number(currentPrice).toFixed(2)}` : 'Pending'}
                  </Text>
                </View>
                <View style={styles.detailPriceBox}>
                  <Text style={styles.detailPriceLabel}>Target</Text>
                  <Text style={styles.detailPriceVal}>
                    {targetPrice ? `${symbol}${Number(targetPrice).toFixed(2)}` : 'None'}
                  </Text>
                </View>
              </View>
              {safeProductUrl && (
                <Pressable
                  style={styles.detailStoreBtn}
                  onPress={() => Linking.openURL(safeProductUrl)}
                >
                  <ExternalLink size={15} color="#FFFFFF" />
                  <Text style={styles.detailStoreBtnText}>Open Store Page</Text>
                </Pressable>
              )}
            </View>
          </View>
        </Pressable>
      </Modal>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.bgSurface,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    marginBottom: 16,
    overflow: 'hidden',
    position: 'relative',
    ...theme.shadows.card,
  },
  cardTargetHit: {
    borderColor: theme.colors.roseDusty,
  },
  targetBadge: {
    backgroundColor: theme.colors.successMint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: theme.colors.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.bgSurfaceAlt,
  },
  topBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    flexWrap: 'wrap',
  },
  groupBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.bgSurfaceAlt,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    maxWidth: 180,
  },
  groupBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.purpleDeep,
  },
  dotsBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.bgSurfaceAlt,
  },
  targetBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  imageWrap: {
    width: '100%',
    height: 160,
    backgroundColor: theme.colors.bgSurfaceAlt,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.bgSurfaceAlt,
  },
  content: {
    padding: 14,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: 4,
  },
  storeLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  storeLinkText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.mauve,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginVertical: 4,
  },
  originalPrice: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textDecorationLine: 'line-through',
  },
  currentPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.purpleDeep,
    fontVariant: ['tabular-nums'],
  },
  droppedPrice: {
    color: theme.colors.successMint,
  },
  pendingPrice: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  progressSection: {
    marginTop: 8,
  },
  progressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  targetLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  targetVal: {
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  progressPercent: {
    fontSize: 12,
    fontWeight: '700',
  },
  progressBarBg: {
    height: 5,
    backgroundColor: theme.colors.bgSurfaceAlt,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  cardActions: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.bgSurfaceAlt,
    alignItems: 'flex-end',
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(46, 27, 51, 0.5)',
    justifyContent: 'center',
    padding: 28,
  },
  pickerCard: {
    backgroundColor: theme.colors.bgSurface,
    borderRadius: theme.radius.card,
    padding: 16,
    gap: 8,
    ...theme.shadows.modal,
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.purpleDeep,
    marginBottom: 4,
  },
  pickerOption: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: theme.colors.bgSurfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerOptionActive: {
    backgroundColor: theme.colors.purpleDeep,
  },
  pickerOptionRemove: {
    backgroundColor: '#FDF2F4',
  },
  pickerOptionRemoveText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.dangerMuted,
  },
  pickerOptionNew: {
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    backgroundColor: theme.colors.bgSurface,
    marginTop: 4,
  },
  pickerOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  pickerOptionTextActive: {
    color: '#FFFFFF',
  },
  submenuWrap: {
    marginLeft: 10,
    paddingLeft: 10,
    borderLeftWidth: 2,
    borderLeftColor: theme.colors.borderSubtle,
    gap: 6,
  },
  newGroupForm: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  newGroupInput: {
    flex: 1,
    backgroundColor: theme.colors.bgSurfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: theme.colors.textPrimary,
  },
  newGroupSaveBtn: {
    backgroundColor: theme.colors.purpleDeep,
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  newGroupSaveText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  deleteBtn: {
    padding: 6,
  },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  confirmText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.dangerMuted,
  },
  btnDanger: {
    backgroundColor: theme.colors.dangerMuted,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
  },
  btnDangerText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  btnCancel: {
    backgroundColor: theme.colors.bgSurfaceAlt,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
  },
  btnCancelText: {
    color: theme.colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  detailCard: {
    backgroundColor: theme.colors.bgSurface,
    borderRadius: theme.radius.card,
    overflow: 'hidden',
    ...theme.shadows.modal,
  },
  detailImageWrap: {
    width: '100%',
    height: 220,
    backgroundColor: theme.colors.bgSurfaceAlt,
    position: 'relative',
  },
  detailCloseBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(20, 12, 26, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailBody: {
    padding: 16,
  },
  detailTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    marginBottom: 12,
  },
  detailPriceGrid: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: theme.colors.bgSurfaceAlt,
    borderRadius: 12,
    padding: 10,
    marginBottom: 14,
  },
  detailPriceBox: {
    flex: 1,
  },
  detailPriceLabel: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  detailPriceVal: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.purpleDeep,
    marginTop: 2,
  },
  detailStoreBtn: {
    backgroundColor: theme.colors.purpleDeep,
    borderRadius: theme.radius.button,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  detailStoreBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
