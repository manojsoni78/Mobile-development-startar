import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ImageBackground,
} from "react-native";
import { useRouter, Link } from "expo-router";
import { useAuth } from "../src/auth";
import { theme } from "../src/theme";
import { Ionicons } from "@expo/vector-icons";

export default function Register() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    if (!name || !email || !password) {
      Alert.alert("Missing info", "Please fill all fields.");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Weak password", "Use at least 6 characters.");
      return;
    }
    setLoading(true);
    try {
      await register(name.trim(), email.trim(), password);
      router.replace("/");
    } catch (e: any) {
      Alert.alert("Registration failed", e.message || "Please try again.");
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
            <Text style={styles.brand}>Join Newtown</Text>
            <Text style={styles.brandSub}>Your neighbourhood services, one tap away</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.title}>Create account</Text>
            <Text style={styles.subtitle}>Residents can post service ads after admin approval.</Text>

            <Text style={styles.label}>Full Name</Text>
            <TextInput
              testID="register-name-input"
              value={name} onChangeText={setName}
              placeholder="Your full name"
              placeholderTextColor={theme.colors.textDisabled}
              style={styles.input}
            />

            <Text style={styles.label}>Email</Text>
            <TextInput
              testID="register-email-input"
              value={email} onChangeText={setEmail}
              autoCapitalize="none" keyboardType="email-address"
              placeholder="you@example.com"
              placeholderTextColor={theme.colors.textDisabled}
              style={styles.input}
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              testID="register-password-input"
              value={password} onChangeText={setPassword}
              secureTextEntry
              placeholder="At least 6 characters"
              placeholderTextColor={theme.colors.textDisabled}
              style={styles.input}
            />

            <TouchableOpacity
              testID="register-submit-button"
              style={[styles.btnPrimary, loading && { opacity: 0.7 }]}
              onPress={onSubmit}
              disabled={loading}
            >
              <Text style={styles.btnPrimaryText}>{loading ? "Creating..." : "Create Account"}</Text>
            </TouchableOpacity>

            <Link href="/login" asChild>
              <TouchableOpacity testID="go-to-login-button" style={styles.linkBtn}>
                <Text style={styles.linkText}>
                  Already have an account? <Text style={{ fontWeight: "700" }}>Sign in</Text>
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
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(249, 246, 240, 0.85)" },
  scroll: { flexGrow: 1, padding: theme.spacing.lg, justifyContent: "center" },
  logoWrap: { alignItems: "center", marginBottom: theme.spacing.lg },
  logoCircle: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: theme.colors.primary,
    alignItems: "center", justifyContent: "center",
    marginBottom: theme.spacing.sm,
  },
  brand: { fontSize: 28, fontWeight: "700", color: theme.colors.primaryDark },
  brandSub: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 2, textAlign: "center" },
  card: {
    backgroundColor: theme.colors.card, borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    shadowColor: theme.colors.primary, shadowOpacity: 0.08, shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  title: { fontSize: 22, fontWeight: "700", color: theme.colors.text },
  subtitle: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 4, marginBottom: theme.spacing.md },
  label: { fontSize: 12, fontWeight: "600", color: theme.colors.textSecondary, marginTop: theme.spacing.md, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 },
  input: {
    borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.md,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15,
    color: theme.colors.text, backgroundColor: theme.colors.card,
  },
  btnPrimary: {
    backgroundColor: theme.colors.primary, borderRadius: theme.radius.full,
    paddingVertical: 14, marginTop: theme.spacing.lg, alignItems: "center",
  },
  btnPrimaryText: { color: theme.colors.textInverse, fontSize: 15, fontWeight: "700" },
  linkBtn: { alignItems: "center", marginTop: theme.spacing.md, padding: 8 },
  linkText: { color: theme.colors.primary, fontSize: 13 },
});
