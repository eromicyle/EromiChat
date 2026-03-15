import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { showMessage } from 'react-native-flash-message';
import { pollService } from '../../services/appServices';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function CreatePollScreen({ navigation, route }) {
  const { channelId, channelName } = route.params || {};
  const [question, setQuestion] = useState('');
  const [options, setOptions]   = useState(['', '']);
  const [loading, setLoading]   = useState(false);

  const updateOption = (index, value) => {
    const updated = [...options];
    updated[index] = value;
    setOptions(updated);
  };

  const addOption = () => {
    if (options.length >= 10) return;
    setOptions([...options, '']);
  };

  const removeOption = (index) => {
    if (options.length <= 2) return;
    setOptions(options.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    const filledOptions = options.map((o) => o.trim()).filter(Boolean);

    if (!question.trim()) {
      showMessage({ message: 'Question is required.', type: 'warning' });
      return;
    }
    if (filledOptions.length < 2) {
      showMessage({ message: 'At least 2 options are required.', type: 'warning' });
      return;
    }

    setLoading(true);
    try {
      await pollService.create({
        channel_id: channelId,
        question:   question.trim(),
        options:    filledOptions,
      });
      showMessage({ message: 'Poll created!', type: 'success' });
      navigation.goBack();
    } catch (e) {
      showMessage({ message: e.response?.data?.message || 'Failed to create poll.', type: 'danger' });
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

        {/* Question */}
        <View style={styles.field}>
          <Text style={styles.label}>Question *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ask the community something..."
            placeholderTextColor={COLORS.textTertiary}
            value={question}
            onChangeText={setQuestion}
            maxLength={300}
            multiline
          />
          <Text style={styles.charCount}>{question.length}/300</Text>
        </View>

        {/* Options */}
        <Text style={styles.label}>Options * (min 2, max 10)</Text>
        {options.map((opt, i) => (
          <View key={i} style={styles.optionRow}>
            <View style={styles.optionNumber}>
              <Text style={styles.optionNumberText}>{i + 1}</Text>
            </View>
            <TextInput
              style={[styles.input, styles.optionInput]}
              placeholder={`Option ${i + 1}`}
              placeholderTextColor={COLORS.textTertiary}
              value={opt}
              onChangeText={(v) => updateOption(i, v)}
              maxLength={200}
            />
            {options.length > 2 && (
              <TouchableOpacity style={styles.removeBtn} onPress={() => removeOption(i)}>
                <Ionicons name="close-circle" size={20} color={COLORS.textTertiary} />
              </TouchableOpacity>
            )}
          </View>
        ))}

        {options.length < 10 && (
          <TouchableOpacity style={styles.addOptionBtn} onPress={addOption}>
            <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
            <Text style={styles.addOptionText}>Add Option</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.btnText}>{loading ? 'Creating...' : 'Create Poll'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: COLORS.background },
  inner:        { padding: SPACING.md },
  channelTag:   { fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.semibold, color: COLORS.primary, marginBottom: SPACING.md },
  field:        { marginBottom: SPACING.md },
  label:        { fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.medium, color: COLORS.textSecondary, marginBottom: SPACING.xs },
  charCount:    { textAlign: 'right', fontSize: FONTS.sizes.xs, color: COLORS.textTertiary, marginTop: 2 },
  input: {
    borderWidth:     1,
    borderColor:     COLORS.border,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    fontSize:        FONTS.sizes.md,
    color:           COLORS.text,
    backgroundColor: COLORS.surface,
  },
  optionRow:    { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  optionInput:  { flex: 1, marginBottom: 0 },
  optionNumber: {
    width:           28, height: 28, borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems:      'center', justifyContent: 'center',
  },
  optionNumberText: { fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.bold, color: COLORS.primary },
  removeBtn:    { padding: 4 },
  addOptionBtn: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             SPACING.xs,
    padding:         SPACING.sm,
    marginBottom:    SPACING.md,
  },
  addOptionText: { color: COLORS.primary, fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.medium },
  btn:           { backgroundColor: COLORS.primary, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: 'center', marginTop: SPACING.sm },
  btnDisabled:   { opacity: 0.5 },
  btnText:       { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold },
});
