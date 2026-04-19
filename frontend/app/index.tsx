import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, ActivityIndicator, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, spacing } from '../src/theme';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../src/AuthContext';
import { apiPost, setToken } from '../src/api';
import { useRouter } from 'expo-router';

export default function Login() {
  const { user } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [manualSession, setManualSession] = useState('');

  const handleGoogleLogin = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
      const redirectUrl = window.location.origin + '/';
      window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
    } else {
      Alert.alert('Mobile Login', 'Please sign in via the web preview in a browser. On the built APK, open the web URL first to authenticate, or use the manual session below.');
    }
  };

  const handleManualSession = async () => {
    if (!manualSession.trim()) return;
    setBusy(true);
    try {
      const res = await apiPost('/auth/session', { session_id: manualSession.trim() });
      await setToken(res.session_token);
      router.replace('/(tabs)/home');
    } catch (e: any) {
      Alert.alert('Login failed', e.message || 'Invalid session');
    } finally {
      setBusy(false);
    }
  };

  if (user) return null;

  return (
    <SafeAreaView style={styles.container} testID="login-screen">
      <View style={styles.content}>
        <View style={styles.iconWrap}>
          <Feather name="feather" size={48} color={colors.primary} />
        </View>
        <Text style={styles.title}>Famous Quotes</Text>
        <Text style={styles.subtitle}>Wisdom from great minds, curated for you.</Text>

        <TouchableOpacity
          testID="google-login-button"
          style={styles.googleBtn}
          onPress={handleGoogleLogin}
          disabled={busy}
        >
          <Feather name="log-in" size={18} color="#fff" />
          <Text style={styles.googleBtnText}>Continue with Google</Text>
        </TouchableOpacity>

        {busy && <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.md }} />}

        <View style={styles.manualBox}>
          <Text style={styles.manualLabel}>Have a session ID? (optional)</Text>
          <TextInput
            testID="manual-session-input"
            style={styles.input}
            placeholder="Paste session_id"
            placeholderTextColor={colors.textSecondary}
            value={manualSession}
            onChangeText={setManualSession}
            autoCapitalize="none"
          />
          <TouchableOpacity testID="manual-session-submit" style={styles.secondaryBtn} onPress={handleManualSession}>
            <Text style={styles.secondaryBtnText}>Sign in with session</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>Admin email: admin@example.com</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, paddingHorizontal: spacing.xl, alignItems: 'flex-start', justifyContent: 'center' },
  iconWrap: { marginBottom: spacing.lg, padding: spacing.md, borderRadius: 999, backgroundColor: '#EDEAE2' },
  title: { fontFamily: fonts.heading, fontSize: 48, color: colors.textPrimary, letterSpacing: -1 },
  subtitle: { fontFamily: fonts.body, fontSize: 16, color: colors.textSecondary, marginTop: spacing.sm, marginBottom: spacing.xl, lineHeight: 24 },
  googleBtn: { flexDirection: 'row', backgroundColor: colors.primary, paddingVertical: 16, paddingHorizontal: 24, borderRadius: 12, alignItems: 'center', alignSelf: 'stretch', justifyContent: 'center', gap: 10 },
  googleBtnText: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 16 },
  manualBox: { marginTop: spacing.xl, alignSelf: 'stretch' },
  manualLabel: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary, marginBottom: spacing.sm },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, fontFamily: fonts.body, fontSize: 14, color: colors.textPrimary },
  secondaryBtn: { marginTop: spacing.sm, borderWidth: 1, borderColor: colors.primary, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  secondaryBtnText: { color: colors.primary, fontFamily: fonts.bodyBold, fontSize: 14 },
  footer: { fontFamily: fonts.body, fontSize: 12, color: colors.textSecondary, marginTop: spacing.xl },
});
