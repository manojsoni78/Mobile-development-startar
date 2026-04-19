import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { theme } from "../../src/theme";
import { useAuth } from "../../src/auth";

export default function Profile() {
  const { user, logout } = useAuth();
  const router = useRouter();

  async function doLogout() {
    Alert.alert("Sign out?", "You'll need to sign in again.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out", style: "destructive", onPress: async () => {
          await logout();
          router.replace("/login");
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
      </View>

      <View style={styles.avatarWrap}>
        <View style={styles.avatar}>
          <Text style={styles.avatarLetter}>{(user?.name || "U").charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <View style={styles.roleTag}>
          <Text style={styles.roleText}>{user?.role?.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <TouchableOpacity
          testID="logout-btn"
          style={styles.rowBtn}
          onPress={doLogout}
        >
          <View style={styles.rowLeft}>
            <Ionicons name="log-out-outline" size={22} color={theme.colors.dangerText} />
            <Text style={[styles.rowText, { color: theme.colors.dangerText }]}>Sign Out</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.colors.textDisabled} />
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerTxt}>NewTown Colony Connect Business App</Text>
        <Text style={styles.footerMuted}>v1.0.0</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  header: { padding: theme.spacing.lg, paddingBottom: theme.spacing.sm },
  title: { fontSize: 26, fontWeight: "700", color: theme.colors.primaryDark },
  avatarWrap: { alignItems: "center", paddingVertical: theme.spacing.lg },
  avatar: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: theme.colors.primary,
    alignItems: "center", justifyContent: "center",
    marginBottom: theme.spacing.md,
  },
  avatarLetter: { fontSize: 36, fontWeight: "700", color: theme.colors.textInverse },
  name: { fontSize: 20, fontWeight: "700", color: theme.colors.text },
  email: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 2 },
  roleTag: {
    marginTop: 10, paddingHorizontal: 12, paddingVertical: 4,
    backgroundColor: theme.colors.badgeShopBg, borderRadius: theme.radius.full,
  },
  roleText: { fontSize: 10, fontWeight: "700", color: theme.colors.primary, letterSpacing: 0.5 },
  card: {
    margin: theme.spacing.lg, backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg, padding: 4,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  rowBtn: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: theme.spacing.md },
  rowLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  rowText: { fontSize: 15, fontWeight: "600", color: theme.colors.text },
  footer: { alignItems: "center", marginTop: "auto", paddingBottom: theme.spacing.lg },
  footerTxt: { fontSize: 13, color: theme.colors.textSecondary, fontWeight: "600" },
  footerMuted: { fontSize: 11, color: theme.colors.textDisabled, marginTop: 4 },
});
