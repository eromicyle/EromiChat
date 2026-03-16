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

const COMMON_COURSES = ['Calculus', 'Physics', 'OOP', 'DSA', 'Linear Algebra', 'Statistics', 'DLD', 'OS'];

const CreateStudyPartnerScreen = () => {
  const navigation = useNavigation();
  const [content, setContent] = useState('');
  const [course, setCourse] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [location, setLocation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isValid = content.trim().length > 10;

  const handleSubmit = async () => {
    if (!isValid) return;
    setSubmitting(true);
    try {
      await api.post('/study-partners/create', {
        content,
        course,
        preferred_time: preferredTime,
        location,
      });
      Alert.alert('Posted!', 'Your study partner request is live.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to post. Try again.');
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
          <Text style={styles.headerTitle}>Find Study Partner</Text>
          <View style={{ width: 50 }} />
        </View>

        {/* What are you looking for */}
        <Text style={styles.label}>Your message *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder={'e.g. Looking for a study partner for Calculus midterm. Prefer evenings in the library.'}
          placeholderTextColor={colors.textMuted}
          value={content}
          onChangeText={setContent}
          multiline
          numberOfLines={4}
          maxLength={500}
        />
        <Text style={styles.charCount}>{content.length}/500</Text>

        {/* Course quick-pick */}
        <Text style={styles.label}>Course (optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Calculus II, CS301..."
          placeholderTextColor={colors.textMuted}
          value={course}
          onChangeText={setCourse}
          maxLength={80}
        />

        {/* Quick-pick chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {COMMON_COURSES.map((c) => (
            <TouchableOpacity
              key={c}
              style={[styles.chip, course === c && styles.chipActive]}
              onPress={() => setCourse(course === c ? '' : c)}
            >
              <Text style={[styles.chipText, course === c && styles.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Preferred time */}
        <Text style={styles.label}>Preferred Time (optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Weekday evenings, Saturday mornings..."
          placeholderTextColor={colors.textMuted}
          value={preferredTime}
          onChangeText={setPreferredTime}
          maxLength={100}
        />

        {/* Location */}
        <Text style={styles.label}>Preferred Location (optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Library, Cafeteria, Online (Zoom)..."
          placeholderTextColor={colors.textMuted}
          value={location}
          onChangeText={setLocation}
          maxLength={100}
        />

        {/* Tip */}
        <View style={styles.tipBox}>
          <Text style={styles.tipText}>
            💡 Others can comment on your post or send you a direct message to connect.
          </Text>
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={[styles.submitButton, (!isValid || submitting) && styles.submitDisabled]}
          onPress={handleSubmit}
          disabled={!isValid || submitting}
          activeOpacity={0.8}
        >
          <Text style={styles.submitText}>
            {submitting ? 'Posting...' : 'Post Request'}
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
  textArea: { height: 120, textAlignVertical: 'top', paddingTop: spacing[3] },
  charCount: { ...typography.caption, color: colors.textMuted, textAlign: 'right', marginTop: spacing[1] },

  chipScroll: { marginTop: spacing[2], marginBottom: spacing[1] },
  chip: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    marginRight: spacing[2],
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: 'rgba(244, 114, 182, 0.15)', borderColor: colors.channelStudy },
  chipText: { ...typography.caption, color: colors.textSecondary },
  chipTextActive: { color: colors.channelStudy },

  tipBox: {
    backgroundColor: 'rgba(79, 110, 247, 0.08)',
    borderRadius: borderRadius.md,
    padding: spacing[4],
    marginTop: spacing[5],
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  tipText: { ...typography.caption, color: colors.textSecondary },

  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing[4],
    alignItems: 'center',
    marginTop: spacing[5],
  },
  submitDisabled: { opacity: 0.45 },
  submitText: { ...typography.bodyMedium, color: colors.white, fontWeight: '700' },
});

export default CreateStudyPartnerScreen;
