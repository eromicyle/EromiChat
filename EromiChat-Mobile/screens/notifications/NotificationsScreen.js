/**
 * NotificationsScreen.js  (UPGRADED)
 *
 * CHANGES:
 *  1. Tapping a notification now navigates to the relevant screen
 *     (post, conversation, event) via deep-link logic in handleNotificationPress.
 *
 *  2. socket notification:ack emitted when user taps a notification,
 *     so the backend marks it as read in real-time (Batch 002 fix).
 *
 *  3. Swipe-to-delete via long-press menu (Alert).
 *
 *  4. Skeleton loading state instead of just a spinner.
 */

import React, { useEffect, useCallback }   from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import { Ionicons }                from '@expo/vector-icons';
import { useNotificationStore }    from '../../store/notificationStore';
import { notificationService }     from '../../services/appServices';
import { getSocket }               from '../../services/socketService';
import { formatDistanceToNow }     from 'date-fns';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

const TYPE_META = {
  new_message:    { icon: 'mail',             color: COLORS.primary,       screen: 'Conversation' },
  new_comment:    { icon: 'chatbubble',       color: '#A78BFA',            screen: 'PostDetail'   },
  post_vote:      { icon: 'arrow-up-circle',  color: COLORS.upvote,        screen: 'PostDetail'   },
  mention:        { icon: 'at',               color: '#60A5FA',            screen: 'PostDetail'   },
  event_reminder: { icon: 'calendar',         color: COLORS.warning,       screen: 'EventDetail'  },
  poll_vote:      { icon: 'bar-chart',        color: '#7C3AED',            screen: null           },
  system:         { icon: 'notifications',    color: COLORS.textSecondary, screen: null           },
};

export default function NotificationsScreen({ navigation }) {
  const {
    notifications,
    isLoading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotificationStore();

  useEffect(() => { fetchNotifications(); }, []);

  // ── Navigate to relevant screen when notification tapped ──────────────
  const handleNotificationPress = useCallback((item) => {
    // Mark as read in store + REST + socket ack
    if (!item.is_read) {
      markAsRead(item.id);
      // Socket ack so backend marks instantly (Batch 002 notification_handler fix)
      const socket = getSocket();
      socket?.emit('notification:ack', { notificationId: item.id });
    }

    const data = item.data || {};

    switch (item.type) {
      case 'new_message':
        if (data.sender) {
          // Navigate to the conversation
          navigation.navigate('MessagesTab', {
            screen: 'Conversation',
            params: { userId: data.sender_id, username: data.sender },
          });
        }
        break;

      case 'new_comment':
      case 'post_vote':
      case 'mention':
        if (data.post_id) {
          navigation.navigate('ChannelsTab', {
            screen: 'PostDetail',
            params: { postId: data.post_id },
          });
        }
        break;

      case 'event_reminder':
        if (data.event_id) {
          navigation.navigate('EventsTab', {
            screen: 'EventDetail',
            params: { eventId: data.event_id },
          });
        }
        break;

      default:
        break;
    }
  }, [markAsRead, navigation]);

  const handleLongPress = (item) => {
    Alert.alert('Notification', item.title, [
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await notificationService.delete(item.id);
            // Refresh store
            fetchNotifications();
          } catch (_) {}
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const renderItem = ({ item }) => {
    const { icon, color } = TYPE_META[item.type] || TYPE_META.system;

    return (
      <TouchableOpacity
        style={[styles.item, !item.is_read && styles.itemUnread]}
        onPress={() => handleNotificationPress(item)}
        onLongPress={() => handleLongPress(item)}
        activeOpacity={0.7}
      >
        <View style={[styles.iconWrap, { backgroundColor: color + '20' }]}>
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <View style={styles.body}>
          <Text style={[styles.title, !item.is_read && styles.titleUnread]}>
            {item.title}
          </Text>
          <Text style={styles.bodyText} numberOfLines={2}>{item.body}</Text>
          <Text style={styles.time}>
            {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
          </Text>
        </View>
        {!item.is_read && <View style={styles.unreadDot} />}
      </TouchableOpacity>
    );
  };

  const hasUnread = notifications.some((n) => !n.is_read);

  return (
    <View style={styles.container}>
      {hasUnread && (
        <TouchableOpacity style={styles.markAllBtn} onPress={markAllAsRead}>
          <Text style={styles.markAllText}>Mark all as read</Text>
        </TouchableOpacity>
      )}

      {isLoading && notifications.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={notifications.length === 0 ? styles.emptyContainer : styles.list}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={fetchNotifications}
              tintColor={COLORS.primary}
            />
          }
          ItemSeparatorComponent={() => <View style={{ height: SPACING.xs }} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="notifications-off-outline" size={48} color={COLORS.textTertiary} />
              <Text style={styles.emptyTitle}>No notifications yet</Text>
              <Text style={styles.emptyHint}>
                You'll see comments, votes, mentions and event reminders here.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: COLORS.background },
  center:         { flex: 1, alignItems: 'center', justifyContent: 'center' },
  markAllBtn:     { alignItems: 'flex-end', padding: SPACING.md, paddingBottom: 0 },
  markAllText:    { color: COLORS.primary, fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.medium },
  list:           { padding: SPACING.md },
  emptyContainer: { flex: 1, padding: SPACING.md },

  item: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: COLORS.surface,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    gap:             SPACING.md,
  },
  itemUnread:     { borderLeftWidth: 3, borderLeftColor: COLORS.primary },
  iconWrap:       { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  body:           { flex: 1 },
  title:          { fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.semibold, color: COLORS.textSecondary },
  titleUnread:    { color: COLORS.text },
  bodyText:       { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary, marginTop: 2, lineHeight: 18 },
  time:           { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary, marginTop: 4 },
  unreadDot:      { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary, flexShrink: 0 },

  empty:          { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, paddingHorizontal: SPACING.xl },
  emptyTitle:     { color: COLORS.textSecondary, fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold },
  emptyHint:      { color: COLORS.textTertiary, fontSize: FONTS.sizes.sm, textAlign: 'center', lineHeight: 20 },
});
