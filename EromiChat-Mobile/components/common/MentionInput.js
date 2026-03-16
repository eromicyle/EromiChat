/**
 * MentionInput.js  (NEW)
 *
 * A TextInput wrapper that detects @username patterns and shows
 * a live autocomplete dropdown of matching COMSATS students.
 *
 * Props:
 *   value          {string}   - controlled text value
 *   onChangeText   {fn}       - called with new text (replaces mention with @username)
 *   placeholder    {string}
 *   style          {object}   - extra styles for the TextInput
 *   multiline      {bool}
 *   maxLength      {number}
 *   autoFocus      {bool}
 *
 * How it works:
 *   1. As user types, detects the last @word pattern before cursor
 *   2. Debounces 300ms then queries GET /api/user/search?q=word
 *   3. Shows a compact dropdown of up to 5 matches
 *   4. Tapping a suggestion replaces the partial @word with @username
 */

import React, { useState, useRef, useCallback } from 'react';
import {
  View, TextInput, FlatList, TouchableOpacity,
  Text, StyleSheet,
} from 'react-native';
import { useDebounce }  from '../../hooks/useDebounce';
import Avatar           from './Avatar';
import api              from '../../services/api';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function MentionInput({
  value,
  onChangeText,
  placeholder,
  style,
  multiline = true,
  maxLength = 2000,
  autoFocus = false,
  inputRef: externalRef,
}) {
  const [suggestions, setSuggestions]   = useState([]);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionRange, setMentionRange] = useState(null); // { start, end } of the @word
  const internalRef                     = useRef(null);
  const inputRef                        = externalRef || internalRef;

  // ── Detect @mention while typing ──────────────────────────────────────
  const handleChangeText = useCallback((text) => {
    onChangeText(text);

    // Find the last @word pattern before cursor
    // Simple approach: find last @ in the string and get the word after it
    const atIdx = text.lastIndexOf('@');
    if (atIdx === -1) {
      setSuggestions([]);
      setMentionQuery('');
      setMentionRange(null);
      return;
    }

    const afterAt = text.slice(atIdx + 1);
    // Only trigger if the word after @ has no space (still being typed)
    const match = afterAt.match(/^([a-zA-Z0-9_]{1,30})$/);
    if (match) {
      setMentionQuery(match[1]);
      setMentionRange({ start: atIdx, end: atIdx + 1 + match[1].length });
    } else {
      setSuggestions([]);
      setMentionQuery('');
      setMentionRange(null);
    }
  }, [onChangeText]);

  // ── Debounced search ───────────────────────────────────────────────────
  const debouncedQuery = useDebounce(mentionQuery, 300);

  React.useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) {
      setSuggestions([]);
      return;
    }

    let cancelled = false;
    api.get(`/user/search?q=${encodeURIComponent(debouncedQuery)}&limit=5`)
      .then((res) => {
        if (!cancelled) setSuggestions(res.data.data || []);
      })
      .catch(() => {
        if (!cancelled) setSuggestions([]);
      });

    return () => { cancelled = true; };
  }, [debouncedQuery]);

  // ── Tap a suggestion → insert @username ──────────────────────────────
  const selectSuggestion = useCallback((username) => {
    if (!mentionRange) return;

    const before  = value.slice(0, mentionRange.start);
    const after   = value.slice(mentionRange.end);
    const newText = `${before}@${username} ${after}`;

    onChangeText(newText);
    setSuggestions([]);
    setMentionQuery('');
    setMentionRange(null);
  }, [value, mentionRange, onChangeText]);

  return (
    <View style={styles.wrapper}>
      {/* ── Suggestions dropdown ────────────────────────────────────────── */}
      {suggestions.length > 0 && (
        <View style={styles.dropdown}>
          <FlatList
            data={suggestions}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.suggestion}
                onPress={() => selectSuggestion(item.username)}
                activeOpacity={0.7}
              >
                <Avatar username={item.username} uri={item.avatar_url} size="sm" />
                <View style={styles.suggestionText}>
                  <Text style={styles.suggestionUsername}>@{item.username}</Text>
                  {item.department ? (
                    <Text style={styles.suggestionDept}>{item.department}</Text>
                  ) : null}
                </View>
              </TouchableOpacity>
            )}
            keyboardShouldPersistTaps="always"
            scrollEnabled={false}
          />
        </View>
      )}

      {/* ── Text input ──────────────────────────────────────────────────── */}
      <TextInput
        ref={inputRef}
        style={[styles.input, style]}
        value={value}
        onChangeText={handleChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textTertiary}
        multiline={multiline}
        maxLength={maxLength}
        autoFocus={autoFocus}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'relative' },

  dropdown: {
    backgroundColor: COLORS.surfaceElevated ?? COLORS.surface,
    borderRadius:    RADIUS.md,
    borderWidth:     1,
    borderColor:     COLORS.border,
    marginBottom:    SPACING.xs,
    overflow:        'hidden',
    // Shadow
    shadowColor:     '#000',
    shadowOffset:    { width: 0, height: 4 },
    shadowOpacity:   0.3,
    shadowRadius:    8,
    elevation:       8,
  },
  suggestion: {
    flexDirection:  'row',
    alignItems:     'center',
    padding:        SPACING.sm,
    gap:            SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  suggestionText:     { flex: 1 },
  suggestionUsername: { fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.semibold, color: COLORS.text },
  suggestionDept:     { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary, marginTop: 1 },

  input: {
    backgroundColor: COLORS.surface,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    fontSize:        FONTS.sizes.md,
    color:           COLORS.text,
    borderWidth:     1,
    borderColor:     COLORS.border,
    textAlignVertical: 'top',
  },
});
