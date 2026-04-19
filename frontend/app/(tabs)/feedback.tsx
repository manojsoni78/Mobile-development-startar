import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '../../src/theme';
import { apiPost } from '../../src/api';

export default function FeedbackScreen() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!message.trim()) return Alert.alert('Empty', 'Please enter a suggestion.');
    setBusy(true);
    try {
      await apiPost('/feedback', { message });
      setMessage('');
      Alert.alert('Thank you!', 'Your suggestion has been submitted.');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not submit');
    } finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={styles.container} testID="feedback-screen">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.title}>Suggest a Mind</Text>
            <Text style={styles.subtitle}>
              Is there a personality whose wisdom should be here? Tell us.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Your suggestion</Text>
            <TextInput
              testID="feedback-input"
              style={styles.input}
              value={message}
              onChangeText={setMessage}
              placeholder="e.g. Please add quotes by Maya Angelou..."
              placeholderTextColor={colors.textSecondary}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
            />
            <TouchableOpacity testID="feedback-submit" style={styles.btn} onPress={submit} disabled={busy}>
              <Feather name="send" size={16} color="#fff" />
              <Text style={styles.btnText}>{busy ? 'Submitting...' : 'Submit Suggestion'}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg },
  header: { marginBottom: spacing.lg },
  title: { fontFamily: fonts.heading, fontSize: 32, color: colors.textPrimary, letterSpacing: -0.5 },
  subtitle: { fontFamily: fonts.body, fontSize: 14, color: colors.textSecondary, marginTop: spacing.xs, lineHeight: 20 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  label: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.textPrimary, marginBottom: spacing.sm },
  input: {
    backgroundColor: '#FAFAF7', borderWidth: 1, borderColor: colors.border, borderRadius: 12,
    padding: 14, fontFamily: fonts.body, fontSize: 15, color: colors.textPrimary, minHeight: 120, marginBottom: spacing.md,
  },
  btn: { flexDirection: 'row', backgroundColor: colors.primary, paddingVertical: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnText: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 15 },
});
