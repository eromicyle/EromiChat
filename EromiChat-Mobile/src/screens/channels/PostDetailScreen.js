import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { postService } from '../../services/appServices';
import { useAuthStore } from '../../store/authStore';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';
import { formatDistanceToNow } from 'date-fns';

export default function PostDetailScreen({ route }) {
  const { postId } = route.params;
  const { user }   = useAuthStore();

  const [comments, setComments]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [content, setContent]     = useState('');
  const [isAnon, setIsAnon]       = useState(false);
  const [sending, setSending]     = useState(false);

  const fetchComments = async () => {
    try {
      const res = await postService.getComments(postId);
      setComments(res.data.data);
    } catch (e) {
      console.log('Comments error:', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchComments(); }, [postId]);

  const submitComment = async () => {
    if (!content.trim()) return;
    setSending(true);
    try {
      const res = await postService.addComment(postId, {
        content: content.trim(),
        is_anonymous: isAnon,
      });
      setComments((prev) => [...prev, { ...res.data.data, username: isAnon ? null : user.username }]);
      setContent('');
    } catch (e) {
      console.log('Comment error:', e.message);
    } finally {
      setSending(false);
    }
  };

  const renderComment = ({ item }) => (
    <View style={styles.comment}>
      <View style={styles.commentHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.username ? item.username[0].toUpperCase() : '?'}
          </Text>
        </View>
        <View>
          <Text style={styles.commentUser}>
            {item.username || 'Anonymous'}
          </Text>
          <Text style={styles.commentTime}>
            {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
          </Text>
        </View>
      </View>
      <Text style={styles.commentText}>{item.content}</Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <FlatList
        data={comments}
        keyExtractor={(item) => item.id}
        renderItem={renderComment}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.commentCount}>
            <Ionicons name="chatbubble-outline" size={16} color={COLORS.textSecondary} />
            <Text style={styles.commentCountText}>{comments.length} comments</Text>
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>No comments yet. Start the conversation!</Text>
        }
      />

      {/* Comment input */}
      <View style={styles.inputBar}>
        <TouchableOpacity
          style={[styles.anonToggle, isAnon && styles.anonActive]}
          onPress={() => setIsAnon(!isAnon)}
        >
          <Ionicons
            name={isAnon ? 'glasses' : 'glasses-outline'}
            size={20}
            color={isAnon ? COLORS.white : COLORS.textSecondary}
          />
        </TouchableOpacity>
        <TextInput
          style={styles.input}
          placeholder={isAnon ? 'Comment anonymously...' : 'Add a comment...'}
          placeholderTextColor={COLORS.textTertiary}
          value={content}
          onChangeText={setContent}
          multiline
          maxLength={1000}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!content.trim() || sending) && styles.sendBtnDisabled]}
          onPress={submitComment}
          disabled={!content.trim() || sending}
        >
          <Ionicons name="send" size={20} color={COLORS.white} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: COLORS.background },
  center:           { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list:             { padding: SPACING.md, paddingBottom: SPACING.md },
  commentCount:     { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, marginBottom: SPACING.md },
  commentCountText: { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary, fontWeight: FONTS.weights.medium },
  comment: {
    backgroundColor: COLORS.surface,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    marginBottom:    SPACING.sm,
  },
  commentHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  avatar: {
    width:           32,
    height:          32,
    borderRadius:    16,
    backgroundColor: COLORS.primaryLight,
    alignItems:      'center',
    justifyContent:  'center',
  },
  avatarText:    { color: COLORS.primary, fontWeight: FONTS.weights.bold, fontSize: FONTS.sizes.sm },
  commentUser:   { fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.semibold, color: COLORS.text },
  commentTime:   { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary },
  commentText:   { fontSize: FONTS.sizes.md, color: COLORS.text, lineHeight: 22 },
  emptyText:     { textAlign: 'center', color: COLORS.textTertiary, marginTop: SPACING.xl },
  inputBar: {
    flexDirection:   'row',
    alignItems:      'flex-end',
    padding:         SPACING.sm,
    backgroundColor: COLORS.surface,
    borderTopWidth:  1,
    borderTopColor:  COLORS.border,
    gap:             SPACING.sm,
  },
  anonToggle: {
    width:           36,
    height:          36,
    borderRadius:    18,
    backgroundColor: COLORS.surfaceSecond,
    alignItems:      'center',
    justifyContent:  'center',
  },
  anonActive: { backgroundColor: COLORS.secondary },
  input: {
    flex:            1,
    borderWidth:     1,
    borderColor:     COLORS.border,
    borderRadius:    RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize:        FONTS.sizes.md,
    color:           COLORS.text,
    maxHeight:       100,
  },
  sendBtn: {
    width:           36,
    height:          36,
    borderRadius:    18,
    backgroundColor: COLORS.primary,
    alignItems:      'center',
    justifyContent:  'center',
  },
  sendBtnDisabled: { backgroundColor: COLORS.border },
});
