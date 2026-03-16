/**
 * CreateItemScreen.js  (UPGRADED)
 *
 * CHANGE: "Image URL" text field replaced with a real image picker.
 * Students tap "Add Photo", pick from gallery, image uploads to S3,
 * and the returned URL is included in the listing payload.
 *
 * The old plain URL text input was unusable in practice — no student
 * would paste a raw image URL into a form on their phone.
 */

import React, { useState }  from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView,
  Platform, Image, ActivityIndicator,
} from 'react-native';
import { Ionicons }          from '@expo/vector-icons';
import { showMessage }       from 'react-native-flash-message';
import { marketplaceService } from '../../services/appServices';
import { useImageUpload }    from '../../hooks/useImageUpload';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function CreateItemScreen({ navigation }) {
  const { pickAndUpload, uploading } = useImageUpload();

  const [form, setForm] = useState({
    title:       '',
    description: '',
    price:       '',
  });
  const [imageUri, setImageUri] = useState(null);
  const [imageUrl, setImageUrl] = useState(null);
  const [loading, setLoading]   = useState(false);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleImagePick = async () => {
    const url = await pickAndUpload('marketplace');
    if (url) {
      setImageUri(url);
      setImageUrl(url);
    }
  };

  const removeImage = () => {
    setImageUri(null);
    setImageUrl(null);
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) {
      showMessage({ message: 'Title is required.', type: 'warning' });
      return;
    }
    if (!form.price || isNaN(parseFloat(form.price)) || parseFloat(form.price) < 0) {
      showMessage({ message: 'Please enter a valid price.', type: 'warning' });
      return;
    }

    setLoading(true);
    try {
      await marketplaceService.create({
        title:       form.title.trim(),
        description: form.description.trim() || undefined,
        price:       parseFloat(form.price),
        image_url:   imageUrl || undefined,
      });
      showMessage({ message: 'Item listed successfully!', type: 'success' });
      navigation.goBack();
    } catch (e) {
      showMessage({
        message: e.response?.data?.message || 'Failed to list item.',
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
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">

        {/* ── Photo picker ──────────────────────────────────────────────── */}
        {imageUri ? (
          <View style={styles.imagePreview}>
            <Image source={{ uri: imageUri }} style={styles.previewImg} />
            <TouchableOpacity style={styles.removeImg} onPress={removeImage}>
              <Ionicons name="close-circle" size={26} color={COLORS.error} />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.imagePicker, uploading && styles.imagePickerBusy]}
            onPress={handleImagePick}
            disabled={uploading}
            activeOpacity={0.7}
          >
            {uploading ? (
              <>
                <ActivityIndicator color={COLORS.primary} />
                <Text style={styles.imagePickerText}>Uploading…</Text>
              </>
            ) : (
              <>
                <Ionicons name="camera-outline" size={32} color={COLORS.primary} />
                <Text style={styles.imagePickerText}>Add Photo</Text>
                <Text style={styles.imagePickerHint}>Tap to pick from gallery</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {/* ── Title ────────────────────────────────────────────────────── */}
        <View style={styles.field}>
          <Text style={styles.label}>Title <Text style={styles.required}>*</Text></Text>
          <TextInput
            style={styles.input}
            placeholder="What are you selling?"
            placeholderTextColor={COLORS.textTertiary}
            value={form.title}
            onChangeText={(v) => update('title', v)}
            maxLength={200}
          />
        </View>

        {/* ── Description ──────────────────────────────────────────────── */}
        <View style={styles.field}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Describe the item, condition, any defects…"
            placeholderTextColor={COLORS.textTertiary}
            value={form.description}
            onChangeText={(v) => update('description', v)}
            multiline
            maxLength={2000}
          />
        </View>

        {/* ── Price ────────────────────────────────────────────────────── */}
        <View style={styles.field}>
          <Text style={styles.label}>Price (PKR) <Text style={styles.required}>*</Text></Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 500"
            placeholderTextColor={COLORS.textTertiary}
            value={form.price}
            onChangeText={(v) => update('price', v)}
            keyboardType="numeric"
          />
        </View>

        <TouchableOpacity
          style={[styles.btn, isBusy && styles.btnDisabled]}
          onPress={handleSubmit}
          disabled={isBusy}
        >
          {loading
            ? <ActivityIndicator color={COLORS.white} />
            : <Text style={styles.btnText}>List Item</Text>
          }
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  inner:     { padding: SPACING.md, paddingBottom: SPACING.xl },

  imagePicker: {
    height:          180,
    borderRadius:    RADIUS.md,
    borderWidth:     2,
    borderColor:     COLORS.border,
    borderStyle:     'dashed',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             SPACING.xs,
    marginBottom:    SPACING.md,
    backgroundColor: COLORS.surface,
  },
  imagePickerBusy:  { opacity: 0.7 },
  imagePickerText:  { fontSize: FONTS.sizes.md, color: COLORS.primary, fontWeight: FONTS.weights.semibold },
  imagePickerHint:  { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary },

  imagePreview: {
    position:     'relative',
    marginBottom: SPACING.md,
  },
  previewImg: {
    width:        '100%',
    height:       220,
    borderRadius: RADIUS.md,
    resizeMode:   'cover',
  },
  removeImg: {
    position:        'absolute',
    top:             SPACING.xs,
    right:           SPACING.xs,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius:    13,
  },

  field:    { marginBottom: SPACING.md },
  label: {
    fontSize:     FONTS.sizes.sm,
    fontWeight:   FONTS.weights.medium,
    color:        COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  required: { color: COLORS.error },
  input: {
    borderWidth:     1,
    borderColor:     COLORS.border,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    fontSize:        FONTS.sizes.md,
    color:           COLORS.text,
    backgroundColor: COLORS.surface,
  },
  multiline: { height: 100, textAlignVertical: 'top' },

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
