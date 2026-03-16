import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { showMessage } from 'react-native-flash-message';
import { eventService } from '../../services/appServices';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function CreateEventScreen({ navigation }) {
  const [form, setForm]   = useState({ title: '', description: '', location: '', event_date: '' });
  const [loading, setLoading] = useState(false);
  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.title || !form.event_date) {
      showMessage({ message: 'Title and date are required.', type: 'warning' });
      return;
    }
    setLoading(true);
    try {
      await eventService.create({
        title:       form.title.trim(),
        description: form.description.trim() || undefined,
        location:    form.location.trim()    || undefined,
        event_date:  new Date(form.event_date).toISOString(),
      });
      showMessage({ message: 'Event created!', type: 'success' });
      navigation.goBack();
    } catch (e) {
      showMessage({ message: e.response?.data?.message || 'Failed to create event.', type: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">

        <View style={styles.field}>
          <Text style={styles.label}>Event Title *</Text>
          <TextInput style={styles.input} placeholder="e.g. CS Hackathon 2025" placeholderTextColor={COLORS.textTertiary}
            value={form.title} onChangeText={(v) => update('title', v)} maxLength={200} />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Description</Text>
          <TextInput style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
            placeholder="What's this event about?" placeholderTextColor={COLORS.textTertiary}
            value={form.description} onChangeText={(v) => update('description', v)} multiline maxLength={3000} />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Location</Text>
          <TextInput style={styles.input} placeholder="e.g. COMSATS Block A, Room 101" placeholderTextColor={COLORS.textTertiary}
            value={form.location} onChangeText={(v) => update('location', v)} maxLength={300} />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Date & Time * (YYYY-MM-DD HH:MM)</Text>
          <TextInput style={styles.input} placeholder="e.g. 2025-08-15 14:00" placeholderTextColor={COLORS.textTertiary}
            value={form.event_date} onChangeText={(v) => update('event_date', v)} />
          <Text style={styles.hint}>Must be a future date.</Text>
        </View>

        <TouchableOpacity
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.btnText}>{loading ? 'Creating...' : 'Create Event'}</Text>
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
  hint:      { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary, marginTop: 4 },
  input: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md,
    padding: SPACING.md, fontSize: FONTS.sizes.md, color: COLORS.text, backgroundColor: COLORS.surface,
  },
  btn:         { backgroundColor: COLORS.primary, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: 'center', marginTop: SPACING.sm },
  btnDisabled: { opacity: 0.5 },
  btnText:     { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold },
});
