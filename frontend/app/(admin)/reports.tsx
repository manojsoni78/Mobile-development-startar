import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, RefreshControl, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../src/theme";
import { api, formatError } from "../../src/api";

export default function AdminReports() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/admin/reports");
      setItems(data);
    } catch (e) { Alert.alert("Error", formatError(e)); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Reports</Text>
        <Text style={styles.sub}>{items.length} total report{items.length !== 1 ? "s" : ""}</Text>
      </View>
      <FlatList
        testID="reports-list"
        data={items}
        keyExtractor={(it) => it.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.colors.primary} />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Ionicons name="shield-checkmark-outline" size={42} color={theme.colors.success} />
              <Text style={styles.emptyTitle}>No reports</Text>
              <Text style={styles.emptySub}>Community is running smoothly.</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.shopName} numberOfLines={1}>{item.service_name || "Unknown shop"}</Text>
              <Ionicons name="flag" size={16} color={theme.colors.dangerText} />
            </View>
            <Text style={styles.reason}>{item.reason}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.meta}>Reporter: {item.reporter_email}</Text>
              <Text style={styles.meta}>{new Date(item.created_at).toLocaleDateString()}</Text>
            </View>
          </View>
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
  empty: { alignItems: "center", marginTop: 60 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: theme.colors.text, marginTop: 12 },
  emptySub: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 4 },
  card: {
    backgroundColor: theme.colors.card, borderRadius: theme.radius.md,
    padding: theme.spacing.md, marginBottom: 10,
    borderWidth: 1, borderColor: theme.colors.border,
    borderLeftWidth: 4, borderLeftColor: theme.colors.dangerText,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  shopName: { fontSize: 15, fontWeight: "700", color: theme.colors.text, flex: 1 },
  reason: { fontSize: 13, color: theme.colors.text, marginTop: 6, lineHeight: 18 },
  metaRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 10 },
  meta: { fontSize: 11, color: theme.colors.textDisabled },
});
