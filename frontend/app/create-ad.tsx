import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert, Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { theme } from "../src/theme";
import { api, formatError } from "../src/api";
import { useAuth } from "../src/auth";

type Product = { name: string; price: string; size: string; min_units: string };

const PAYMENT_OPTIONS = ["COD", "Shop Visit", "QR Code"] as const;

export default function CreateAd() {
  const router = useRouter();
  const { user } = useAuth();

  const [societies, setSocieties] = useState<any[]>([]);
  const [residentName, setResidentName] = useState(user?.name || "");
  const [enterprise, setEnterprise] = useState("");
  const [mobile, setMobile] = useState("");
  const [description, setDescription] = useState("");
  const [society, setSociety] = useState("");
  const [mediaBase64, setMediaBase64] = useState("");
  const [mediaType, setMediaType] = useState<"image" | "video" | "none">("none");
  const [qrBase64, setQrBase64] = useState("");
  const [products, setProducts] = useState<Product[]>([{ name: "", price: "", size: "", min_units: "" }]);
  const [payments, setPayments] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/societies");
        setSocieties(data);
        if (data.length > 0) setSociety(data[0].name);
      } catch {}
    })();
  }, []);

  async function pickMedia(kind: "image" | "video") {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission needed", "Please allow access to your photos.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: kind === "video" ? ImagePicker.MediaTypeOptions.Videos : ImagePicker.MediaTypeOptions.Images,
      base64: kind === "image",
      quality: 0.6,
      videoMaxDuration: 5,
      allowsEditing: false,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    if (kind === "image") {
      if (!asset.base64) {
        Alert.alert("Error", "Could not read image");
        return;
      }
      setMediaBase64(`data:image/jpeg;base64,${asset.base64}`);
      setMediaType("image");
    } else {
      // Fetch video as base64
      try {
        const fr = await fetch(asset.uri);
        const blob = await fr.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
          setMediaBase64(String(reader.result));
          setMediaType("video");
        };
        reader.readAsDataURL(blob);
      } catch {
        Alert.alert("Error", "Could not read video");
      }
    }
  }

  async function pickQr() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      base64: true, quality: 0.6,
    });
    if (res.canceled || !res.assets?.[0]?.base64) return;
    setQrBase64(`data:image/jpeg;base64,${res.assets[0].base64}`);
  }

  function togglePayment(t: string) {
    setPayments((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));
  }

  function updateProduct(i: number, field: keyof Product, val: string) {
    setProducts((arr) => arr.map((p, idx) => (idx === i ? { ...p, [field]: val } : p)));
  }

  function addProduct() {
    setProducts((p) => [...p, { name: "", price: "", size: "", min_units: "" }]);
  }

  function removeProduct(i: number) {
    setProducts((arr) => arr.filter((_, idx) => idx !== i));
  }

  async function submit() {
    if (!residentName || !enterprise || !mobile || !description || !society) {
      Alert.alert("Missing info", "Please fill all required fields.");
      return;
    }
    if (payments.length === 0) {
      Alert.alert("Payment terms", "Select at least one payment option.");
      return;
    }
    if (payments.includes("QR Code") && !qrBase64 && !mediaBase64) {
      Alert.alert("QR Code required", "Upload a QR image or include it in your media.");
      return;
    }
    const cleaned = products
      .filter((p) => p.name.trim())
      .map((p) => ({
        name: p.name.trim(),
        price: parseFloat(p.price) || 0,
        size: p.size.trim(),
        min_units: p.min_units.trim(),
      }));

    setLoading(true);
    try {
      await api.post("/services", {
        resident_name: residentName,
        enterprise_name: enterprise,
        mobile,
        description,
        society,
        media_base64: mediaBase64,
        media_type: mediaType,
        products: cleaned,
        payment_terms: payments,
        qr_code_base64: qrBase64,
      });
      Alert.alert(
        "Submitted!",
        "Your ad is pending admin approval. It'll appear in the feed once approved.",
        [{ text: "OK", onPress: () => router.back() }]
      );
    } catch (e) {
      Alert.alert("Failed", formatError(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity testID="close-create-ad" onPress={() => router.back()}>
          <Ionicons name="close" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Service Ad</Text>
        <View style={{ width: 24 }} />
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Section title="Basic Info">
            <Label text="Your Name *" />
            <TextInput
              testID="ad-name-input"
              style={styles.input} value={residentName} onChangeText={setResidentName}
              placeholder="Your full name" placeholderTextColor={theme.colors.textDisabled}
            />
            <Label text="Enterprise / Shop Name *" />
            <TextInput
              testID="ad-enterprise-input"
              style={styles.input} value={enterprise} onChangeText={setEnterprise}
              placeholder="e.g. Anita's Home Bakery" placeholderTextColor={theme.colors.textDisabled}
            />
            <Label text="Mobile Number *" />
            <TextInput
              testID="ad-mobile-input"
              style={styles.input} value={mobile} onChangeText={setMobile}
              keyboardType="phone-pad" placeholder="10-digit phone"
              placeholderTextColor={theme.colors.textDisabled}
            />
            <Label text="Society *" />
            <View style={styles.societyRow}>
              {societies.map((s) => (
                <TouchableOpacity
                  key={s.id}
                  testID={`ad-society-${s.name}`}
                  style={[styles.societyChip, society === s.name && styles.societyChipActive]}
                  onPress={() => setSociety(s.name)}
                >
                  <Text style={[styles.societyChipText, society === s.name && styles.societyChipTextActive]}>
                    {s.name}
                  </Text>
                </TouchableOpacity>
              ))}
              {societies.length === 0 ? (
                <Text style={styles.muted}>No societies added yet. Admin must add one first.</Text>
              ) : null}
            </View>
            <Label text="Description *" />
            <TextInput
              testID="ad-desc-input"
              style={[styles.input, styles.textarea]} value={description} onChangeText={setDescription}
              multiline placeholder="Tell neighbours what you offer..."
              placeholderTextColor={theme.colors.textDisabled}
            />
          </Section>

          <Section title="Media (photo or 5-sec video)">
            {mediaBase64 ? (
              <View style={styles.preview}>
                {mediaType === "image" ? (
                  <Image source={{ uri: mediaBase64 }} style={styles.previewImg} />
                ) : (
                  <View style={[styles.previewImg, styles.videoPlaceholder]}>
                    <Ionicons name="videocam" size={32} color={theme.colors.primary} />
                    <Text style={styles.videoPlaceholderText}>Video attached</Text>
                  </View>
                )}
                <TouchableOpacity
                  testID="remove-media-btn"
                  style={styles.removeMedia}
                  onPress={() => { setMediaBase64(""); setMediaType("none"); }}
                >
                  <Ionicons name="close" size={16} color={theme.colors.textInverse} />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.mediaRow}>
                <TouchableOpacity
                  testID="pick-image-btn"
                  style={styles.mediaBtn}
                  onPress={() => pickMedia("image")}
                >
                  <Ionicons name="image-outline" size={28} color={theme.colors.primary} />
                  <Text style={styles.mediaBtnText}>Add Photo</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  testID="pick-video-btn"
                  style={styles.mediaBtn}
                  onPress={() => pickMedia("video")}
                >
                  <Ionicons name="videocam-outline" size={28} color={theme.colors.primary} />
                  <Text style={styles.mediaBtnText}>Add Video (5s)</Text>
                </TouchableOpacity>
              </View>
            )}
          </Section>

          <Section title="Products / Pricing">
            {products.map((p, i) => (
              <View key={i} style={styles.productBox}>
                <View style={styles.productBoxHeader}>
                  <Text style={styles.productTitle}>Item {i + 1}</Text>
                  {products.length > 1 ? (
                    <TouchableOpacity
                      testID={`remove-product-${i}`}
                      onPress={() => removeProduct(i)}
                    >
                      <Ionicons name="trash-outline" size={18} color={theme.colors.dangerText} />
                    </TouchableOpacity>
                  ) : null}
                </View>
                <TextInput
                  testID={`product-name-${i}`}
                  style={styles.input} value={p.name}
                  onChangeText={(v) => updateProduct(i, "name", v)}
                  placeholder="Item name (e.g. Chocolate cake)"
                  placeholderTextColor={theme.colors.textDisabled}
                />
                <View style={styles.row2}>
                  <TextInput
                    testID={`product-price-${i}`}
                    style={[styles.input, { flex: 1 }]} value={p.price}
                    onChangeText={(v) => updateProduct(i, "price", v)}
                    keyboardType="numeric"
                    placeholder="Price (₹)" placeholderTextColor={theme.colors.textDisabled}
                  />
                  <TextInput
                    testID={`product-size-${i}`}
                    style={[styles.input, { flex: 1 }]} value={p.size}
                    onChangeText={(v) => updateProduct(i, "size", v)}
                    placeholder="Size (500g, 1L)"
                    placeholderTextColor={theme.colors.textDisabled}
                  />
                </View>
                <TextInput
                  testID={`product-min-${i}`}
                  style={styles.input} value={p.min_units}
                  onChangeText={(v) => updateProduct(i, "min_units", v)}
                  placeholder="Min order (e.g. 6 pcs)"
                  placeholderTextColor={theme.colors.textDisabled}
                />
              </View>
            ))}
            <TouchableOpacity
              testID="add-product-btn"
              style={styles.addProductBtn}
              onPress={addProduct}
            >
              <Ionicons name="add-circle-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.addProductText}>Add another item</Text>
            </TouchableOpacity>
          </Section>

          <Section title="Payment Terms *">
            <View style={styles.paymentRow}>
              {PAYMENT_OPTIONS.map((opt) => {
                const active = payments.includes(opt);
                return (
                  <TouchableOpacity
                    key={opt}
                    testID={`payment-${opt}`}
                    style={[styles.paymentChip, active && styles.paymentChipActive]}
                    onPress={() => togglePayment(opt)}
                  >
                    <Ionicons
                      name={active ? "checkbox" : "square-outline"}
                      size={16}
                      color={active ? theme.colors.primary : theme.colors.textSecondary}
                    />
                    <Text style={[styles.paymentText, active && styles.paymentTextActive]}>{opt}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {payments.includes("QR Code") ? (
              <View style={styles.qrSection}>
                <Text style={styles.qrHint}>
                  Upload a QR code image (or include it in your media photo).
                </Text>
                {qrBase64 ? (
                  <View style={styles.qrPreviewWrap}>
                    <Image source={{ uri: qrBase64 }} style={styles.qrPreview} />
                    <TouchableOpacity
                      testID="remove-qr-btn"
                      style={styles.removeQr}
                      onPress={() => setQrBase64("")}
                    >
                      <Text style={styles.removeQrText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    testID="pick-qr-btn"
                    style={styles.qrPickBtn}
                    onPress={pickQr}
                  >
                    <Ionicons name="qr-code-outline" size={20} color={theme.colors.primary} />
                    <Text style={styles.qrPickText}>Upload QR Image</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : null}
          </Section>

          <TouchableOpacity
            testID="submit-ad-btn"
            style={[styles.submitBtn, loading && { opacity: 0.7 }]}
            onPress={submit}
            disabled={loading}
          >
            <Text style={styles.submitBtnText}>{loading ? "Submitting..." : "Submit for Approval"}</Text>
          </TouchableOpacity>
          <Text style={styles.footerNote}>Your ad needs admin approval before showing in the feed.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}
function Label({ text }: { text: string }) {
  return <Text style={styles.label}>{text}</Text>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.md,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  headerTitle: { fontSize: 17, fontWeight: "700", color: theme.colors.text },
  scroll: { padding: theme.spacing.lg, paddingBottom: 60 },
  section: { marginBottom: theme.spacing.lg },
  sectionTitle: { fontSize: 14, fontWeight: "700", color: theme.colors.primaryDark, marginBottom: 12, textTransform: "uppercase", letterSpacing: 0.5 },
  label: { fontSize: 12, fontWeight: "600", color: theme.colors.textSecondary, marginTop: 10, marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.md,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15,
    color: theme.colors.text, backgroundColor: theme.colors.card,
  },
  textarea: { minHeight: 90, textAlignVertical: "top" },
  row2: { flexDirection: "row", gap: 10, marginTop: 8 },
  societyRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  societyChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: theme.radius.full,
    backgroundColor: theme.colors.card, borderWidth: 1, borderColor: theme.colors.border,
  },
  societyChipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  societyChipText: { fontSize: 12, color: theme.colors.textSecondary, fontWeight: "600" },
  societyChipTextActive: { color: theme.colors.textInverse },
  muted: { fontSize: 12, color: theme.colors.textDisabled, fontStyle: "italic" },

  mediaRow: { flexDirection: "row", gap: 10 },
  mediaBtn: {
    flex: 1, alignItems: "center", justifyContent: "center",
    padding: theme.spacing.lg, borderWidth: 2, borderStyle: "dashed",
    borderColor: theme.colors.primary, borderRadius: theme.radius.md,
    backgroundColor: theme.colors.card, gap: 6,
  },
  mediaBtnText: { fontSize: 12, fontWeight: "600", color: theme.colors.primary },
  preview: { position: "relative" },
  previewImg: { width: "100%", height: 180, borderRadius: theme.radius.md, backgroundColor: theme.colors.bgAlt },
  videoPlaceholder: { alignItems: "center", justifyContent: "center", gap: 6 },
  videoPlaceholderText: { color: theme.colors.primary, fontWeight: "700" },
  removeMedia: {
    position: "absolute", top: 8, right: 8,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center",
  },

  productBox: {
    backgroundColor: theme.colors.card, padding: theme.spacing.md,
    borderRadius: theme.radius.md, borderWidth: 1, borderColor: theme.colors.border,
    marginBottom: 10, gap: 8,
  },
  productBoxHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  productTitle: { fontSize: 13, fontWeight: "700", color: theme.colors.primaryDark },
  addProductBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    alignSelf: "flex-start", paddingVertical: 8, paddingHorizontal: 12,
    borderRadius: theme.radius.full, backgroundColor: theme.colors.badgeShopBg,
  },
  addProductText: { color: theme.colors.primary, fontWeight: "700", fontSize: 13 },

  paymentRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  paymentChip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: theme.radius.full, borderWidth: 1, borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  paymentChipActive: { borderColor: theme.colors.primary, backgroundColor: theme.colors.badgeShopBg },
  paymentText: { fontSize: 13, color: theme.colors.textSecondary, fontWeight: "600" },
  paymentTextActive: { color: theme.colors.primary },

  qrSection: { marginTop: 12 },
  qrHint: { fontSize: 12, color: theme.colors.textSecondary, marginBottom: 8 },
  qrPickBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    padding: 14, borderWidth: 2, borderStyle: "dashed",
    borderColor: theme.colors.primary, borderRadius: theme.radius.md,
    backgroundColor: theme.colors.card, justifyContent: "center",
  },
  qrPickText: { color: theme.colors.primary, fontWeight: "700" },
  qrPreviewWrap: { flexDirection: "row", alignItems: "center", gap: 12 },
  qrPreview: { width: 80, height: 80, borderRadius: theme.radius.sm },
  removeQr: {
    paddingHorizontal: 12, paddingVertical: 6,
    backgroundColor: theme.colors.dangerBg, borderRadius: theme.radius.full,
  },
  removeQrText: { color: theme.colors.dangerText, fontWeight: "700", fontSize: 12 },

  submitBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.full, paddingVertical: 14,
    alignItems: "center", marginTop: theme.spacing.sm,
  },
  submitBtnText: { color: theme.colors.textInverse, fontSize: 15, fontWeight: "700" },
  footerNote: {
    textAlign: "center", fontSize: 12, color: theme.colors.textSecondary,
    marginTop: 10,
  },
});
