import React from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { theme } from '../constants/theme';
import { Bell, TrendingDown } from 'lucide-react-native';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { EmptyState } from '../components/EmptyState';

export function NotificationsTab({ notifications, loading, onRefresh }) {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Notifications</Text>
        <Text style={styles.subtitle}>Alerts and price drop activity</Text>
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
            <View style={styles.itemCard}>
              <View style={styles.iconCircle}>
                <TrendingDown size={18} color={theme.colors.successMint} />
              </View>
              <View style={styles.itemBody}>
                <Text style={styles.itemTitle}>{item.title || 'Price Drop Alert'}</Text>
                <Text style={styles.itemDesc}>{item.body || item.message || item.detail}</Text>
                <Text style={styles.itemDate}>
                  {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Just now'}
                </Text>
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
