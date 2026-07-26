import React from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable } from 'react-native';
import { theme } from '../constants/theme';
import { Package, Tag, Bell, TrendingDown, Plus, Sparkles, ArrowRight } from 'lucide-react-native';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { EmptyState } from '../components/EmptyState';

export function DashboardTab({ products, codes, notifications, loading, onRefresh, onNavigateTab, onOpenAddProduct }) {
  const stats = [
    { label: 'Tracked Items', value: products.length, icon: Package },
    { label: 'Promo Codes', value: codes.length, icon: Tag },
    { label: 'Alerts Sent', value: notifications.length, icon: Bell },
    {
      label: 'Price Drops',
      value: products.filter((p) => p.initial_price && p.current_price < p.initial_price).length,
      icon: TrendingDown,
    },
  ];

  const recentProducts = products.slice(0, 3);
  const recentNotifications = notifications.slice(0, 4);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={onRefresh}
          tintColor={theme.colors.roseDusty}
          colors={[theme.colors.roseDusty]}
        />
      }
    >
      {/* Header Banner */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeKicker}>Overview</Text>
          <Text style={styles.brandTitle}>Dashboard</Text>
        </View>
        <Pressable style={styles.addBtn} onPress={onOpenAddProduct}>
          <Plus size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Track</Text>
        </Pressable>
      </View>

      {/* Horizontal Stats Row */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsScroll} contentContainerStyle={styles.statsContainer}>
        {stats.map((item, idx) => {
          const Icon = item.icon;
          return (
            <View key={idx} style={styles.statCard}>
              <View style={styles.statIconWrap}>
                <Icon size={20} color={theme.colors.purpleDeep} />
              </View>
              <Text style={styles.statValue}>{loading ? '-' : item.value}</Text>
              <Text style={styles.statLabel}>{item.label}</Text>
            </View>
          );
        })}
      </ScrollView>

      {/* Tracked Products Preview Section */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Products</Text>
        <Pressable onPress={() => onNavigateTab('products')} style={styles.seeAllBtn}>
          <Text style={styles.seeAllText}>See All</Text>
          <ArrowRight size={14} color={theme.colors.purpleDeep} />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.gap}>
          <SkeletonLoader height={70} />
          <SkeletonLoader height={70} />
        </View>
      ) : recentProducts.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products tracked yet"
          description="Start monitoring prices by adding your first product URL."
          actionLabel="+ Track Product"
          onAction={onOpenAddProduct}
        />
      ) : (
        <View style={styles.gap}>
          {recentProducts.map((p) => (
            <View key={p.id} style={styles.productRow}>
              <View style={styles.productInfo}>
                <Text style={styles.productTitle} numberOfLines={1}>
                  {p.title || p.url}
                </Text>
                <Text style={styles.productMeta}>
                  Target: {p.currency_symbol || 'Rs'}{p.target_price ? Number(p.target_price).toFixed(2) : 'None'}
                </Text>
              </View>
              <Text style={styles.productPrice}>
                {p.currency_symbol || 'Rs'}{p.current_price ? Number(p.current_price).toFixed(2) : '—'}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Recent Activity Section */}
      <View style={[styles.sectionHeader, { marginTop: 24 }]}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        <Pressable onPress={() => onNavigateTab('notifications')} style={styles.seeAllBtn}>
          <Text style={styles.seeAllText}>See All</Text>
          <ArrowRight size={14} color={theme.colors.purpleDeep} />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.gap}>
          <SkeletonLoader height={60} />
          <SkeletonLoader height={60} />
        </View>
      ) : recentNotifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No recent alerts"
          description="When prices drop to your target, notifications will appear here."
        />
      ) : (
        <View style={styles.gap}>
          {recentNotifications.map((n) => (
            <View key={n.id} style={styles.notifRow}>
              <View style={styles.notifIconWrap}>
                <Sparkles size={16} color={theme.colors.successMint} />
              </View>
              <View style={styles.notifBody}>
                <Text style={styles.notifTitle}>{n.title || 'Price Alert'}</Text>
                <Text style={styles.notifDetail} numberOfLines={2}>
                  {n.body || n.message || n.detail}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bgBase,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  welcomeKicker: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.roseDustyDark,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: theme.colors.purpleDeep,
  },
  addBtn: {
    backgroundColor: theme.colors.purpleDeep,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.button,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  statsScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  statsContainer: {
    gap: 12,
  },
  statCard: {
    width: 125,
    backgroundColor: theme.colors.bgSurface,
    borderRadius: theme.radius.card,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    ...theme.shadows.card,
  },
  statIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: theme.colors.bgSurfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.purpleDeep,
    fontVariant: ['tabular-nums'],
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.purpleDeep,
  },
  gap: {
    gap: 10,
  },
  productRow: {
    backgroundColor: theme.colors.bgSurface,
    borderRadius: theme.radius.card - 2,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productInfo: {
    flex: 1,
    paddingRight: 10,
  },
  productTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: 2,
  },
  productMeta: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.purpleDeep,
    fontVariant: ['tabular-nums'],
  },
  notifRow: {
    backgroundColor: theme.colors.bgSurface,
    borderRadius: theme.radius.card - 2,
    padding: 12,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  notifIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: theme.colors.bgSurfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBody: {
    flex: 1,
  },
  notifTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: 2,
  },
  notifDetail: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
});
