/**
 * InboxScreen.js  (UPGRADED)
 *
 * CHANGES:
 *  1. Per-conversation unread badge — uses unread_count from the fixed
 *     getInbox API response (added in Batch 002 message_controller fix).
 *     Shows a blue count pill instead of just a dot when count > 0.
 *
 *  2. Socket event updated from 'new_message' to SOCKET_EVENTS.MESSAGE_RECEIVED.
 *
 *  3. Avatar now shows real photo via upgraded Avatar component.
 *
 *  4. clearUnreadFor(partner_id) called from messageStore when opening a chat.
 *
 *  5. time display uses last_message_at (new field from fixed inbox query).
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView }        from 'react-native-safe-area-context';
import { Ionicons }            from '@expo/vector-icons';
import { messageService }      from '../../services/appServices';
import { useSocket }           from '../../hooks/useSocket';
import { useMessageStore }     from '../../store/messageStore';
import Avatar                  from '../../components/common/Avatar';
import { SOCKET_EVENTS }       from '../../shared/socketEvents';
import { formatDistanceToNow } from 'date-fns';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function InboxScreen({ navigation }) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading]             = useState(true);
  const [refreshing, setRefreshing]       = useState(false);
  const { clearUnreadFor }                = useMessageStore();

  const fetchInbox = useCallback(async () => {
    try {
      const res = await messageService.getInbox();
      setConversations(res.data.data);
    } catch (e) {
      console.log('[Inbox] fetch error:', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchInbox(); }, [fetchInbox]);

  // ✅ FIX: was listening to 'new_message' (old hardcoded string)
  useSocket(SOCKET_EVENTS.MESSAGE_RECEIVED, useCallback(() => {
    fetchInbox();
  }, [fetchInbox]));

  const openConversation = (item) => {
    // Clear unread badge for this conversation in local store
    clearUnreadFor(item.partner_id);
    navigation.navigate('Conversation', {
      userId:   item.partner_id,
      username: item.partner_username,
    });
  };

  const renderItem = ({ item }) => {
    const hasUnread = item.unread_count > 0;
    const timeStr   = item.last_message_at
      ? formatDistanceToNow(new Date(item.last_message_at), { addSuffix: true })
      : '';

    return (
      <TouchableOpacity
        style={[styles.item, hasUnread && styles.itemUnread]}
        onPress={() => openConversation(item)}
        activeOpacity={0.7}
      >
        {/* Avatar with real photo support */}
        <Avatar
          username={item.partner_username}
          uri={item.partner_avatar_url}
          size="md"
        />

        <View style={styles.itemBody}>
          <View style={styles.itemTop}>
            <Text style={[styles.username, hasUnread && styles.usernameUnread]}>
              {item.partner_username}
            </Text>
            <Text style={styles.time}>{timeStr}</Text>
          </View>
          <Text
            style={[styles.lastMsg, hasUnread && styles.lastMsgUnread]}
            numberOfLines={1}
          >
            {item.last_message}
          </Text>
        </View>

        {/* ✅ Per-conversation unread count badge */}
        {hasUnread ? (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadBadgeText}>
              {item.unread_count > 99 ? '99+' : item.unread_count}
            </Text>
          </View>
        ) : null}
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.partner_id}
        renderItem={renderItem}
        contentContainerStyle={conversations.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); fetchInbox(); }}
            tintColor={COLORS.primary}
          />
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="mail-outline" size={48} color={COLORS.textTertiary} />
            <Text style={styles.emptyTitle}>No messages yet</Text>
            <Text style={styles.emptyHint}>
              Start a conversation by tapping a username in any post or channel.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:           { flex: 1, backgroundColor: COLORS.background },
  center:         { flex: 1, alignItems: 'center', justifyContent: 'center' },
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
  itemUnread: {
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  itemBody:   { flex: 1 },
  itemTop:    { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 },
  username:   { fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold, color: COLORS.text },
  usernameUnread: { color: COLORS.primary },
  time:       { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary },
  lastMsg:    { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary },
  lastMsgUnread: { color: COLORS.text, fontWeight: FONTS.weights.medium },

  // ✅ Unread count badge (replaces the old plain dot)
  unreadBadge: {
    backgroundColor:  COLORS.primary,
    borderRadius:     999,
    minWidth:         20,
    height:           20,
    alignItems:       'center',
    justifyContent:   'center',
    paddingHorizontal: 5,
  },
  unreadBadgeText: {
    color:      COLORS.white,
    fontSize:   FONTS.sizes.xs,
    fontWeight: FONTS.weights.bold,
  },

  separator:    { height: SPACING.xs },
  empty:        { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, paddingHorizontal: SPACING.xl },
  emptyTitle:   { color: COLORS.textSecondary, fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold },
  emptyHint:    { color: COLORS.textTertiary, fontSize: FONTS.sizes.sm, textAlign: 'center', lineHeight: 20 },
});
