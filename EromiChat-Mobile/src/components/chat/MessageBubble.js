import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { formatDistanceToNow } from 'date-fns';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

/**
 * Usage:
 *   <MessageBubble message={msg} isMine={msg.sender_id === user.id} />
 */
export default function MessageBubble({ message, isMine }) {
  return (
    <View style={[styles.wrapper, isMine ? styles.wrapperMine : styles.wrapperTheirs]}>
      <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleTheirs]}>
        <Text style={[styles.text, isMine && styles.textMine]}>{message.content}</Text>
        <Text style={[styles.time, isMine && styles.timeMine]}>
          {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper:       { marginBottom: SPACING.xs, paddingHorizontal: SPACING.md },
  wrapperMine:   { alignItems: 'flex-end' },
  wrapperTheirs: { alignItems: 'flex-start' },
  bubble: {
    maxWidth:        '75%',
    borderRadius:    RADIUS.lg,
    padding:         SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  bubbleMine: {
    backgroundColor:       COLORS.primary,
    borderBottomRightRadius: 4,
  },
  bubbleTheirs: {
    backgroundColor:      COLORS.surface,
    borderBottomLeftRadius: 4,
  },
  text:     { fontSize: FONTS.sizes.md, color: COLORS.text, lineHeight: 20 },
  textMine: { color: COLORS.white },
  time:     { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary, marginTop: 3, textAlign: 'right' },
  timeMine: { color: 'rgba(255,255,255,0.65)' },
});
