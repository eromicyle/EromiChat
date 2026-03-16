/**
 * PostCard.js  (UPGRADED)
 *
 * CHANGES:
 *  1. Image support — shows post image if image_url is present
 *  2. Avatar component used (shows real photo if available)
 *  3. Report button added (long-press or … menu)
 *  4. onReport prop added for parent screens to handle
 *  5. Share count placeholder row removed — cleaner footer
 */

import React, { useState }   from 'react';
import {
  View, Text, TouchableOpacity, Image,
  StyleSheet, Alert,
} from 'react-native';
import { Ionicons }           from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import Avatar                 from '../common/Avatar';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function PostCard({ post, onPress, onVote, onReport }) {
  const [upvotes, setUpvotes]     = useState(post.upvotes   || 0);
  const [downvotes, setDownvotes] = useState(post.downvotes || 0);
  const [voted, setVoted]         = useState(null);
  const [imgError, setImgError]   = useState(false);

  const handleVote = async (type) => {
    try {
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
    } catch (_) {
      // Roll back optimistic on error
      setVoted(null);
    }
  };

  const handleReport = () => {
    if (!onReport) return;
    Alert.alert(
      'Report Post',
      'Why are you reporting this post?',
      [
        { text: 'Spam',               onPress: () => onReport(post.id, 'Spam') },
        { text: 'Inappropriate',      onPress: () => onReport(post.id, 'Inappropriate content') },
        { text: 'Harassment',         onPress: () => onReport(post.id, 'Harassment') },
        { text: 'Misinformation',     onPress: () => onReport(post.id, 'Misinformation') },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <Avatar
          username={post.username}
          uri={post.avatar_url}
          isAnon={post.is_anonymous}
          size="sm"
        />
        <View style={styles.meta}>
          <Text style={styles.username}>
            {post.is_anonymous ? 'Anonymous' : `@${post.username || 'Unknown'}`}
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
        {onReport && (
          <TouchableOpacity style={styles.reportBtn} onPress={handleReport} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="ellipsis-horizontal" size={18} color={COLORS.textTertiary} />
          </TouchableOpacity>
        )}
      </View>

      {/* ── Content ─────────────────────────────────────────────────────── */}
      <Text style={styles.content} numberOfLines={4}>{post.content}</Text>

      {/* ── Image (if present) ──────────────────────────────────────────── */}
      {post.image_url && !imgError && (
        <Image
          source={{ uri: post.image_url }}
          style={styles.postImage}
          resizeMode="cover"
          onError={() => setImgError(true)}
        />
      )}

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.voteBtn} onPress={() => handleVote('up')}>
          <Ionicons
            name={voted === 'up' ? 'arrow-up-circle' : 'arrow-up-circle-outline'}
            size={20}
            color={voted === 'up' ? COLORS.upvote : COLORS.textTertiary}
          />
          <Text style={[styles.voteCount, voted === 'up' && styles.upvoteText]}>
            {upvotes}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.voteBtn} onPress={() => handleVote('down')}>
          <Ionicons
            name={voted === 'down' ? 'arrow-down-circle' : 'arrow-down-circle-outline'}
            size={20}
            color={voted === 'down' ? COLORS.downvote : COLORS.textTertiary}
          />
          <Text style={[styles.voteCount, voted === 'down' && styles.downvoteText]}>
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
  header:     { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm, gap: SPACING.sm },
  meta:       { flex: 1 },
  username:   { fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.semibold, color: COLORS.text },
  time:       { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary },
  anonBadge: {
    backgroundColor:  '#7C3AED20',
    paddingHorizontal: SPACING.sm,
    paddingVertical:   2,
    borderRadius:      RADIUS.full,
  },
  anonBadgeText: { color: '#7C3AED', fontSize: FONTS.sizes.xs, fontWeight: FONTS.weights.medium },
  reportBtn:  { padding: 4 },
  content:    { fontSize: FONTS.sizes.md, color: COLORS.text, lineHeight: 22, marginBottom: SPACING.sm },
  postImage: {
    width:        '100%',
    height:       200,
    borderRadius: RADIUS.sm,
    marginBottom: SPACING.sm,
  },
  footer:       { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingTop: SPACING.xs, borderTopWidth: 1, borderTopColor: COLORS.border },
  voteBtn:      { flexDirection: 'row', alignItems: 'center', gap: 4 },
  voteCount:    { fontSize: FONTS.sizes.sm, color: COLORS.textTertiary, fontWeight: FONTS.weights.medium },
  upvoteText:   { color: COLORS.upvote },
  downvoteText: { color: COLORS.downvote },
  commentCount: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto' },
});
