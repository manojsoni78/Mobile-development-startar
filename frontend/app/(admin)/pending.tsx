import React, { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../src/theme";
import { api, formatError } from "../../src/api";
import ServiceCard from "../../src/ServiceCard";

export default function AdminPending() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/admin/services", { params: { status: "pending" } });
      setItems(data);
    } catch (e) {
      Alert.alert("Error", formatError(e));
    } finally {
      setLoading(false); setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function approve(id: string) {
    try {
      await api.post(`/admin/services/${id}/approve`);
      load();
    } catch (e) { Alert.alert("Failed", formatError(e)); }
  }

  async function reject(id: string) {
    Alert.alert("Reject this ad?", "The resident can resubmit.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reject", style: "destructive", onPress: async () => {
          try {
            await api.post(`/admin/services/${id}/reject`);
            load();
          } catch (e) { Alert.alert("Failed", formatError(e)); }
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Pending Approvals</Text>
        <Text style={styles.sub}>{items.length} ad{items.length !== 1 ? "s" : ""} waiting</Text>
      </View>

      <FlatList
        testID="pending-list"
        data={items}
        keyExtractor={(it) => it.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.colors.primary} />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Ionicons name="checkmark-done-outline" size={48} color={theme.colors.success} />
              <Text style={styles.emptyTitle}>All caught up!</Text>
              <Text style={styles.emptySub}>No ads pending approval.</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <ServiceCard
            service={item}
            trailing={
              <View style={styles.row}>
                <TouchableOpacity
                  testID={`approve-${item.id}`}
                  style={[styles.btn, { backgroundColor: theme.colors.success }]}
                  onPress={() => approve(item.id)}
                >
                  <Ionicons name="checkmark" size={14} color={theme.colors.textInverse} />
                  <Text style={styles.btnText}>Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  testID={`reject-${item.id}`}
                  style={[styles.btn, { backgroundColor: theme.colors.error }]}
                  onPress={() => reject(item.id)}
                >
                  <Ionicons name="close" size={14} color={theme.colors.textInverse} />
                  <Text style={styles.btnText}>Reject</Text>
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
  sub: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 2 },
  list: { padding: theme.spacing.lg, paddingBottom: 40 },
  empty: { alignItems: "center", padding: theme.spacing.xl, marginTop: 40 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: theme.colors.text, marginTop: 12 },
  emptySub: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 4 },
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
