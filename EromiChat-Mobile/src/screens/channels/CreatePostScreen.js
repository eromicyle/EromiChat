import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Switch, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { showMessage } from 'react-native-flash-message';
import { postService } from '../../services/appServices';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function CreatePostScreen({ navigation, route }) {
  const { channelId, channelName } = route.params;
  const [content, setContent]   = useState('');
  const [isAnon, setIsAnon]     = useState(false);
  const [loading, setLoading]   = useState(false);

  const handleSubmit = async () => {
    if (!content.trim()) return;
    setLoading(true);
    try {
      await postService.create({ channelId, content: content.trim(), is_anonymous: isAnon });
      showMessage({ message: 'Post created!', type: 'success' });
      navigation.goBack();
    } catch (e) {
      showMessage({ message: e.response?.data?.message || 'Failed to create post.', type: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <Text style={styles.channelTag}>#{channelName}</Text>

        <TextInput
          style={styles.input}
          placeholder="What's on your mind?"
          placeholderTextColor={COLORS.textTertiary}
          value={content}
          onChangeText={setContent}
          multiline
          maxLength={2000}
          autoFocus
        />

        <Text style={styles.charCount}>{content.length}/2000</Text>

        {/* Anonymous toggle */}
        <View style={styles.anonRow}>
          <View>
            <Text style={styles.anonLabel}>Post anonymously</Text>
            <Text style={styles.anonHint}>Your username won't be shown</Text>
          </View>
          <Switch
            value={isAnon}
            onValueChange={setIsAnon}
            trackColor={{ false: COLORS.border, true: COLORS.secondary }}
            thumbColor={COLORS.white}
          />
        </View>

        {isAnon && (
          <View style={styles.anonBanner}>
            <Text style={styles.anonBannerText}>
              This post will appear as "Anonymous"
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.btn, (!content.trim() || loading) && styles.btnDisabled]}
          onPress={handleSubmit}
          disabled={!content.trim() || loading}
        >
          <Text style={styles.btnText}>{loading ? 'Posting...' : 'Post'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  inner:     { padding: SPACING.md },
  channelTag: {
    fontSize:     FONTS.sizes.sm,
    fontWeight:   FONTS.weights.semibold,
    color:        COLORS.primary,
    marginBottom: SPACING.sm,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    fontSize:        FONTS.sizes.md,
    color:           COLORS.text,
    minHeight:       160,
    textAlignVertical: 'top',
    borderWidth:     1,
    borderColor:     COLORS.border,
  },
  charCount: {
    textAlign:   'right',
    fontSize:    FONTS.sizes.xs,
    color:       COLORS.textTertiary,
    marginTop:   SPACING.xs,
  },
  anonRow: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'space-between',
    backgroundColor: COLORS.surface,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    marginTop:       SPACING.md,
  },
  anonLabel: { fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.medium, color: COLORS.text },
  anonHint:  { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary, marginTop: 2 },
  anonBanner: {
    backgroundColor: '#7C3AED20',
    borderRadius:    RADIUS.sm,
    padding:         SPACING.sm,
    marginTop:       SPACING.sm,
  },
  anonBannerText: { color: '#7C3AED', fontSize: FONTS.sizes.sm, textAlign: 'center' },
  btn: {
    backgroundColor: COLORS.primary,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    alignItems:      'center',
    marginTop:       SPACING.lg,
  },
  btnDisabled: { opacity: 0.5 },
  btnText:     { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold },
});
