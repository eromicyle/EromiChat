/**
 * PostDetailScreen.js  (UPGRADED)
 *
 * CHANGES:
 *  1. Comment input replaced with MentionInput — @mention autocomplete works
 *  2. Comment rows use Avatar component (real photo if available)
 *  3. Real-time new_comment socket event handled via useSocket
 *  4. Report button on post header
 *  5. post image shown if present
 *  6. Anonymous toggle is a proper icon button in the input bar
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, Image,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, Alert,
} from 'react-native';
import { Ionicons }          from '@expo/vector-icons';
import { postService, reportService } from '../../services/appServices';
import { useAuthStore }      from '../../store/authStore';
import { useSocket }         from '../../hooks/useSocket';
import { SOCKET_EVENTS }     from '../../shared/socketEvents';
import MentionInput          from '../../components/common/MentionInput';
import Avatar                from '../../components/common/Avatar';
import { formatDistanceToNow } from 'date-fns';
import { showMessage }       from 'react-native-flash-message';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function PostDetailScreen({ route, navigation }) {
  const { postId }   = route.params;
  const { user }     = useAuthStore();

  const [comments, setComments]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [content, setContent]     = useState('');
  const [isAnon, setIsAnon]       = useState(false);
  const [sending, setSending]     = useState(false);
  const [imgError, setImgError]   = useState(false);
  // Post data passed from parent, or fetch it
  const post = route.params?.post ?? null;

  const fetchComments = useCallback(async () => {
    try {
      const res = await postService.getComments(postId);
      setComments(res.data.data);
    } catch (e) {
      console.log('[PostDetail] comments error:', e.message);
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => { fetchComments(); }, [fetchComments]);

  // Real-time new comment
  useSocket(SOCKET_EVENTS.NEW_COMMENT, useCallback((data) => {
    if (data.postId === postId) {
      setComments((prev) => [...prev, data.comment]);
    }
  }, [postId]));

  const submitComment = async () => {
    if (!content.trim() || sending) return;
    setSending(true);
    const optimistic = {
      id:          `opt-${Date.now()}`,
      content:     content.trim(),
      is_anonymous: isAnon,
      username:    isAnon ? null : user.username,
      avatar_url:  isAnon ? null : user.avatar_url,
      created_at:  new Date().toISOString(),
    };
    setComments((prev) => [...prev, optimistic]);
    setContent('');

    try {
      const res = await postService.addComment(postId, {
        content:      optimistic.content,
        is_anonymous: isAnon,
      });
      // Replace optimistic with real comment
      setComments((prev) =>
        prev.map((c) => c.id === optimistic.id ? { ...res.data.data, username: optimistic.username } : c)
      );
    } catch (e) {
      setComments((prev) => prev.filter((c) => c.id !== optimistic.id));
      setContent(optimistic.content);
      showMessage({ message: 'Failed to send comment.', type: 'danger' });
    } finally {
      setSending(false);
    }
  };

  const handleReport = (postId) => {
    Alert.alert('Report Post', 'Why are you reporting this?', [
      { text: 'Spam',          onPress: () => reportService.create({ target_id: postId, target_type: 'post', reason: 'Spam' }) },
      { text: 'Inappropriate', onPress: () => reportService.create({ target_id: postId, target_type: 'post', reason: 'Inappropriate content' }) },
      { text: 'Harassment',    onPress: () => reportService.create({ target_id: postId, target_type: 'post', reason: 'Harassment' }) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const renderComment = ({ item }) => (
    <View style={styles.comment}>
      <View style={styles.commentHeader}>
        <Avatar
          username={item.username}
          uri={item.avatar_url}
          isAnon={item.is_anonymous}
          size="sm"
        />
        <View style={styles.commentMeta}>
          <Text style={styles.commentUser}>
            {item.is_anonymous ? 'Anonymous' : `@${item.username || 'Unknown'}`}
          </Text>
          <Text style={styles.commentTime}>
            {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
          </Text>
        </View>
      </View>
      <Text style={styles.commentText}>{item.content}</Text>
    </View>
  );

  const ListHeader = () => (
    <>
      {/* ── Post header ───────────────────────────────────────────────── */}
      {post && (
        <View style={styles.postCard}>
          <View style={styles.postHeader}>
            <Avatar
              username={post.username}
              uri={post.avatar_url}
              isAnon={post.is_anonymous}
              size="sm"
            />
            <View style={styles.postMeta}>
              <Text style={styles.postAuthor}>
                {post.is_anonymous ? 'Anonymous' : `@${post.username || 'Unknown'}`}
              </Text>
              <Text style={styles.postTime}>
                {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
              </Text>
            </View>
            <TouchableOpacity onPress={() => handleReport(post.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="flag-outline" size={18} color={COLORS.textTertiary} />
            </TouchableOpacity>
          </View>

          <Text style={styles.postContent}>{post.content}</Text>

          {post.image_url && !imgError && (
            <Image
              source={{ uri: post.image_url }}
              style={styles.postImage}
              resizeMode="cover"
              onError={() => setImgError(true)}
            />
          )}
        </View>
      )}

      {/* ── Comment count ─────────────────────────────────────────────── */}
      <View style={styles.commentCountRow}>
        <Ionicons name="chatbubble-outline" size={16} color={COLORS.textSecondary} />
        <Text style={styles.commentCountText}>{comments.length} comments</Text>
      </View>
    </>
  );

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
        data={comments}
        keyExtractor={(item) => item.id}
        renderItem={renderComment}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<ListHeader />}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No comments yet. Start the conversation!</Text>
        }
        keyboardShouldPersistTaps="handled"
      />

      {/* ── Comment input ────────────────────────────────────────────────── */}
      <View style={styles.inputBar}>
        {/* Anonymous toggle */}
        <TouchableOpacity
          style={[styles.anonToggle, isAnon && styles.anonActive]}
          onPress={() => setIsAnon(!isAnon)}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Ionicons
            name={isAnon ? 'glasses' : 'glasses-outline'}
            size={20}
            color={isAnon ? COLORS.white : COLORS.textSecondary}
          />
        </TouchableOpacity>

        {/* ✅ MentionInput — @mention autocomplete in comments */}
        <MentionInput
          value={content}
          onChangeText={setContent}
          placeholder={isAnon ? 'Comment anonymously…' : 'Add a comment… @mention someone'}
          style={styles.input}
          multiline
          maxLength={1000}
        />

        <TouchableOpacity
          style={[styles.sendBtn, (!content.trim() || sending) && styles.sendBtnDisabled]}
          onPress={submitComment}
          disabled={!content.trim() || sending}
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
  container:        { flex: 1, backgroundColor: COLORS.background },
  center:           { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list:             { padding: SPACING.md, paddingBottom: SPACING.md },

  postCard:         { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.md },
  postHeader:       { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  postMeta:         { flex: 1 },
  postAuthor:       { fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.semibold, color: COLORS.text },
  postTime:         { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary },
  postContent:      { fontSize: FONTS.sizes.md, color: COLORS.text, lineHeight: 22, marginBottom: SPACING.sm },
  postImage:        { width: '100%', height: 220, borderRadius: RADIUS.sm, marginBottom: SPACING.sm, resizeMode: 'cover' },

  commentCountRow:  { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, marginBottom: SPACING.md },
  commentCountText: { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary, fontWeight: FONTS.weights.medium },

  comment:          { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.sm },
  commentHeader:    { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  commentMeta:      { flex: 1 },
  commentUser:      { fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.semibold, color: COLORS.text },
  commentTime:      { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary },
  commentText:      { fontSize: FONTS.sizes.md, color: COLORS.text, lineHeight: 22 },
  emptyText:        { textAlign: 'center', color: COLORS.textTertiary, marginTop: SPACING.xl },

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
    width:           36, height: 36, borderRadius: 18,
    backgroundColor: COLORS.surfaceElevated ?? COLORS.card,
    alignItems:      'center', justifyContent: 'center',
  },
  anonActive:      { backgroundColor: '#7C3AED' },
  input:           { flex: 1, maxHeight: 100, minHeight: 36 },
  sendBtn: {
    width:           36, height: 36, borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems:      'center', justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: COLORS.border },
});
