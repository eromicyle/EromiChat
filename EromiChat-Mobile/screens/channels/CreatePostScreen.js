/**
 * CreatePostScreen.js  (UPGRADED)
 *
 * NEW:
 *  1. Image attachment — tap the image icon to pick + upload a photo.
 *     Uploaded URL is sent as image_url in the post payload.
 *     (Requires image_url column on posts table — add in patch_003 if needed.)
 *
 *  2. @mention autocomplete — TextInput replaced with MentionInput component.
 *     Typing @ha shows a dropdown of matching usernames.
 */

import React, { useState }   from 'react';
import {
  View, Text, TouchableOpacity, Image,
  StyleSheet, Switch, ScrollView,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { Ionicons }           from '@expo/vector-icons';
import { showMessage }        from 'react-native-flash-message';
import { postService }        from '../../services/appServices';
import { useImageUpload }     from '../../hooks/useImageUpload';
import MentionInput           from '../../components/common/MentionInput';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function CreatePostScreen({ navigation, route }) {
  const { channelId, channelName }         = route.params;
  const { pickAndUpload, uploading }       = useImageUpload();

  const [content, setContent]   = useState('');
  const [isAnon, setIsAnon]     = useState(false);
  const [imageUri, setImageUri] = useState(null);  // local preview URI
  const [imageUrl, setImageUrl] = useState(null);  // S3 URL after upload
  const [loading, setLoading]   = useState(false);

  // ── Pick + upload image ──────────────────────────────────────────────
  const handleImagePick = async () => {
    const url = await pickAndUpload('post');
    if (url) {
      setImageUrl(url);
      // For local preview, use the url directly (S3 is public)
      setImageUri(url);
    }
  };

  const removeImage = () => {
    setImageUri(null);
    setImageUrl(null);
  };

  // ── Submit ────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!content.trim()) return;
    setLoading(true);
    try {
      await postService.create({
        channelId,
        content:      content.trim(),
        is_anonymous: isAnon,
        image_url:    imageUrl || undefined,
      });
      showMessage({ message: 'Post created!', type: 'success' });
      navigation.goBack();
    } catch (e) {
      showMessage({
        message: e.response?.data?.message || 'Failed to create post.',
        type: 'danger',
      });
    } finally {
      setLoading(false);
    }
  };

  const isBusy = loading || uploading;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.inner}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.channelTag}>#{channelName}</Text>

        {/* ── @mention-aware text input ────────────────────────────────── */}
        <MentionInput
          value={content}
          onChangeText={setContent}
          placeholder="What's on your mind? Use @username to mention someone."
          style={styles.input}
          multiline
          maxLength={2000}
          autoFocus
        />
        <Text style={styles.charCount}>{content.length}/2000</Text>

        {/* ── Image preview ────────────────────────────────────────────── */}
        {imageUri && (
          <View style={styles.imagePreview}>
            <Image source={{ uri: imageUri }} style={styles.previewImg} />
            <TouchableOpacity style={styles.removeImg} onPress={removeImage}>
              <Ionicons name="close-circle" size={24} color={COLORS.error} />
            </TouchableOpacity>
          </View>
        )}

        {/* ── Toolbar ──────────────────────────────────────────────────── */}
        <View style={styles.toolbar}>
          <TouchableOpacity
            style={[styles.toolBtn, uploading && styles.toolBtnDisabled]}
            onPress={handleImagePick}
            disabled={uploading || !!imageUri}
          >
            {uploading
              ? <ActivityIndicator size="small" color={COLORS.primary} />
              : <Ionicons name="image-outline" size={22} color={imageUri ? COLORS.textTertiary : COLORS.primary} />
            }
            <Text style={[styles.toolLabel, imageUri && styles.toolLabelDim]}>
              {uploading ? 'Uploading…' : 'Add Photo'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Anonymous toggle ─────────────────────────────────────────── */}
        <View style={styles.anonRow}>
          <View>
            <Text style={styles.anonLabel}>Post anonymously</Text>
            <Text style={styles.anonHint}>Your username won't be shown</Text>
          </View>
          <Switch
            value={isAnon}
            onValueChange={setIsAnon}
            trackColor={{ false: COLORS.border, true: COLORS.accent ?? COLORS.primary }}
            thumbColor={COLORS.white}
          />
        </View>

        {isAnon && (
          <View style={styles.anonBanner}>
            <Ionicons name="eye-off-outline" size={14} color="#7C3AED" />
            <Text style={styles.anonBannerText}>
              This post will appear as "Anonymous"
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.btn, (!content.trim() || isBusy) && styles.btnDisabled]}
          onPress={handleSubmit}
          disabled={!content.trim() || isBusy}
        >
          {loading
            ? <ActivityIndicator color={COLORS.white} />
            : <Text style={styles.btnText}>Post</Text>
          }
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  inner:     { padding: SPACING.md, paddingBottom: SPACING.xl },

  channelTag: {
    fontSize:     FONTS.sizes.sm,
    fontWeight:   FONTS.weights.semibold,
    color:        COLORS.primary,
    marginBottom: SPACING.sm,
  },
  input: {
    minHeight: 160,
  },
  charCount: {
    textAlign:   'right',
    fontSize:    FONTS.sizes.xs,
    color:       COLORS.textTertiary,
    marginTop:   SPACING.xs,
    marginBottom: SPACING.sm,
  },

  imagePreview: {
    position:     'relative',
    marginBottom: SPACING.md,
    borderRadius: RADIUS.md,
    overflow:     'hidden',
  },
  previewImg: {
    width:        '100%',
    height:       200,
    borderRadius: RADIUS.md,
    resizeMode:   'cover',
  },
  removeImg: {
    position:        'absolute',
    top:             SPACING.xs,
    right:           SPACING.xs,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius:    12,
  },

  toolbar: {
    flexDirection:  'row',
    marginBottom:   SPACING.md,
    gap:            SPACING.md,
  },
  toolBtn: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            6,
    padding:        SPACING.sm,
    backgroundColor: COLORS.surface,
    borderRadius:   RADIUS.sm,
    borderWidth:    1,
    borderColor:    COLORS.border,
  },
  toolBtnDisabled: { opacity: 0.5 },
  toolLabel:       { fontSize: FONTS.sizes.sm, color: COLORS.primary, fontWeight: FONTS.weights.medium },
  toolLabelDim:    { color: COLORS.textTertiary },

  anonRow: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'space-between',
    backgroundColor:  COLORS.surface,
    borderRadius:     RADIUS.md,
    padding:          SPACING.md,
    marginBottom:     SPACING.sm,
  },
  anonLabel:      { fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.medium, color: COLORS.text },
  anonHint:       { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary, marginTop: 2 },
  anonBanner: {
    flexDirection:    'row',
    alignItems:       'center',
    gap:              6,
    backgroundColor:  '#7C3AED20',
    borderRadius:     RADIUS.sm,
    padding:          SPACING.sm,
    marginBottom:     SPACING.sm,
  },
  anonBannerText: { color: '#7C3AED', fontSize: FONTS.sizes.sm },

  btn: {
    backgroundColor: COLORS.primary,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    alignItems:      'center',
    marginTop:       SPACING.sm,
    height:          50,
    justifyContent:  'center',
  },
  btnDisabled: { opacity: 0.5 },
  btnText:     { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold },
});
