import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity,
  Alert, Modal, TextInput, Linking, ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../src/theme";
import { api, formatError } from "../../src/api";
import ServiceCard from "../../src/ServiceCard";

export default function Home() {
  const router = useRouter();
  const [services, setServices] = useState<any[]>([]);
  const [societies, setSocieties] = useState<any[]>([]);
  const [filter, setFilter] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [reportFor, setReportFor] = useState<any | null>(null);
  const [reportText, setReportText] = useState("");

  const load = useCallback(async () => {
    try {
      const [{ data: svc }, { data: soc }] = await Promise.all([
        api.get("/services", { params: filter ? { society: filter } : {} }),
        api.get("/societies"),
      ]);
      setServices(svc);
      setSocieties(soc);
    } catch (e) {
      Alert.alert("Error", formatError(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function submitReport() {
    if (!reportFor) return;
    if (!reportText.trim()) {
      Alert.alert("Reason required", "Please describe the issue.");
      return;
    }
    try {
      await api.post("/reports", { service_id: reportFor.id, reason: reportText.trim() });
      setReportFor(null);
      setReportText("");
      Alert.alert("Reported", "Thanks, admin will review this shop.");
    } catch (e) {
      Alert.alert("Failed", formatError(e));
    }
  }

  function blockSeller(item: any) {
    Alert.alert(
      `Block ${item.enterprise_name}?`,
      "You won't see any ads from this seller anymore. You can unblock later from Profile → Blocked sellers.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Block", style: "destructive", onPress: async () => {
            try {
              await api.post("/blocks", { user_id: item.user_id });
              load();
            } catch (e) {
              Alert.alert("Failed", formatError(e));
            }
          },
        },
      ]
    );
  }

  function callNumber(mobile: string) {
    const url = `tel:${mobile}`;
    Linking.openURL(url).catch(() => Alert.alert("Dialer unavailable"));
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>NewTown</Text>
          <Text style={styles.sub}>Colony Connect · Business directory</Text>
        </View>
        <TouchableOpacity
          testID="header-create-ad-btn"
          style={styles.headerBtn}
          onPress={() => router.push("/create-ad")}
        >
          <Ionicons name="add" size={22} color={theme.colors.textInverse} />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        <TouchableOpacity
          testID="filter-all-chip"
          style={[styles.chip, !filter && styles.chipActive]}
          onPress={() => setFilter("")}
        >
          <Text style={[styles.chipText, !filter && styles.chipTextActive]}>All Societies</Text>
        </TouchableOpacity>
        {societies.map((s) => (
          <TouchableOpacity
            key={s.id}
            testID={`filter-${s.name}`}
            style={[styles.chip, filter === s.name && styles.chipActive]}
            onPress={() => setFilter(s.name)}
          >
            <Text style={[styles.chipText, filter === s.name && styles.chipTextActive]}>{s.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        testID="services-list"
        data={services}
        keyExtractor={(it) => it.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); load(); }}
            tintColor={theme.colors.primary}
          />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Ionicons name="storefront-outline" size={48} color={theme.colors.textDisabled} />
              <Text style={styles.emptyTitle}>No services yet</Text>
              <Text style={styles.emptySub}>Be the first to post an ad in your society.</Text>
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => router.push("/create-ad")}
                testID="empty-create-ad-btn"
              >
                <Text style={styles.emptyBtnText}>Create Ad</Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <ServiceCard
            service={item}
            onCall={() => callNumber(item.mobile)}
            onReport={() => setReportFor(item)}
            onBlock={() => blockSeller(item)}
          />
        )}
      />

      <TouchableOpacity
        testID="fab-create-ad"
        style={styles.fab}
        onPress={() => router.push("/create-ad")}
      >
        <Ionicons name="add" size={28} color={theme.colors.textInverse} />
      </TouchableOpacity>

      <Modal visible={!!reportFor} transparent animationType="slide" onRequestClose={() => setReportFor(null)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Report this shop</Text>
            <Text style={styles.modalSub}>{reportFor?.enterprise_name}</Text>
            <TextInput
              testID="report-reason-input"
              style={styles.modalInput}
              multiline
              placeholder="What's wrong? (e.g. not responding, wrong info)"
              placeholderTextColor={theme.colors.textDisabled}
              value={reportText}
              onChangeText={setReportText}
            />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: theme.colors.bgAlt }]}
                onPress={() => { setReportFor(null); setReportText(""); }}
              >
                <Text style={{ color: theme.colors.text, fontWeight: "700" }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="submit-report-btn"
                style={[styles.modalBtn, { backgroundColor: theme.colors.secondary }]}
                onPress={submitReport}
              >
                <Text style={{ color: theme.colors.textInverse, fontWeight: "700" }}>Submit Report</Text>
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
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.md,
  },
  brand: { fontSize: 26, fontWeight: "700", color: theme.colors.primaryDark, letterSpacing: -0.5 },
  sub: { fontSize: 13, color: theme.colors.textSecondary },
  headerBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: theme.colors.primary,
    alignItems: "center", justifyContent: "center",
  },
  chipRow: { paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.sm, gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: theme.radius.full,
    backgroundColor: theme.colors.card, borderWidth: 1, borderColor: theme.colors.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  chipText: { fontSize: 12, color: theme.colors.textSecondary, fontWeight: "600" },
  chipTextActive: { color: theme.colors.textInverse },
  list: { padding: theme.spacing.lg, paddingBottom: 100 },
  empty: { alignItems: "center", padding: theme.spacing.xl, marginTop: 40 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: theme.colors.text, marginTop: 12 },
  emptySub: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 4, textAlign: "center" },
  emptyBtn: { marginTop: 16, backgroundColor: theme.colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: theme.radius.full },
  emptyBtnText: { color: theme.colors.textInverse, fontWeight: "700" },
  fab: {
    position: "absolute", right: 20, bottom: 20,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: theme.colors.secondary,
    alignItems: "center", justifyContent: "center",
    shadowColor: theme.colors.secondary, shadowOpacity: 0.3,
    shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 5,
  },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: theme.colors.card, padding: theme.spacing.lg, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  modalTitle: { fontSize: 20, fontWeight: "700", color: theme.colors.text },
  modalSub: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 2, marginBottom: 16 },
  modalInput: {
    borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.md,
    padding: 12, minHeight: 90, textAlignVertical: "top",
    color: theme.colors.text, backgroundColor: theme.colors.bg,
    marginBottom: 16,
  },
  modalBtn: {
    flex: 1, paddingVertical: 12, borderRadius: theme.radius.full, alignItems: "center",
  },
});
