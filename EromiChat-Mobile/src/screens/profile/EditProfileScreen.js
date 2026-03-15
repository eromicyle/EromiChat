import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { showMessage } from 'react-native-flash-message';
import { userService } from '../../services/appServices';
import { useAuthStore } from '../../store/authStore';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function EditProfileScreen({ navigation }) {
  const { user, updateUser } = useAuthStore();
  const [form, setForm] = useState({
    bio:        user?.bio        || '',
    department: user?.department || '',
    courses:    user?.courses?.join(', ') || '',
  });
  const [loading, setLoading] = useState(false);
  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = async () => {
    setLoading(true);
    try {
      const payload = {
        bio:        form.bio.trim()        || undefined,
        department: form.department.trim() || undefined,
        courses:    form.courses.trim()
          ? form.courses.split(',').map((c) => c.trim()).filter(Boolean)
          : undefined,
      };
      const res = await userService.updateProfile(payload);
      await updateUser(res.data.data);
      showMessage({ message: 'Profile updated!', type: 'success' });
      navigation.goBack();
    } catch (e) {
      showMessage({ message: e.response?.data?.message || 'Failed to update.', type: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <View style={styles.field}>
          <Text style={styles.label}>Bio</Text>
          <TextInput
            style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
            placeholder="Tell other students about yourself..."
            placeholderTextColor={COLORS.textTertiary}
            value={form.bio}
            onChangeText={(v) => update('bio', v)}
            multiline
            maxLength={300}
          />
          <Text style={styles.charCount}>{form.bio.length}/300</Text>
        </View>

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
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          <Text style={styles.btnText}>{loading ? 'Saving...' : 'Save Changes'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:  { flex: 1, backgroundColor: COLORS.background },
  inner:      { padding: SPACING.md },
  field:      { marginBottom: SPACING.md },
  label:      { fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.medium, color: COLORS.textSecondary, marginBottom: SPACING.xs },
  hint:       { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary, marginTop: 4 },
  charCount:  { textAlign: 'right', fontSize: FONTS.sizes.xs, color: COLORS.textTertiary, marginTop: 2 },
  input: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md,
    padding: SPACING.md, fontSize: FONTS.sizes.md, color: COLORS.text, backgroundColor: COLORS.surface,
  },
  btn:         { backgroundColor: COLORS.primary, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: 'center', marginTop: SPACING.sm },
  btnDisabled: { opacity: 0.5 },
  btnText:     { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold },
});
