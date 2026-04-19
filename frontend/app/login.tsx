import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ImageBackground,
} from "react-native";
import { useRouter, Link } from "expo-router";
import { useAuth } from "../src/auth";
import { theme } from "../src/theme";
import { Ionicons } from "@expo/vector-icons";

export default function Login() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    if (!email || !password) {
      Alert.alert("Missing info", "Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace("/");
    } catch (e: any) {
      Alert.alert("Login failed", e.message || "Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ImageBackground
      source={{ uri: "https://images.pexels.com/photos/5587962/pexels-photo-5587962.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940" }}
      style={styles.bg}
    >
      <View style={styles.overlay} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.logoWrap}>
            <View style={styles.logoCircle}>
              <Ionicons name="home" size={28} color={theme.colors.textInverse} />
            </View>
            <Text style={styles.brand}>NewTown</Text>
            <Text style={styles.brandSub}>Colony Connect Business App</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>Sign in to browse and share services in your society.</Text>

            <Text style={styles.label}>Email</Text>
            <TextInput
              testID="login-email-input"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="you@example.com"
              placeholderTextColor={theme.colors.textDisabled}
              style={styles.input}
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              testID="login-password-input"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Your password"
              placeholderTextColor={theme.colors.textDisabled}
              style={styles.input}
            />

            <TouchableOpacity
              testID="login-submit-button"
              style={[styles.btnPrimary, loading && { opacity: 0.7 }]}
              onPress={onSubmit}
              disabled={loading}
            >
              <Text style={styles.btnPrimaryText}>{loading ? "Signing in..." : "Sign In"}</Text>
            </TouchableOpacity>

            <Link href="/register" asChild>
              <TouchableOpacity testID="go-to-register-button" style={styles.linkBtn}>
                <Text style={styles.linkText}>
                  New here? <Text style={{ fontWeight: "700" }}>Create an account</Text>
                </Text>
              </TouchableOpacity>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(249, 246, 240, 0.85)",
  },
  scroll: { flexGrow: 1, padding: theme.spacing.lg, justifyContent: "center" },
  logoWrap: { alignItems: "center", marginBottom: theme.spacing.lg },
  logoCircle: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: theme.colors.primary,
    alignItems: "center", justifyContent: "center",
    marginBottom: theme.spacing.sm,
  },
  brand: { fontSize: 28, fontWeight: "700", color: theme.colors.primaryDark },
  brandSub: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 2 },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    shadowColor: theme.colors.primary,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  title: { fontSize: 22, fontWeight: "700", color: theme.colors.text },
  subtitle: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 4, marginBottom: theme.spacing.md },
  label: { fontSize: 12, fontWeight: "600", color: theme.colors.textSecondary, marginTop: theme.spacing.md, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 },
  input: {
    borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: theme.colors.text,
    backgroundColor: theme.colors.card,
  },
  btnPrimary: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.full,
    paddingVertical: 14, marginTop: theme.spacing.lg,
    alignItems: "center",
  },
  btnPrimaryText: { color: theme.colors.textInverse, fontSize: 15, fontWeight: "700" },
  linkBtn: { alignItems: "center", marginTop: theme.spacing.md, padding: 8 },
  linkText: { color: theme.colors.primary, fontSize: 13 },
});
