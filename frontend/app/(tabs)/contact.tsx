import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../src/theme";
import { api, formatError } from "../../src/api";
import { useAuth } from "../../src/auth";

export default function Contact() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!name.trim() || !subject.trim() || !message.trim()) {
      Alert.alert("Missing info", "Name, subject and message are required.");
      return;
    }
    setLoading(true);
    try {
      await api.post("/messages", { name, email, subject, message });
      Alert.alert("Sent!", "Your message was delivered to the admin. They'll respond soon.");
      setSubject("");
      setMessage("");
    } catch (e) {
      Alert.alert("Failed", formatError(e));
    } finally { setLoading(false); }
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <Ionicons name="mail-outline" size={26} color={theme.colors.textInverse} />
            </View>
            <Text style={styles.title}>Contact Admin</Text>
            <Text style={styles.sub}>
              Share feedback, report issues, or ask a question. Admin will see it in their inbox.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Your Name</Text>
            <TextInput
              testID="contact-name-input"
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor={theme.colors.textDisabled}
            />

            <Text style={styles.label}>Email (optional)</Text>
            <TextInput
              testID="contact-email-input"
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="you@example.com"
              placeholderTextColor={theme.colors.textDisabled}
            />

            <Text style={styles.label}>Subject</Text>
            <TextInput
              testID="contact-subject-input"
              style={styles.input}
              value={subject}
              onChangeText={setSubject}
              placeholder="e.g. Suggestion about feed"
              placeholderTextColor={theme.colors.textDisabled}
            />

            <Text style={styles.label}>Message</Text>
            <TextInput
              testID="contact-message-input"
              style={[styles.input, styles.textarea]}
              value={message}
              onChangeText={setMessage}
              multiline
              placeholder="Type your message..."
              placeholderTextColor={theme.colors.textDisabled}
            />

            <TouchableOpacity
              testID="contact-submit-btn"
              style={[styles.btn, loading && { opacity: 0.7 }]}
              onPress={submit}
              disabled={loading}
            >
              <Ionicons name="send" size={16} color={theme.colors.textInverse} />
              <Text style={styles.btnText}>{loading ? "Sending..." : "Send Message"}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  scroll: { padding: theme.spacing.lg, paddingBottom: 40 },
  header: { alignItems: "center", marginBottom: theme.spacing.lg, marginTop: theme.spacing.sm },
  iconCircle: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: theme.colors.primary,
    alignItems: "center", justifyContent: "center",
    marginBottom: 12,
  },
  title: { fontSize: 24, fontWeight: "700", color: theme.colors.primaryDark },
  sub: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 4, textAlign: "center", maxWidth: 300 },
  card: {
    backgroundColor: theme.colors.card, borderRadius: theme.radius.lg,
    padding: theme.spacing.lg, borderWidth: 1, borderColor: theme.colors.border,
  },
  label: {
    fontSize: 12, fontWeight: "600", color: theme.colors.textSecondary,
    marginTop: theme.spacing.md, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.md,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15,
    color: theme.colors.text, backgroundColor: theme.colors.bg,
  },
  textarea: { minHeight: 140, textAlignVertical: "top" },
  btn: {
    flexDirection: "row", gap: 8,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.full,
    paddingVertical: 14, marginTop: theme.spacing.lg,
    alignItems: "center", justifyContent: "center",
  },
  btnText: { color: theme.colors.textInverse, fontSize: 15, fontWeight: "700" },
});
