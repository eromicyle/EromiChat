import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { showMessage } from 'react-native-flash-message';
import { marketplaceService } from '../../services/appServices';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function CreateItemScreen({ navigation }) {
  const [form, setForm]   = useState({ title: '', description: '', price: '', image_url: '' });
  const [loading, setLoading] = useState(false);
  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.title || !form.price) {
      showMessage({ message: 'Title and price are required.', type: 'warning' });
      return;
    }
    setLoading(true);
    try {
      await marketplaceService.create({
        title:       form.title.trim(),
        description: form.description.trim() || undefined,
        price:       parseFloat(form.price),
        image_url:   form.image_url.trim() || undefined,
      });
      showMessage({ message: 'Item listed successfully!', type: 'success' });
      navigation.goBack();
    } catch (e) {
      showMessage({ message: e.response?.data?.message || 'Failed to list item.', type: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const Field = ({ label, ...props }) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={styles.input} placeholderTextColor={COLORS.textTertiary} {...props} />
    </View>
  );

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <Field
          label="Title *"
          placeholder="What are you selling?"
          value={form.title}
          onChangeText={(v) => update('title', v)}
          maxLength={200}
        />
        <Field
          label="Description"
          placeholder="Describe the item, condition, etc."
          value={form.description}
          onChangeText={(v) => update('description', v)}
          multiline
          style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
          maxLength={2000}
        />
        <Field
          label="Price (PKR) *"
          placeholder="e.g. 500"
          value={form.price}
          onChangeText={(v) => update('price', v)}
          keyboardType="numeric"
        />
        <Field
          label="Image URL (optional)"
          placeholder="https://..."
          value={form.image_url}
          onChangeText={(v) => update('image_url', v)}
          autoCapitalize="none"
          keyboardType="url"
        />

        <TouchableOpacity
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.btnText}>{loading ? 'Listing...' : 'List Item'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  inner:     { padding: SPACING.md },
  field:     { marginBottom: SPACING.md },
  label:     { fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.medium, color: COLORS.textSecondary, marginBottom: SPACING.xs },
  input: {
    borderWidth:     1,
    borderColor:     COLORS.border,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    fontSize:        FONTS.sizes.md,
    color:           COLORS.text,
    backgroundColor: COLORS.surface,
  },
  btn:         { backgroundColor: COLORS.primary, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: 'center', marginTop: SPACING.sm },
  btnDisabled: { opacity: 0.5 },
  btnText:     { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold },
});
