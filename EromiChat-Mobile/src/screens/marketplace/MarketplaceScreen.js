import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, TextInput,
  StyleSheet, ActivityIndicator, RefreshControl, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { marketplaceService } from '../../services/appServices';
import { useDebounce } from '../../hooks/useDebounce';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function MarketplaceScreen({ navigation }) {
  const [items, setItems]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]       = useState('');

  const debouncedSearch = useDebounce(search, 400);

  // Auto-search when debounced value changes
  useEffect(() => { fetchItems(debouncedSearch); }, [debouncedSearch]);

  const fetchItems = async (q = '') => {
    try {
      const params = q ? { search: q } : {};
      const res = await marketplaceService.getAll(params);
      setItems(res.data.data.items);
    } catch (e) {
      console.log('Marketplace error:', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchItems(); }, []);

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('ItemDetail', { itemId: item.id })}
      activeOpacity={0.8}
    >
      <View style={styles.imageWrap}>
        {item.image_url ? (
          <Image source={{ uri: item.image_url }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="image-outline" size={32} color={COLORS.textTertiary} />
          </View>
        )}
        {item.is_sold && (
          <View style={styles.soldBadge}>
            <Text style={styles.soldText}>SOLD</Text>
          </View>
        )}
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.itemTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.itemPrice}>PKR {parseFloat(item.price).toLocaleString()}</Text>
        <Text style={styles.itemSeller}>by {item.seller_username}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Search bar */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={COLORS.textTertiary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search items..."
          placeholderTextColor={COLORS.textTertiary}
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={() => fetchItems(search)}
          returnKeyType="search"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => { setSearch(''); fetchItems(); }}>
            <Ionicons name="close-circle" size={18} color={COLORS.textTertiary} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={COLORS.primary} size="large" /></View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchItems(search); }} tintColor={COLORS.primary} />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="storefront-outline" size={48} color={COLORS.textTertiary} />
              <Text style={styles.emptyText}>No items found</Text>
            </View>
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('CreateItem')}
      >
        <Ionicons name="add" size={28} color={COLORS.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container:  { flex: 1, backgroundColor: COLORS.background },
  center:     { flex: 1, alignItems: 'center', justifyContent: 'center' },
  searchBar: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: COLORS.surface,
    margin:          SPACING.md,
    borderRadius:    RADIUS.lg,
    paddingHorizontal: SPACING.md,
    borderWidth:     1,
    borderColor:     COLORS.border,
    gap:             SPACING.sm,
  },
  searchInput: { flex: 1, paddingVertical: SPACING.sm, fontSize: FONTS.sizes.md, color: COLORS.text },
  list:        { padding: SPACING.sm, paddingBottom: 80 },
  row:         { gap: SPACING.sm, marginBottom: SPACING.sm },
  card: {
    flex:            1,
    backgroundColor: COLORS.surface,
    borderRadius:    RADIUS.md,
    overflow:        'hidden',
  },
  imageWrap:        { position: 'relative' },
  image:            { width: '100%', height: 140 },
  imagePlaceholder: { width: '100%', height: 140, backgroundColor: COLORS.surfaceSecond, alignItems: 'center', justifyContent: 'center' },
  soldBadge: {
    position:        'absolute',
    top:             SPACING.xs,
    right:           SPACING.xs,
    backgroundColor: COLORS.error,
    borderRadius:    RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical:   2,
  },
  soldText:    { color: COLORS.white, fontSize: FONTS.sizes.xs, fontWeight: FONTS.weights.bold },
  cardBody:    { padding: SPACING.sm },
  itemTitle:   { fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.semibold, color: COLORS.text, marginBottom: 4 },
  itemPrice:   { fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.bold, color: COLORS.primary },
  itemSeller:  { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary, marginTop: 2 },
  empty:       { alignItems: 'center', paddingTop: 80, gap: SPACING.md },
  emptyText:   { color: COLORS.textTertiary, fontSize: FONTS.sizes.md },
  fab: {
    position:        'absolute',
    bottom:          SPACING.lg,
    right:           SPACING.lg,
    backgroundColor: COLORS.primary,
    width:           56, height: 56,
    borderRadius:    28,
    alignItems:      'center',
    justifyContent:  'center',
    elevation:       6,
  },
});
