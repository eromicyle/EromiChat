/**
 * MessageBubble.js  (UPGRADED)
 *
 * CHANGES:
 *  1. Image message support — renders image if message.image_url is present
 *  2. Read receipt — single tick (sent) / double tick (read) for own messages
 *  3. Smart time format using formatters.formatMessageTime instead of
 *     formatDistanceToNow (shows "Just now", "3:45 PM", "Yesterday", etc.)
 *  4. Optimistic messages (id starts with 'opt-') shown with pending indicator
 */

import React, { useState }   from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons }           from '@expo/vector-icons';
import { formatMessageTime }  from '../../utils/formatters';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function MessageBubble({ message, isMine }) {
  const [imgError, setImgError]   = useState(false);
  const isOptimistic              = String(message.id).startsWith('opt-');
  const time                      = formatMessageTime(message.created_at);

  return (
    <View style={[styles.wrapper, isMine ? styles.wrapperMine : styles.wrapperTheirs]}>
      <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleTheirs]}>

        {/* Image message */}
        {message.image_url && !imgError ? (
          <Image
            source={{ uri: message.image_url }}
            style={styles.msgImage}
            resizeMode="cover"
            onError={() => setImgError(true)}
          />
        ) : null}

        {/* Text content */}
        {message.content ? (
          <Text style={[styles.text, isMine && styles.textMine]}>
            {message.content}
          </Text>
        ) : null}

        {/* Timestamp + read receipt */}
        <View style={styles.meta}>
          <Text style={[styles.time, isMine && styles.timeMine]}>{time}</Text>
          {isMine && (
            <Ionicons
              name={
                isOptimistic      ? 'time-outline'           // pending
                : message.is_read ? 'checkmark-done-outline' // read (double tick)
                :                   'checkmark-outline'       // sent (single tick)
              }
              size={12}
              color={message.is_read ? COLORS.primary : 'rgba(255,255,255,0.55)'}
              style={styles.tick}
            />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper:       { marginBottom: SPACING.xs, paddingHorizontal: SPACING.md },
  wrapperMine:   { alignItems: 'flex-end' },
  wrapperTheirs: { alignItems: 'flex-start' },
  bubble: {
    maxWidth:          '75%',
    borderRadius:      RADIUS.lg,
    padding:           SPACING.sm,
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
  msgImage: {
    width:        220,
    height:       160,
    borderRadius: RADIUS.md,
    marginBottom: 4,
  },
  text:     { fontSize: FONTS.sizes.md, color: COLORS.text, lineHeight: 20 },
  textMine: { color: COLORS.white },
  meta:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 3, marginTop: 2 },
  time:     { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary },
  timeMine: { color: 'rgba(255,255,255,0.65)' },
  tick:     { marginLeft: 2 },
});
