import React, { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, Alert, ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../src/theme";
import { api, formatError } from "../../src/api";
import ServiceCard from "../../src/ServiceCard";

const STATUSES = ["approved", "suspended", "rejected"] as const;

export default function AdminAll() {
  const [status, setStatus] = useState<typeof STATUSES[number]>("approved");
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/admin/services", { params: { status } });
      setItems(data);
    } catch (e) {
      Alert.alert("Error", formatError(e));
    } finally {
      setLoading(false); setRefreshing(false);
    }
  }, [status]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function suspend(id: string) {
    try { await api.post(`/admin/services/${id}/suspend`); load(); }
    catch (e) { Alert.alert("Failed", formatError(e)); }
  }
  async function unsuspend(id: string) {
    try { await api.post(`/admin/services/${id}/unsuspend`); load(); }
    catch (e) { Alert.alert("Failed", formatError(e)); }
  }
  async function del(id: string) {
    Alert.alert("Delete this ad?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive", onPress: async () => {
          try { await api.delete(`/admin/services/${id}`); load(); }
          catch (e) { Alert.alert("Failed", formatError(e)); }
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>All Services</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        {STATUSES.map((s) => (
          <TouchableOpacity
            key={s}
            testID={`status-tab-${s}`}
            style={[styles.tab, status === s && styles.tabActive]}
            onPress={() => setStatus(s)}
          >
            <Text style={[styles.tabText, status === s && styles.tabTextActive]}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        testID={`${status}-list`}
        data={items}
        keyExtractor={(it) => it.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.colors.primary} />
        }
        ListEmptyComponent={!loading ? <Text style={styles.empty}>No {status} services.</Text> : null}
        renderItem={({ item }) => (
          <ServiceCard
            service={item}
            trailing={
              <View style={styles.row}>
                {status === "approved" ? (
                  <TouchableOpacity
                    testID={`suspend-${item.id}`}
                    style={[styles.btn, { backgroundColor: theme.colors.warning }]}
                    onPress={() => suspend(item.id)}
                  >
                    <Ionicons name="pause" size={14} color={theme.colors.textInverse} />
                    <Text style={styles.btnText}>Suspend</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    testID={`unsuspend-${item.id}`}
                    style={[styles.btn, { backgroundColor: theme.colors.success }]}
                    onPress={() => unsuspend(item.id)}
                  >
                    <Ionicons name="play" size={14} color={theme.colors.textInverse} />
                    <Text style={styles.btnText}>Reinstate</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  testID={`delete-${item.id}`}
                  style={[styles.btn, { backgroundColor: theme.colors.error }]}
                  onPress={() => del(item.id)}
                >
                  <Ionicons name="trash" size={14} color={theme.colors.textInverse} />
                  <Text style={styles.btnText}>Delete</Text>
                </TouchableOpacity>
              </View>
            }
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  header: { padding: theme.spacing.lg, paddingBottom: theme.spacing.sm },
  title: { fontSize: 26, fontWeight: "700", color: theme.colors.primaryDark },
  tabs: { paddingHorizontal: theme.spacing.lg, gap: 8, paddingBottom: 8 },
  tab: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: theme.radius.full,
    backgroundColor: theme.colors.card, borderWidth: 1, borderColor: theme.colors.border,
    marginRight: 8,
  },
  tabActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  tabText: { fontSize: 12, color: theme.colors.textSecondary, fontWeight: "600" },
  tabTextActive: { color: theme.colors.textInverse },
  list: { padding: theme.spacing.lg, paddingBottom: 40 },
  empty: { textAlign: "center", marginTop: 40, color: theme.colors.textDisabled },
  row: {
    flexDirection: "row", gap: 8, marginTop: 12, paddingTop: 12,
    borderTopWidth: 1, borderTopColor: theme.colors.border,
  },
  btn: {
    flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center",
    paddingVertical: 10, borderRadius: theme.radius.full,
  },
  btnText: { color: theme.colors.textInverse, fontWeight: "700", fontSize: 13 },
});
