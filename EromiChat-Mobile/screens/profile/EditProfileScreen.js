/**
 * EditProfileScreen.js  (UPGRADED)
 *
 * NEW: Avatar photo upload.
 *   - Tap the avatar circle to pick a photo from gallery
 *   - Image is compressed and uploaded to S3 via useImageUpload hook
 *   - Uploaded URL saved to profile via userService.updateProfile
 *   - Avatar component now shows the real photo everywhere
 */

import React, { useState }    from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView,
  Platform, ActivityIndicator,
} from 'react-native';
import { Ionicons }            from '@expo/vector-icons';
import { showMessage }         from 'react-native-flash-message';
import { userService }         from '../../services/appServices';
import { useAuthStore }        from '../../store/authStore';
import { useImageUpload }      from '../../hooks/useImageUpload';
import Avatar                  from '../../components/common/Avatar';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function EditProfileScreen({ navigation }) {
  const { user, updateUser }           = useAuthStore();
  const { pickAndUpload, uploading }   = useImageUpload();

  const [form, setForm] = useState({
    bio:        user?.bio        || '',
    department: user?.department || '',
    courses:    user?.courses?.join(', ') || '',
  });
  const [avatarUri, setAvatarUri] = useState(user?.avatar_url || null);
  const [saving, setSaving]       = useState(false);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  // ── Pick + upload avatar ─────────────────────────────────────────────────
  const handleAvatarPress = async () => {
    const url = await pickAndUpload('avatar');
    if (url) setAvatarUri(url);
  };

  // ── Save profile ─────────────────────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        bio:        form.bio.trim()        || undefined,
        department: form.department.trim() || undefined,
        courses:    form.courses.trim()
          ? form.courses.split(',').map((c) => c.trim()).filter(Boolean).slice(0, 10)
          : undefined,
        avatar_url: avatarUri || undefined,
      };
      const res = await userService.updateProfile(payload);
      await updateUser(res.data.data);
      showMessage({ message: 'Profile updated!', type: 'success' });
      navigation.goBack();
    } catch (e) {
      showMessage({
        message: e.response?.data?.message || 'Failed to update.',
        type: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const isBusy = saving || uploading;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">

        {/* ── Avatar picker ──────────────────────────────────────────────── */}
        <View style={styles.avatarSection}>
          <TouchableOpacity
            style={styles.avatarWrapper}
            onPress={handleAvatarPress}
            disabled={uploading}
            activeOpacity={0.8}
          >
            <Avatar
              username={user?.username}
              uri={avatarUri}
              size="xl"
            />
            {/* Camera badge */}
            <View style={styles.cameraBadge}>
              {uploading
                ? <ActivityIndicator size="small" color={COLORS.white} />
                : <Ionicons name="camera" size={14} color={COLORS.white} />
              }
            </View>
          </TouchableOpacity>
          <Text style={styles.avatarHint}>
            {uploading ? 'Uploading...' : 'Tap to change photo'}
          </Text>
        </View>

        {/* ── Bio ────────────────────────────────────────────────────────── */}
        <View style={styles.field}>
          <Text style={styles.label}>Bio</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Tell other students about yourself..."
            placeholderTextColor={COLORS.textTertiary}
            value={form.bio}
            onChangeText={(v) => update('bio', v)}
            multiline
            maxLength={300}
          />
          <Text style={styles.charCount}>{form.bio.length}/300</Text>
        </View>

        {/* ── Department ─────────────────────────────────────────────────── */}
        <View style={styles.field}>
          <Text style={styles.label}>Department</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Computer Science"
            placeholderTextColor={COLORS.textTertiary}
            value={form.department}
            onChangeText={(v) => update('department', v)}
            maxLength={100}
          />
        </View>

        {/* ── Courses ────────────────────────────────────────────────────── */}
        <View style={styles.field}>
          <Text style={styles.label}>Courses</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. CS101, Calculus, Physics"
            placeholderTextColor={COLORS.textTertiary}
            value={form.courses}
            onChangeText={(v) => update('courses', v)}
          />
          <Text style={styles.hint}>Separate with commas. Max 10 courses.</Text>
        </View>

        <TouchableOpacity
          style={[styles.btn, isBusy && styles.btnDisabled]}
          onPress={handleSave}
          disabled={isBusy}
        >
          {saving
            ? <ActivityIndicator color={COLORS.white} />
            : <Text style={styles.btnText}>Save Changes</Text>
          }
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:     { flex: 1, backgroundColor: COLORS.background },
  inner:         { padding: SPACING.md, paddingBottom: SPACING.xl },

  avatarSection: { alignItems: 'center', marginBottom: SPACING.xl, marginTop: SPACING.md },
  avatarWrapper: { position: 'relative' },
  cameraBadge: {
    position:        'absolute',
    bottom:          0,
    right:           0,
    width:           28,
    height:          28,
    borderRadius:    14,
    backgroundColor: COLORS.primary,
    alignItems:      'center',
    justifyContent:  'center',
    borderWidth:     2,
    borderColor:     COLORS.background,
  },
  avatarHint: {
    marginTop:  SPACING.sm,
    fontSize:   FONTS.sizes.xs,
    color:      COLORS.textTertiary,
  },

  field:     { marginBottom: SPACING.md },
  label: {
    fontSize:     FONTS.sizes.sm,
    fontWeight:   FONTS.weights.medium,
    color:        COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  hint: {
    fontSize:  FONTS.sizes.xs,
    color:     COLORS.textTertiary,
    marginTop: 4,
  },
  charCount: {
    textAlign:  'right',
    fontSize:   FONTS.sizes.xs,
    color:      COLORS.textTertiary,
    marginTop:  2,
  },
  input: {
    borderWidth:     1,
    borderColor:     COLORS.border,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    fontSize:        FONTS.sizes.md,
    color:           COLORS.text,
    backgroundColor: COLORS.surface,
  },
  multiline: { height: 80, textAlignVertical: 'top' },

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
  btnText: {
    color:      COLORS.white,
    fontSize:   FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
  },
});
