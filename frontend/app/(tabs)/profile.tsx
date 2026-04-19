import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '../../src/theme';
import { useAuth } from '../../src/AuthContext';
import { useRouter } from 'expo-router';

export default function Profile() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const doLogout = async () => {
    await logout();
    router.replace('/');
  };

  if (!user) return null;

  const initials = user.name.split(' ').filter(Boolean).slice(0, 2).map(n => n[0]).join('').toUpperCase();

  return (
    <SafeAreaView style={styles.container} testID="profile-screen">
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.name} testID="profile-name">{user.name}</Text>
        <Text style={styles.email} testID="profile-email">{user.email}</Text>
        {user.is_admin && (
          <View style={styles.badge} testID="admin-badge">
            <Feather name="shield" size={12} color={colors.primary} />
            <Text style={styles.badgeText}>Admin</Text>
          </View>
        )}
      </View>

      <TouchableOpacity testID="logout-btn" style={styles.logoutBtn} onPress={doLogout}>
        <Feather name="log-out" size={16} color={colors.error} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  header: { marginBottom: spacing.lg },
  title: { fontFamily: fonts.heading, fontSize: 32, color: colors.textPrimary, letterSpacing: -0.5 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: spacing.xl, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#EDEAE2', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  avatarText: { fontFamily: fonts.heading, fontSize: 28, color: colors.primary },
  name: { fontFamily: fonts.bodyBold, fontSize: 18, color: colors.textPrimary },
  email: { fontFamily: fonts.body, fontSize: 14, color: colors.textSecondary, marginTop: 4 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.md, backgroundColor: '#EDEAE2', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.primary },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: spacing.xl, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.error },
  logoutText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.error },
});
