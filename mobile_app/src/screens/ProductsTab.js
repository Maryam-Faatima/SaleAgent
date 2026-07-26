import React from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Pressable } from 'react-native';
import { theme } from '../constants/theme';
import { Package, SlidersHorizontal, Plus } from 'lucide-react-native';
import { ProductCard } from '../components/ProductCard';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { EmptyState } from '../components/EmptyState';
import { SortFilterBottomSheet } from '../components/SortFilterBottomSheet';

export function ProductsTab({ products, loading, onRefresh, onDeleteProduct, onOpenAddProduct }) {
  const [sortModalVisible, setSortModalVisible] = React.useState(false);
  const [activeSort, setActiveSort] = React.useState('date');

  const sortedProducts = React.useMemo(() => {
    const list = [...products];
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
  }, [products, activeSort]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Tracked Products</Text>
          <Text style={styles.subtitle}>{products.length} items currently monitored</Text>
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
            title="No tracked items yet"
            description="Add products from your favorite stores to monitor prices and target drops."
            actionLabel="+ Track Your First Product"
            onAction={onOpenAddProduct}
          />
        </View>
      ) : (
        <FlatList
          data={sortedProducts}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <ProductCard product={item} onDelete={onDeleteProduct} />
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
});
