import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View, FlatList, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { messageService } from '../../services/appServices';
import { emitTypingStart, emitTypingStop } from '../../services/socketService';
import { useAuthStore } from '../../store/authStore';
import { useSocket } from '../../hooks/useSocket';
import MessageBubble from '../../components/chat/MessageBubble';
import TypingIndicator from '../../components/chat/TypingIndicator';
import EmptyState from '../../components/common/EmptyState';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function ConversationScreen({ route }) {
  const { userId, username }  = route.params;
  const { user }              = useAuthStore();
  const [messages, setMessages]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [text, setText]           = useState('');
  const [sending, setSending]     = useState(false);
  const [isTyping, setIsTyping]   = useState(false);
  const flatRef                   = useRef(null);
  const typingTimer               = useRef(null);

  useEffect(() => {
    messageService.getConversation(userId)
      .then((res) => setMessages(res.data.data))
      .catch((e) => console.log('Conversation error:', e.message))
      .finally(() => setLoading(false));
  }, [userId]);

  useSocket('new_message', useCallback((msg) => {
    if (msg.sender_id === userId || msg.receiver_id === userId) {
      setMessages((prev) => [...prev, msg]);
      setTimeout(() => flatRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [userId]));

  useSocket('user_typing', useCallback((data) => {
    if (data.username === username) {
      setIsTyping(true);
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setIsTyping(false), 3000);
    }
  }, [username]));

  useSocket('user_stopped_typing', useCallback((data) => {
    if (data.username === username) {
      setIsTyping(false);
      clearTimeout(typingTimer.current);
    }
  }, [username]));

  useEffect(() => () => clearTimeout(typingTimer.current), []);

  const handleTextChange = (val) => {
    setText(val);
    emitTypingStart(`dm:${userId}`);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => emitTypingStop(`dm:${userId}`), 1500);
  };

  const sendMessage = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    const content = text.trim();
    const optimistic = {
      id: `opt-${Date.now()}`,
      sender_id: user.id,
      receiver_id: userId,
      content,
      created_at: new Date().toISOString(),
      is_read: false,
    };
    setMessages((prev) => [...prev, optimistic]);
    setText('');
    emitTypingStop(`dm:${userId}`);
    setTimeout(() => flatRef.current?.scrollToEnd({ animated: true }), 100);
    try {
      await messageService.send({ receiverId: userId, content });
    } catch (_) {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setText(content);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator color={COLORS.primary} size="large" /></View>;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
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
          <EmptyState icon="chatbubble-outline" title="No messages yet" subtitle={`Say hello to ${username}!`} />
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
  container:       { flex: 1, backgroundColor: COLORS.background },
  center:          { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list:            { paddingVertical: SPACING.sm, paddingBottom: SPACING.md },
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end',
    padding: SPACING.sm, backgroundColor: COLORS.surface,
    borderTopWidth: 1, borderTopColor: COLORS.border, gap: SPACING.sm,
  },
  input: {
    flex: 1, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: RADIUS.lg, paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm, fontSize: FONTS.sizes.md,
    color: COLORS.text, maxHeight: 120, backgroundColor: COLORS.background,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: COLORS.border },
});
