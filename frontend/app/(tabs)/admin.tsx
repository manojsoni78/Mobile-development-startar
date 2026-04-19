import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, ActivityIndicator, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import { colors, fonts, spacing } from '../../src/theme';
import { useAuth } from '../../src/AuthContext';
import { apiGet, apiPost, apiDelete, apiUploadFile, Personality, FeedbackItem, API, getToken } from '../../src/api';

export default function Admin() {
  const { user } = useAuth();
  const router = useRouter();
  const [personalities, setPersonalities] = useState<Personality[]>([]);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [quote, setQuote] = useState('');
  const [category, setCategory] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');

  const load = async () => {
    try {
      const [ps, fb] = await Promise.all([apiGet('/personalities'), apiGet('/admin/feedback')]);
      setPersonalities(ps);
      setFeedback(fb);
    } catch (e) { console.warn(e); }
    finally { setLoading(false); }
  };

  useFocusEffect(useCallback(() => { if (user?.is_admin) load(); else setLoading(false); }, [user]));

  const addSingle = async () => {
    if (!name.trim() || !quote.trim()) return Alert.alert('Missing', 'Enter both fields.');
    setBusy(true);
    try {
      await apiPost('/admin/quote', { personality_name: name, quote_text: quote, category: category.trim() || 'General' });
      setName(''); setQuote(''); setCategory('');
      await load();
      Alert.alert('Added', 'Quote saved.');
    } catch (e: any) { Alert.alert('Error', e.message); }
    finally { setBusy(false); }
  };

  const pickAndUpload = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel', '*/*'],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const asset = res.assets[0];
      setBusy(true); setUploadMsg('Uploading...');

      let result;
      if (Platform.OS === 'web') {
        // Web: use the File object directly
        const fd = new FormData();
        // @ts-ignore
        const fileObj = asset.file || (await fetch(asset.uri).then(r => r.blob()));
        fd.append('file', fileObj, asset.name);
        const token = await getToken();
        const r = await fetch(`${API}/admin/bulk-upload`, {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: fd,
        });
        if (!r.ok) throw new Error(await r.text());
        result = await r.json();
      } else {
        result = await apiUploadFile('/admin/bulk-upload', {
          uri: asset.uri,
          name: asset.name,
          type: asset.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
      }
      setUploadMsg(`Added ${result.added}, skipped ${result.skipped}`);
      await load();
    } catch (e: any) {
      setUploadMsg('');
      Alert.alert('Upload failed', e.message || 'Error');
    } finally { setBusy(false); }
  };

  const deletePersonality = (p: Personality) => {
    const doDelete = async () => {
      try { await apiDelete(`/admin/personality/${p.id}`); await load(); }
      catch (e: any) { Alert.alert('Error', e.message); }
    };
    if (Platform.OS === 'web') { if (window.confirm(`Delete ${p.name} and all quotes?`)) doDelete(); }
    else Alert.alert('Delete', `Remove ${p.name} and all quotes?`, [{ text: 'Cancel' }, { text: 'Delete', style: 'destructive', onPress: doDelete }]);
  };

  const deleteFeedback = (f: FeedbackItem) => {
    const doDelete = async () => {
      try { await apiDelete(`/admin/feedback/${f.id}`); await load(); }
      catch (e: any) { Alert.alert('Error', e.message); }
    };
    if (Platform.OS === 'web') { if (window.confirm('Delete this feedback?')) doDelete(); }
    else Alert.alert('Delete', 'Remove this feedback?', [{ text: 'Cancel' }, { text: 'Delete', style: 'destructive', onPress: doDelete }]);
  };

  if (!user?.is_admin) {
    return (
      <SafeAreaView style={styles.container} testID="admin-screen">
        <View style={styles.center}>
          <Feather name="lock" size={40} color={colors.textSecondary} />
          <Text style={styles.noAccess}>Admin access required</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} testID="admin-screen">
      <ScrollView contentContainerStyle={{ padding: spacing.lg }} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Admin Dashboard</Text>

        {/* Add single */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Add a Quote</Text>
          <TextInput testID="admin-name-input" style={styles.input} placeholder="Personality name" placeholderTextColor={colors.textSecondary} value={name} onChangeText={setName} />
          <TextInput testID="admin-category-input" style={styles.input} placeholder="Category (e.g. Leaders, Scientists)" placeholderTextColor={colors.textSecondary} value={category} onChangeText={setCategory} />
          <TextInput testID="admin-quote-input" style={[styles.input, { minHeight: 80 }]} placeholder="Quote text" placeholderTextColor={colors.textSecondary} value={quote} onChangeText={setQuote} multiline textAlignVertical="top" />
          <TouchableOpacity testID="admin-add-btn" style={styles.btn} onPress={addSingle} disabled={busy}>
            <Feather name="plus" size={16} color="#fff" />
            <Text style={styles.btnText}>Add Quote</Text>
          </TouchableOpacity>
        </View>

        {/* Bulk upload */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Bulk Upload (Excel)</Text>
          <Text style={styles.hint}>Excel file with two columns: Personality Name | Quote. An optional third column "Category" is supported.</Text>
          <TouchableOpacity testID="admin-upload-btn" style={styles.btnOutline} onPress={pickAndUpload} disabled={busy}>
            <Feather name="upload" size={16} color={colors.primary} />
            <Text style={styles.btnOutlineText}>Choose .xlsx file</Text>
          </TouchableOpacity>
          {!!uploadMsg && <Text style={styles.hint}>{uploadMsg}</Text>}
        </View>

        {/* Personalities */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Manage Personalities</Text>
          {loading ? <ActivityIndicator color={colors.primary} /> : personalities.length === 0 ? <Text style={styles.hint}>No personalities</Text> : (
            personalities.map(p => (
              <View key={p.id} style={styles.row} testID={`admin-personality-${p.id}`}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowName}>{p.name}</Text>
                  <Text style={styles.rowMeta}>{p.quote_count} quote{p.quote_count === 1 ? '' : 's'}</Text>
                </View>
                <TouchableOpacity testID={`delete-personality-${p.id}`} onPress={() => deletePersonality(p)} style={styles.deleteBtn}>
                  <Feather name="trash-2" size={16} color={colors.error} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* Feedback */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>User Feedback</Text>
          {feedback.length === 0 ? <Text style={styles.hint}>No feedback yet</Text> : (
            feedback.map(f => (
              <View key={f.id} style={styles.fbItem} testID={`feedback-item-${f.id}`}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fbMsg}>{f.message}</Text>
                  <Text style={styles.fbMeta}>{f.user_name} · {f.user_email}</Text>
                </View>
                <TouchableOpacity testID={`delete-feedback-${f.id}`} onPress={() => deleteFeedback(f)} style={styles.deleteBtn}>
                  <Feather name="trash-2" size={16} color={colors.error} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  noAccess: { fontFamily: fonts.body, color: colors.textSecondary, fontSize: 16 },
  title: { fontFamily: fonts.heading, fontSize: 32, color: colors.textPrimary, letterSpacing: -0.5, marginBottom: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md },
  sectionTitle: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.textPrimary, marginBottom: spacing.sm },
  hint: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary, marginTop: spacing.sm },
  input: { backgroundColor: '#FAFAF7', borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, fontFamily: fonts.body, fontSize: 14, color: colors.textPrimary, marginBottom: spacing.sm },
  btn: { flexDirection: 'row', backgroundColor: colors.primary, paddingVertical: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: spacing.xs },
  btnText: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 14 },
  btnOutline: { flexDirection: 'row', borderWidth: 1, borderColor: colors.primary, paddingVertical: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: spacing.xs },
  btnOutlineText: { color: colors.primary, fontFamily: fonts.bodyBold, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowName: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.textPrimary },
  rowMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  deleteBtn: { padding: 8, borderRadius: 8 },
  fbItem: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 8 },
  fbMsg: { fontFamily: fonts.body, fontSize: 14, color: colors.textPrimary, lineHeight: 20 },
  fbMeta: { fontFamily: fonts.body, fontSize: 11, color: colors.textSecondary, marginTop: 4 },
});
