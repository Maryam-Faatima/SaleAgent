import React from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Pressable } from 'react-native';
import { theme } from '../constants/theme';
import { Bell, TrendingDown, Trash2 } from 'lucide-react-native';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { EmptyState } from '../components/EmptyState';

export function NotificationsTab({ notifications, loading, onRefresh, onDeleteNotification, onClearSeen }) {
  const hasSeen = notifications.some((n) => n.is_read);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Notifications</Text>
          <Text style={styles.subtitle}>Alerts and price drop activity</Text>
        </View>
        {hasSeen && onClearSeen && (
          <Pressable style={styles.clearBtn} onPress={onClearSeen}>
            <Text style={styles.clearBtnText}>Clear seen</Text>
          </Pressable>
        )}
      </View>

      {/* Main List */}
      {loading ? (
        <View style={styles.loadingList}>
          <SkeletonLoader height={80} />
          <SkeletonLoader height={80} />
          <SkeletonLoader height={80} />
        </View>
      ) : notifications.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            description="We will alert you here and via email whenever a product price drops to your target."
          />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <View style={[styles.itemCard, !item.is_read && styles.itemCardUnread]}>
              <View style={styles.iconCircle}>
                <TrendingDown size={18} color={theme.colors.successMint} />
              </View>
              <View style={styles.itemBody}>
                <View style={styles.titleRow}>
                  <Text style={styles.itemTitle} numberOfLines={1}>
                    {item.title || 'Price Drop Alert'}
                  </Text>
                  {!item.is_read && <View style={styles.unreadDot} />}
                </View>
                <Text style={styles.itemDesc}>{item.body || item.message || item.detail}</Text>
                <Text style={styles.itemDate}>
                  {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Just now'}
                </Text>
              </View>
              {onDeleteNotification && (
                <Pressable
                  style={styles.dismissBtn}
                  onPress={() => onDeleteNotification(item.id)}
                  hitSlop={8}
                >
                  <Trash2 size={15} color={theme.colors.textSecondary} />
                </Pressable>
              )}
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
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  clearBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.bgSurfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.purpleDeep,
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
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  loadingList: {
    padding: 20,
    gap: 12,
  },
  emptyWrap: {
    padding: 20,
  },
  itemCard: {
    backgroundColor: theme.colors.bgSurface,
    borderRadius: theme.radius.card - 2,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    ...theme.shadows.card,
  },
  itemCardUnread: {
    borderColor: theme.colors.roseDusty,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.roseDustyDark,
  },
  dismissBtn: {
    padding: 4,
    marginLeft: 2,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: theme.colors.bgSurfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemBody: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: 2,
  },
  itemDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 6,
  },
  itemDate: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
});
