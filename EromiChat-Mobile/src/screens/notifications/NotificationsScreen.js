import React, { useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNotificationStore } from '../../store/notificationStore';
import { formatDistanceToNow } from 'date-fns';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

const TYPE_ICONS = {
  new_message:    { icon: 'mail',            color: COLORS.primary },
  new_comment:    { icon: 'chatbubble',      color: COLORS.accent },
  post_vote:      { icon: 'arrow-up-circle', color: COLORS.upvote },
  mention:        { icon: 'at',              color: COLORS.secondary },
  event_reminder: { icon: 'calendar',        color: COLORS.warning },
  poll_vote:      { icon: 'bar-chart',       color: '#7C3AED' },
  system:         { icon: 'notifications',   color: COLORS.textSecondary },
};

export default function NotificationsScreen() {
  const { notifications, isLoading, fetchNotifications, markAsRead, markAllAsRead } = useNotificationStore();

  useEffect(() => { fetchNotifications(); }, []);

  const renderItem = ({ item }) => {
    const { icon, color } = TYPE_ICONS[item.type] || TYPE_ICONS.system;
    return (
      <TouchableOpacity
        style={[styles.item, !item.is_read && styles.itemUnread]}
        onPress={() => !item.is_read && markAsRead(item.id)}
        activeOpacity={0.7}
      >
        <View style={[styles.iconWrap, { backgroundColor: color + '20' }]}>
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <View style={styles.body}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.bodyText}>{item.body}</Text>
          <Text style={styles.time}>
            {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
          </Text>
        </View>
        {!item.is_read && <View style={styles.unreadDot} />}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {notifications.some((n) => !n.is_read) && (
        <TouchableOpacity style={styles.markAllBtn} onPress={markAllAsRead}>
          <Text style={styles.markAllText}>Mark all as read</Text>
        </TouchableOpacity>
      )}

      {isLoading ? (
        <View style={styles.center}><ActivityIndicator color={COLORS.primary} size="large" /></View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={fetchNotifications} tintColor={COLORS.primary} />
          }
          ItemSeparatorComponent={() => <View style={{ height: SPACING.xs }} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="notifications-off-outline" size={48} color={COLORS.textTertiary} />
              <Text style={styles.emptyText}>No notifications yet</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: COLORS.background },
  center:       { flex: 1, alignItems: 'center', justifyContent: 'center' },
  markAllBtn:   { alignItems: 'flex-end', padding: SPACING.md, paddingBottom: 0 },
  markAllText:  { color: COLORS.primary, fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.medium },
  list:         { padding: SPACING.md },
  item: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: COLORS.surface,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    gap:             SPACING.md,
  },
  itemUnread: { borderLeftWidth: 3, borderLeftColor: COLORS.primary },
  iconWrap:   { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  body:       { flex: 1 },
  title:      { fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.semibold, color: COLORS.text },
  bodyText:   { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary, marginTop: 2 },
  time:       { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary, marginTop: 4 },
  unreadDot:  { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary },
  empty:      { alignItems: 'center', paddingTop: 80, gap: SPACING.md },
  emptyText:  { color: COLORS.textTertiary, fontSize: FONTS.sizes.md },
});
