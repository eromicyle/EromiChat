import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function PostCard({ post, onPress, onVote }) {
  const [upvotes, setUpvotes]     = useState(post.upvotes   || 0);
  const [downvotes, setDownvotes] = useState(post.downvotes || 0);
  const [voted, setVoted]         = useState(null);

  const handleVote = async (type) => {
    try {
      // Optimistic update
      if (voted === type) {
        setVoted(null);
        type === 'up' ? setUpvotes((v) => v - 1) : setDownvotes((v) => v - 1);
      } else {
        if (voted === 'up')   setUpvotes((v)   => v - 1);
        if (voted === 'down') setDownvotes((v) => v - 1);
        type === 'up' ? setUpvotes((v) => v + 1) : setDownvotes((v) => v + 1);
        setVoted(type);
      }
      await onVote(type);
    } catch (_) {}
  };

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {post.username ? post.username[0].toUpperCase() : '?'}
          </Text>
        </View>
        <View style={styles.meta}>
          <Text style={styles.username}>
            {post.is_anonymous ? 'Anonymous' : post.username || 'Unknown'}
          </Text>
          <Text style={styles.time}>
            {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
          </Text>
        </View>
        {post.is_anonymous && (
          <View style={styles.anonBadge}>
            <Text style={styles.anonBadgeText}>Anon</Text>
          </View>
        )}
      </View>

      {/* Content */}
      <Text style={styles.content} numberOfLines={4}>{post.content}</Text>

      {/* Footer */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.voteBtn} onPress={() => handleVote('up')}>
          <Ionicons
            name={voted === 'up' ? 'arrow-up-circle' : 'arrow-up-circle-outline'}
            size={20}
            color={voted === 'up' ? COLORS.upvote : COLORS.textTertiary}
          />
          <Text style={[styles.voteCount, voted === 'up' && { color: COLORS.upvote }]}>
            {upvotes}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.voteBtn} onPress={() => handleVote('down')}>
          <Ionicons
            name={voted === 'down' ? 'arrow-down-circle' : 'arrow-down-circle-outline'}
            size={20}
            color={voted === 'down' ? COLORS.downvote : COLORS.textTertiary}
          />
          <Text style={[styles.voteCount, voted === 'down' && { color: COLORS.downvote }]}>
            {downvotes}
          </Text>
        </TouchableOpacity>

        <View style={styles.commentCount}>
          <Ionicons name="chatbubble-outline" size={16} color={COLORS.textTertiary} />
          <Text style={styles.voteCount}>{post.comment_count || 0}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    marginBottom:    SPACING.sm,
  },
  header:       { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm, gap: SPACING.sm },
  avatar: {
    width:           36,
    height:          36,
    borderRadius:    18,
    backgroundColor: COLORS.primaryLight,
    alignItems:      'center',
    justifyContent:  'center',
  },
  avatarText:   { color: COLORS.primary, fontWeight: FONTS.weights.bold },
  meta:         { flex: 1 },
  username:     { fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.semibold, color: COLORS.text },
  time:         { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary },
  anonBadge: {
    backgroundColor: '#7C3AED20',
    paddingHorizontal: SPACING.sm,
    paddingVertical:   2,
    borderRadius:    RADIUS.full,
  },
  anonBadgeText: { color: '#7C3AED', fontSize: FONTS.sizes.xs, fontWeight: FONTS.weights.medium },
  content:      { fontSize: FONTS.sizes.md, color: COLORS.text, lineHeight: 22, marginBottom: SPACING.sm },
  footer:       { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingTop: SPACING.xs, borderTopWidth: 1, borderTopColor: COLORS.border },
  voteBtn:      { flexDirection: 'row', alignItems: 'center', gap: 4 },
  voteCount:    { fontSize: FONTS.sizes.sm, color: COLORS.textTertiary, fontWeight: FONTS.weights.medium },
  commentCount: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto' },
});
