import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { pollService } from '../../services/appServices';
import { timeAgo } from '../../utils/formatters';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';
import { showMessage } from 'react-native-flash-message';

export default function PollCard({ poll: initialPoll }) {
  const [poll, setPoll]     = useState(initialPoll);
  const [voting, setVoting] = useState(false);

  const handleVote = async (optionId) => {
    if (poll.user_has_voted || voting) return;
    setVoting(true);
    try {
      const res = await pollService.vote(poll.poll_id, optionId);
      const { options, total_votes } = res.data.data;
      setPoll((p) => ({ ...p, options, total_votes, user_has_voted: true }));
    } catch (e) {
      showMessage({ message: e.response?.data?.message || 'Vote failed.', type: 'danger' });
    } finally {
      setVoting(false);
    }
  };

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.pollBadge}>
          <Ionicons name="bar-chart-outline" size={14} color={COLORS.primary} />
          <Text style={styles.pollBadgeText}>Poll</Text>
        </View>
        <Text style={styles.time}>{timeAgo(poll.created_at)}</Text>
      </View>

      <Text style={styles.question}>{poll.question}</Text>
      <Text style={styles.creator}>by {poll.created_by}</Text>

      {/* Options */}
      <View style={styles.options}>
        {(poll.options || []).map((option) => {
          const pct = poll.user_has_voted ? (option.percentage || 0) : 0;
          return (
            <TouchableOpacity
              key={option.id}
              style={styles.option}
              onPress={() => handleVote(option.id)}
              disabled={poll.user_has_voted || voting}
              activeOpacity={0.75}
            >
              {/* Progress bar background */}
              {poll.user_has_voted && (
                <View style={[styles.progressBar, { width: `${pct}%` }]} />
              )}

              <Text style={styles.optionText}>{option.text}</Text>

              {poll.user_has_voted && (
                <Text style={styles.pctText}>{pct}%</Text>
              )}

              {!poll.user_has_voted && !voting && (
                <View style={styles.voteCircle} />
              )}

              {voting && (
                <ActivityIndicator size="small" color={COLORS.primary} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Footer */}
      <Text style={styles.totalVotes}>
        {poll.total_votes || 0} {poll.total_votes === 1 ? 'vote' : 'votes'}
        {poll.user_has_voted ? ' · You voted' : ' · Tap to vote'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    marginBottom:    SPACING.sm,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  header: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    marginBottom:   SPACING.xs,
  },
  pollBadge: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical:   2,
    borderRadius:    RADIUS.full,
  },
  pollBadgeText: { fontSize: FONTS.sizes.xs, color: COLORS.primary, fontWeight: FONTS.weights.semibold },
  time:          { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary },
  question:      { fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold, color: COLORS.text, marginBottom: 2 },
  creator:       { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary, marginBottom: SPACING.md },
  options:       { gap: SPACING.xs },
  option: {
    flexDirection:   'row',
    alignItems:      'center',
    borderWidth:     1,
    borderColor:     COLORS.border,
    borderRadius:    RADIUS.sm,
    padding:         SPACING.sm,
    paddingHorizontal: SPACING.md,
    overflow:        'hidden',
    position:        'relative',
    minHeight:       40,
  },
  progressBar: {
    position:        'absolute',
    left:            0, top: 0, bottom: 0,
    backgroundColor: COLORS.primaryLight,
    borderRadius:    RADIUS.sm,
  },
  optionText:  { flex: 1, fontSize: FONTS.sizes.sm, color: COLORS.text, fontWeight: FONTS.weights.medium, zIndex: 1 },
  pctText:     { fontSize: FONTS.sizes.sm, color: COLORS.primary, fontWeight: FONTS.weights.semibold, zIndex: 1 },
  voteCircle: {
    width:        16, height: 16,
    borderRadius: 8,
    borderWidth:  1.5,
    borderColor:  COLORS.border,
    zIndex:       1,
  },
  totalVotes: {
    fontSize:  FONTS.sizes.xs,
    color:     COLORS.textTertiary,
    marginTop: SPACING.sm,
    textAlign: 'right',
  },
});
