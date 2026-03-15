import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { messageService } from '../../services/appServices';
import { getSocket } from '../../services/socketService';
import { formatDistanceToNow } from 'date-fns';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function InboxScreen({ navigation }) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading]             = useState(true);
  const [refreshing, setRefreshing]       = useState(false);

  const fetchInbox = async () => {
    try {
      const res = await messageService.getInbox();
      setConversations(res.data.data);
    } catch (e) {
      console.log('Inbox error:', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchInbox();

    // Real-time: update inbox when new message arrives
    const socket = getSocket();
    const handleNewMessage = () => fetchInbox();
    socket?.on('new_message', handleNewMessage);
    return () => socket?.off('new_message', handleNewMessage);
  }, []);

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.item}
      onPress={() => navigation.navigate('Conversation', {
        userId: item.partner_id,
        username: item.partner_username,
      })}
      activeOpacity={0.7}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{item.partner_username[0].toUpperCase()}</Text>
      </View>
      <View style={styles.itemBody}>
        <View style={styles.itemTop}>
          <Text style={styles.username}>{item.partner_username}</Text>
          <Text style={styles.time}>
            {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
          </Text>
        </View>
        <Text style={styles.lastMsg} numberOfLines={1}>
          {item.last_message}
        </Text>
      </View>
      {!item.is_read && <View style={styles.unreadDot} />}
    </TouchableOpacity>
  );

  if (loading) {
    return <View style={styles.center}><ActivityIndicator color={COLORS.primary} size="large" /></View>;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.partner_id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchInbox(); }} tintColor={COLORS.primary} />
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="mail-outline" size={48} color={COLORS.textTertiary} />
            <Text style={styles.emptyText}>No messages yet</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:       { flex: 1, backgroundColor: COLORS.background },
  center:     { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list:       { padding: SPACING.md },
  item: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: COLORS.surface,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    gap:             SPACING.md,
  },
  avatar: {
    width:           44,
    height:          44,
    borderRadius:    22,
    backgroundColor: COLORS.primaryLight,
    alignItems:      'center',
    justifyContent:  'center',
  },
  avatarText:  { color: COLORS.primary, fontWeight: FONTS.weights.bold, fontSize: FONTS.sizes.md },
  itemBody:    { flex: 1 },
  itemTop:     { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 },
  username:    { fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold, color: COLORS.text },
  time:        { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary },
  lastMsg:     { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary },
  unreadDot:   { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary },
  separator:   { height: SPACING.xs },
  empty:       { alignItems: 'center', paddingTop: 80, gap: SPACING.md },
  emptyText:   { color: COLORS.textTertiary, fontSize: FONTS.sizes.md },
});
