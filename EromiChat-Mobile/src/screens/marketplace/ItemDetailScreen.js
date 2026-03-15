import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Image, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { marketplaceService } from '../../services/appServices';
import { useAuthStore } from '../../store/authStore';
import { showMessage } from 'react-native-flash-message';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';
import { formatDistanceToNow } from 'date-fns';

export default function ItemDetailScreen({ route, navigation }) {
  const { itemId }    = route.params;
  const { user }      = useAuthStore();
  const [item, setItem]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    marketplaceService.getOne(itemId)
      .then((res) => setItem(res.data.data))
      .catch((e) => console.log(e.message))
      .finally(() => setLoading(false));
  }, [itemId]);

  const handleMarkSold = () => {
    Alert.alert('Mark as Sold', 'Are you sure you want to mark this item as sold?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Mark Sold', style: 'destructive',
        onPress: async () => {
          try {
            await marketplaceService.markSold(itemId);
            setItem((i) => ({ ...i, is_sold: true }));
            showMessage({ message: 'Item marked as sold.', type: 'success' });
          } catch (e) {
            showMessage({ message: e.response?.data?.message || 'Failed.', type: 'danger' });
          }
        },
      },
    ]);
  };

  const handleDelete = () => {
    Alert.alert('Delete Listing', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await marketplaceService.delete(itemId);
            showMessage({ message: 'Listing deleted.', type: 'success' });
            navigation.goBack();
          } catch (e) {
            showMessage({ message: 'Failed to delete.', type: 'danger' });
          }
        },
      },
    ]);
  };

  if (loading) return <View style={styles.center}><ActivityIndicator color={COLORS.primary} size="large" /></View>;
  if (!item)   return <View style={styles.center}><Text>Item not found.</Text></View>;

  const isOwner = item.seller_id === user?.id;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {item.image_url ? (
        <Image source={{ uri: item.image_url }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={styles.imagePlaceholder}>
          <Ionicons name="image-outline" size={48} color={COLORS.textTertiary} />
        </View>
      )}

      {item.is_sold && (
        <View style={styles.soldBanner}>
          <Text style={styles.soldBannerText}>This item has been sold</Text>
        </View>
      )}

      <View style={styles.details}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.price}>PKR {parseFloat(item.price).toLocaleString()}</Text>

        <View style={styles.sellerRow}>
          <Ionicons name="person-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.seller}>{item.seller_username}</Text>
          <Text style={styles.dot}>·</Text>
          <Text style={styles.time}>{formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}</Text>
        </View>

        {item.description ? (
          <>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.description}>{item.description}</Text>
          </>
        ) : null}

        {isOwner && !item.is_sold && (
          <View style={styles.ownerActions}>
            <TouchableOpacity style={styles.soldBtn} onPress={handleMarkSold}>
              <Text style={styles.soldBtnText}>Mark as Sold</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
              <Ionicons name="trash-outline" size={20} color={COLORS.error} />
            </TouchableOpacity>
          </View>
        )}

        {!isOwner && !item.is_sold && (
          <TouchableOpacity
            style={styles.contactBtn}
            onPress={() => navigation.navigate('MessagesTab', {
              screen: 'Conversation',
              params: { userId: item.seller_id, username: item.seller_username },
            })}
          >
            <Ionicons name="chatbubble-outline" size={18} color={COLORS.white} />
            <Text style={styles.contactBtnText}>Message Seller</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: COLORS.background },
  center:           { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content:          { paddingBottom: SPACING.xl },
  image:            { width: '100%', height: 260 },
  imagePlaceholder: { width: '100%', height: 200, backgroundColor: COLORS.surfaceSecond, alignItems: 'center', justifyContent: 'center' },
  soldBanner:       { backgroundColor: COLORS.error, padding: SPACING.sm, alignItems: 'center' },
  soldBannerText:   { color: COLORS.white, fontWeight: FONTS.weights.semibold },
  details:          { padding: SPACING.md },
  title:            { fontSize: FONTS.sizes.xl, fontWeight: FONTS.weights.bold, color: COLORS.text, marginBottom: SPACING.xs },
  price:            { fontSize: FONTS.sizes.xxl, fontWeight: FONTS.weights.bold, color: COLORS.primary, marginBottom: SPACING.md },
  sellerRow:        { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, marginBottom: SPACING.md },
  seller:           { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary },
  dot:              { color: COLORS.textTertiary },
  time:             { fontSize: FONTS.sizes.sm, color: COLORS.textTertiary },
  sectionTitle:     { fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold, color: COLORS.text, marginBottom: SPACING.xs },
  description:      { fontSize: FONTS.sizes.md, color: COLORS.textSecondary, lineHeight: 22 },
  ownerActions:     { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.lg },
  soldBtn:          { flex: 1, backgroundColor: COLORS.success, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: 'center' },
  soldBtnText:      { color: COLORS.white, fontWeight: FONTS.weights.semibold },
  deleteBtn:        { borderWidth: 1, borderColor: COLORS.error, borderRadius: RADIUS.md, padding: SPACING.md },
  contactBtn:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, backgroundColor: COLORS.primary, borderRadius: RADIUS.md, padding: SPACING.md, marginTop: SPACING.lg },
  contactBtnText:   { color: COLORS.white, fontWeight: FONTS.weights.semibold, fontSize: FONTS.sizes.md },
});
