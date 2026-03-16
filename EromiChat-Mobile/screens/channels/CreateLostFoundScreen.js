import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../services/api';
import colors from '../../theme/colors';
import typography from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

const TYPE_OPTIONS = [
  { value: 'lost', label: '😢 I Lost Something', desc: 'Report an item you lost on campus' },
  { value: 'found', label: '🎉 I Found Something', desc: 'Report an item you found on campus' },
];

const CreateLostFoundScreen = () => {
  const navigation = useNavigation();
  const [type, setType] = useState('lost');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [contact, setContact] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isValid = title.trim().length > 2 && description.trim().length > 5;

  const handleSubmit = async () => {
    if (!isValid) return;
    setSubmitting(true);
    try {
      await api.post('/lost-found/create', { type, title, description, location, contact });
      Alert.alert('Posted!', 'Your report has been submitted.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Report Item</Text>
          <View style={{ width: 50 }} />
        </View>

        {/* Type selector */}
        <Text style={styles.label}>What happened?</Text>
        <View style={styles.typeRow}>
          {TYPE_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[styles.typeCard, type === opt.value && styles.typeCardActive]}
              onPress={() => setType(opt.value)}
              activeOpacity={0.8}
            >
              <Text style={styles.typeEmoji}>{opt.label.split(' ')[0]}</Text>
              <Text style={[styles.typeLabel, type === opt.value && styles.typeLabelActive]}>
                {opt.label.split(' ').slice(1).join(' ')}
              </Text>
              <Text style={styles.typeDesc}>{opt.desc}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Title */}
        <Text style={styles.label}>Item Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Blue water bottle, iPhone charger..."
          placeholderTextColor={colors.textMuted}
          value={title}
          onChangeText={setTitle}
          maxLength={100}
        />

        {/* Description */}
        <Text style={styles.label}>Description *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Describe the item in detail — color, brand, distinguishing features..."
          placeholderTextColor={colors.textMuted}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          maxLength={500}
        />

        {/* Location */}
        <Text style={styles.label}>Location (optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Library 2nd floor, Cafeteria..."
          placeholderTextColor={colors.textMuted}
          value={location}
          onChangeText={setLocation}
          maxLength={150}
        />

        {/* Contact */}
        <Text style={styles.label}>Contact Info (optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="How others can reach you..."
          placeholderTextColor={colors.textMuted}
          value={contact}
          onChangeText={setContact}
          maxLength={150}
        />

        {/* Submit */}
        <TouchableOpacity
          style={[styles.submitButton, (!isValid || submitting) && styles.submitDisabled]}
          onPress={handleSubmit}
          disabled={!isValid || submitting}
          activeOpacity={0.8}
        >
          <Text style={styles.submitText}>
            {submitting ? 'Submitting...' : 'Post Report'}
          </Text>
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing[4], paddingBottom: spacing[12] },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[6],
  },
  backText: { ...typography.body, color: colors.primary },
  headerTitle: { ...typography.h4, color: colors.textPrimary },

  label: { ...typography.label, color: colors.textSecondary, marginBottom: spacing[2], marginTop: spacing[4] },

  typeRow: { flexDirection: 'row', gap: spacing[3] },
  typeCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    borderWidth: 2,
    borderColor: colors.border,
  },
  typeCardActive: { borderColor: colors.primary, backgroundColor: 'rgba(79, 110, 247, 0.08)' },
  typeEmoji: { fontSize: 24, marginBottom: spacing[2] },
  typeLabel: { ...typography.bodyMedium, color: colors.textSecondary, marginBottom: spacing[1] },
  typeLabelActive: { color: colors.primary },
  typeDesc: { ...typography.caption, color: colors.textMuted },

  input: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    ...typography.body,
    color: colors.textPrimary,
  },
  textArea: { height: 110, textAlignVertical: 'top', paddingTop: spacing[3] },

  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing[4],
    alignItems: 'center',
    marginTop: spacing[6],
  },
  submitDisabled: { opacity: 0.45 },
  submitText: { ...typography.bodyMedium, color: colors.white, fontWeight: '700' },
});

export default CreateLostFoundScreen;
