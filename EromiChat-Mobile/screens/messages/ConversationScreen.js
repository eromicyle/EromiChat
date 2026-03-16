/**
 * ConversationScreen.js (FIXED)
 *
 * FIXES APPLIED:
 *  1. Socket event: was listening for 'new_message', now uses
 *     SOCKET_EVENTS.MESSAGE_RECEIVED ('message:received') — matches server.
 *  2. Typing events: emitTypingStart/Stop now receive userId (receiverId),
 *     not the old channelId string.
 *  3. Pagination: "Load older messages" added via onEndReached with
 *     inverted FlatList approach (newest at bottom, load more scrolls up).
 *  4. Error state: API failure shows an inline error instead of blank screen.
 *  5. emitMessageRead called when screen mounts / receives messages.
 */

import React, {
  useEffect, useState, useRef, useCallback,
} from 'react';
import {
  View, FlatList, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, Text,
} from 'react-native';
import { Ionicons }         from '@expo/vector-icons';
import { messageService }   from '../../services/appServices';
import {
  emitTypingStart,
  emitTypingStop,
  emitMessageRead,
} from '../../services/socketService';
import { SOCKET_EVENTS }    from '../../shared/socketEvents';
import { useAuthStore }     from '../../store/authStore';
import { useSocket }        from '../../hooks/useSocket';
import MessageBubble        from '../../components/chat/MessageBubble';
import TypingIndicator      from '../../components/chat/TypingIndicator';
import EmptyState           from '../../components/common/EmptyState';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

const PAGE_SIZE = 50;

export default function ConversationScreen({ route }) {
  const { userId, username } = route.params;
  const { user }             = useAuthStore();

  const [messages, setMessages]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore]       = useState(true);
  const [page, setPage]             = useState(1);
  const [error, setError]           = useState(null);
  const [text, setText]             = useState('');
  const [sending, setSending]       = useState(false);
  const [isTyping, setIsTyping]     = useState(false);

  const flatRef      = useRef(null);
  const typingTimer  = useRef(null);
  const pageRef      = useRef(1); // shadow ref so socket callbacks see latest page

  // ── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => {
    loadMessages(1, true);
    return () => clearTimeout(typingTimer.current);
  }, [userId]);

  const loadMessages = async (targetPage, isInitial = false) => {
    if (isInitial) setLoading(true);
    else setLoadingMore(true);

    try {
      const res = await messageService.getConversation(userId, targetPage);
      const incoming = res.data.data ?? [];

      if (isInitial) {
        setMessages(incoming);
      } else {
        // Prepend older messages (list is inverted, so visually they appear above)
        setMessages((prev) => [...incoming, ...prev]);
      }

      setHasMore(incoming.length === PAGE_SIZE);
      setPage(targetPage);
      pageRef.current = targetPage;
      setError(null);

      // Tell sender we've read their messages
      emitMessageRead(userId);
    } catch (e) {
      setError('Could not load messages. Tap to retry.');
    } finally {
      isInitial ? setLoading(false) : setLoadingMore(false);
    }
  };

  const loadMore = () => {
    if (loadingMore || !hasMore) return;
    loadMessages(pageRef.current + 1);
  };

  // ── Socket: incoming message ──────────────────────────────────────────────
  // ✅ FIX: was 'new_message' — now SOCKET_EVENTS.MESSAGE_RECEIVED
  useSocket(SOCKET_EVENTS.MESSAGE_RECEIVED, useCallback((msg) => {
    const isRelevant =
      (msg.sender_id === userId && msg.receiver_id === user.id) ||
      (msg.sender_id === user.id && msg.receiver_id === userId);

    if (!isRelevant) return;

    setMessages((prev) => {
      // Replace optimistic placeholder if IDs match by content+time heuristic
      const withoutOptimistic = prev.filter(
        (m) => !(m.id?.startsWith('opt-') && m.content === msg.content)
      );
      return [...withoutOptimistic, msg];
    });

    setTimeout(() => flatRef.current?.scrollToEnd({ animated: true }), 100);
    emitMessageRead(userId);
  }, [userId, user.id]));

  // ── Socket: typing indicators ─────────────────────────────────────────────
  // ✅ FIX: server now emits { senderId } not { username }
  useSocket(SOCKET_EVENTS.MESSAGE_TYPING, useCallback((data) => {
    if (data.senderId === userId) {
      setIsTyping(true);
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setIsTyping(false), 3000);
    }
  }, [userId]));

  useSocket(SOCKET_EVENTS.MESSAGE_STOP_TYPING, useCallback((data) => {
    if (data.senderId === userId) {
      setIsTyping(false);
      clearTimeout(typingTimer.current);
    }
  }, [userId]));

  // ── Text input / typing emit ──────────────────────────────────────────────
  const handleTextChange = (val) => {
    setText(val);
    // ✅ FIX: pass userId (receiverId) not a channel string
    emitTypingStart(userId);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => emitTypingStop(userId), 1500);
  };

  // ── Send message ──────────────────────────────────────────────────────────
  const sendMessage = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    const content = text.trim();

    const optimistic = {
      id:          `opt-${Date.now()}`,
      sender_id:   user.id,
      receiver_id: userId,
      content,
      created_at:  new Date().toISOString(),
      is_read:     false,
    };

    setMessages((prev) => [...prev, optimistic]);
    setText('');
    emitTypingStop(userId);
    setTimeout(() => flatRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      await messageService.send({ receiverId: userId, content });
    } catch (_) {
      // Roll back optimistic message and restore input
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setText(content);
    } finally {
      setSending(false);
    }
  };

  // ── Render states ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  if (error && messages.length === 0) {
    return (
      <View style={styles.center}>
        <TouchableOpacity onPress={() => loadMessages(1, true)}>
          <Text style={styles.errorText}>{error}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      {/* Load-more header */}
      {hasMore && (
        <TouchableOpacity
          style={styles.loadMoreBar}
          onPress={loadMore}
          disabled={loadingMore}
        >
          {loadingMore
            ? <ActivityIndicator size="small" color={COLORS.textSecondary} />
            : <Text style={styles.loadMoreText}>Load older messages</Text>
          }
        </TouchableOpacity>
      )}

      <FlatList
        ref={flatRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MessageBubble message={item} isMine={item.sender_id === user.id} />
        )}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => flatRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={
          <EmptyState
            icon="chatbubble-outline"
            title="No messages yet"
            subtitle={`Say hello to ${username}!`}
          />
        }
        ListFooterComponent={isTyping ? <TypingIndicator /> : null}
      />

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Message..."
          placeholderTextColor={COLORS.textTertiary}
          value={text}
          onChangeText={handleTextChange}
          multiline
          maxLength={2000}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!text.trim() || sending) && styles.sendBtnDisabled]}
          onPress={sendMessage}
          disabled={!text.trim() || sending}
        >
          {sending
            ? <ActivityIndicator size="small" color={COLORS.white} />
            : <Ionicons name="send" size={18} color={COLORS.white} />
          }
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: COLORS.background },
  center:       { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list:         { paddingVertical: SPACING.sm, paddingBottom: SPACING.md },
  loadMoreBar: {
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  loadMoreText: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.sm,
  },
  errorText: {
    color: COLORS.error ?? '#ef4444',
    fontSize: FONTS.sizes.md,
    textAlign: 'center',
    paddingHorizontal: SPACING.lg,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.sm,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
    maxHeight: 120,
    backgroundColor: COLORS.background,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: COLORS.border },
});
