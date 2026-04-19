import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, Modal, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { theme } from "../../src/theme";
import { useAuth } from "../../src/auth";
import { api, formatError } from "../../src/api";

export default function Profile() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function doLogout() {
    await logout();
    router.replace("/login");
  }

  async function doDelete() {
    setDeleting(true);
    try {
      await api.delete("/auth/me");
      setDeleteModal(false);
      await logout();
      router.replace("/login");
    } catch (e) {
      setDeleting(false);
      Alert.alert("Failed", formatError(e));
    }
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
          testID="blocked-sellers-btn"
          style={styles.rowBtn}
          onPress={() => router.push("/blocked")}
        >
          <View style={styles.rowLeft}>
            <Ionicons name="ban-outline" size={22} color={theme.colors.text} />
            <Text style={styles.rowText}>Blocked Sellers</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.colors.textDisabled} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity testID="logout-btn" style={styles.rowBtn} onPress={doLogout}>
          <View style={styles.rowLeft}>
            <Ionicons name="log-out-outline" size={22} color={theme.colors.text} />
            <Text style={styles.rowText}>Sign Out</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.colors.textDisabled} />
        </TouchableOpacity>
      </View>

      <View style={[styles.card, styles.dangerCard]}>
        <TouchableOpacity
          testID="delete-account-btn"
          style={styles.rowBtn}
          onPress={() => setDeleteModal(true)}
        >
          <View style={styles.rowLeft}>
            <Ionicons name="trash-outline" size={22} color={theme.colors.dangerText} />
            <Text style={[styles.rowText, { color: theme.colors.dangerText }]}>Delete My Account</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.colors.dangerText} />
        </TouchableOpacity>
      </View>
      <Text style={styles.dangerHint}>
        Deleting your account permanently removes your profile, ads, and activity.
      </Text>

      <View style={styles.footer}>
        <Text style={styles.footerTxt}>NewTown Colony Connect Business App</Text>
        <Text style={styles.footerMuted}>v1.0.0</Text>
      </View>

      <Modal
        visible={deleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => !deleting && setDeleteModal(false)}
      >
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalIcon}>
              <Ionicons name="warning" size={32} color={theme.colors.dangerText} />
            </View>
            <Text style={styles.modalTitle}>Delete your account?</Text>
            <Text style={styles.modalMsg}>
              This permanently deletes your profile, all your ads, reports, and block list.
              This action cannot be undone.
            </Text>
            <View style={styles.modalBtns}>
              <TouchableOpacity
                testID="cancel-delete-btn"
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setDeleteModal(false)}
                disabled={deleting}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="confirm-delete-btn"
                style={[styles.modalBtn, styles.deleteBtn]}
                onPress={doDelete}
                disabled={deleting}
              >
                {deleting ? (
                  <ActivityIndicator color={theme.colors.textInverse} size="small" />
                ) : (
                  <Text style={styles.deleteText}>Delete Forever</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    marginHorizontal: theme.spacing.lg, marginTop: theme.spacing.md,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg, padding: 4,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  dangerCard: { borderColor: theme.colors.dangerBg, marginTop: theme.spacing.lg },
  divider: { height: 1, backgroundColor: theme.colors.border, marginHorizontal: theme.spacing.md },
  rowBtn: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: theme.spacing.md },
  rowLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  rowText: { fontSize: 15, fontWeight: "600", color: theme.colors.text },
  dangerHint: {
    fontSize: 12, color: theme.colors.textSecondary,
    paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.sm,
    fontStyle: "italic",
  },
  footer: { alignItems: "center", marginTop: "auto", paddingBottom: theme.spacing.lg },
  footerTxt: { fontSize: 13, color: theme.colors.textSecondary, fontWeight: "600" },
  footerMuted: { fontSize: 11, color: theme.colors.textDisabled, marginTop: 4 },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center", padding: 24 },
  modalCard: {
    backgroundColor: theme.colors.card, borderRadius: theme.radius.lg,
    padding: theme.spacing.lg, maxWidth: 340, width: "100%", alignItems: "center",
  },
  modalIcon: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: theme.colors.dangerBg,
    alignItems: "center", justifyContent: "center",
    marginBottom: 16,
  },
  modalTitle: { fontSize: 20, fontWeight: "700", color: theme.colors.text, textAlign: "center" },
  modalMsg: { fontSize: 13, color: theme.colors.textSecondary, textAlign: "center", marginTop: 10, lineHeight: 19 },
  modalBtns: { flexDirection: "row", gap: 10, marginTop: 20, width: "100%" },
  modalBtn: { flex: 1, paddingVertical: 12, borderRadius: theme.radius.full, alignItems: "center" },
  cancelBtn: { backgroundColor: theme.colors.bgAlt },
  cancelText: { color: theme.colors.text, fontWeight: "700" },
  deleteBtn: { backgroundColor: theme.colors.dangerText },
  deleteText: { color: theme.colors.textInverse, fontWeight: "700" },
});
