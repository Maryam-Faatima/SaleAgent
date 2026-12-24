import React from 'react';
import { View, Text, StyleSheet, Image, Pressable, Linking, Modal } from 'react-native';
import { theme } from '../constants/theme';
import { ShoppingBag, CheckCircle, ExternalLink, Trash2, Folder } from 'lucide-react-native';

export function ProductCard({ product, onDelete, groups = [], onAssignGroup }) {
  const [imgError, setImgError] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [groupPickerVisible, setGroupPickerVisible] = React.useState(false);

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

  return (
    <View style={[styles.card, isTargetHit && styles.cardTargetHit]}>
      {/* Target Hit Badge */}
      {isTargetHit && (
        <View style={styles.targetBadge}>
          <CheckCircle size={12} color="#FFFFFF" />
          <Text style={styles.targetBadgeText}>Target Hit!</Text>
        </View>
      )}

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
          {onAssignGroup && (
            <Pressable style={styles.groupPillBtn} onPress={() => setGroupPickerVisible(true)}>
              <Folder size={12} color={theme.colors.purpleDeep} />
              <Text style={styles.groupPillText} numberOfLines={1}>
                {product.group_name || (groups.length > 0 ? 'Add to Group' : 'No Group')}
              </Text>
            </Pressable>
          )}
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

      {/* Group Picker Modal */}
      <Modal
        visible={groupPickerVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setGroupPickerVisible(false)}
      >
        <Pressable style={styles.pickerBackdrop} onPress={() => setGroupPickerVisible(false)}>
          <View style={styles.pickerCard} onStartShouldSetResponder={() => true}>
            <Text style={styles.pickerTitle}>Assign to Group</Text>
            <Pressable
              style={[styles.pickerOption, !product.group_id && styles.pickerOptionActive]}
              onPress={() => {
                setGroupPickerVisible(false);
                onAssignGroup && onAssignGroup(product.id, null);
              }}
            >
              <Text style={[styles.pickerOptionText, !product.group_id && styles.pickerOptionTextActive]}>
                No Group (All Items only)
              </Text>
            </Pressable>
            {groups.map((g) => {
              const active = product.group_id === g.id;
              return (
                <Pressable
                  key={g.id}
                  style={[styles.pickerOption, active && styles.pickerOptionActive]}
                  onPress={() => {
                    setGroupPickerVisible(false);
                    onAssignGroup && onAssignGroup(product.id, g.id);
                  }}
                >
                  <Text style={[styles.pickerOptionText, active && styles.pickerOptionTextActive]}>
                    {g.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </View>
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
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: theme.colors.successMint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    zIndex: 2,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  groupPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.bgSurfaceAlt,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.pill,
    maxWidth: 160,
  },
  groupPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.purpleDeep,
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
  },
  pickerOptionActive: {
    backgroundColor: theme.colors.purpleDeep,
  },
  pickerOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  pickerOptionTextActive: {
    color: '#FFFFFF',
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
});
