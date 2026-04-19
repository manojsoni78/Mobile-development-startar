import React, { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../src/theme";
import { api, formatError } from "../src/api";

export default function BlockedSellers() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/blocks");
      setItems(data);
    } catch (e) { Alert.alert("Error", formatError(e)); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function unblock(id: string, name: string) {
    Alert.alert(`Unblock ${name}?`, "Their ads will show in your feed again.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Unblock", onPress: async () => {
          try {
            await api.delete(`/blocks/${id}`);
            load();
          } catch (e) { Alert.alert("Failed", formatError(e)); }
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity testID="back-btn" onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Blocked Sellers</Text>
        <View style={{ width: 22 }} />
      </View>
      <FlatList
        testID="blocked-list"
        data={items}
        keyExtractor={(it) => it.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.colors.primary} />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Ionicons name="checkmark-circle-outline" size={42} color={theme.colors.success} />
              <Text style={styles.emptyTitle}>No blocked sellers</Text>
              <Text style={styles.emptySub}>You haven't blocked anyone.</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={styles.avatar}>
                <Ionicons name="person" size={18} color={theme.colors.textSecondary} />
              </View>
              <Text style={styles.name}>{item.blocked_name || "User"}</Text>
            </View>
            <TouchableOpacity
              testID={`unblock-${item.blocked_user_id}`}
              style={styles.unblockBtn}
              onPress={() => unblock(item.blocked_user_id, item.blocked_name || "this user")}
            >
              <Text style={styles.unblockText}>Unblock</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.md,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  title: { fontSize: 17, fontWeight: "700", color: theme.colors.text },
  list: { padding: theme.spacing.lg, paddingBottom: 40 },
  empty: { alignItems: "center", marginTop: 60 },
  emptyTitle: { fontSize: 17, fontWeight: "700", color: theme.colors.text, marginTop: 12 },
  emptySub: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 4 },
  row: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: theme.colors.card, padding: theme.spacing.md, borderRadius: theme.radius.md,
    marginBottom: 8, borderWidth: 1, borderColor: theme.colors.border,
  },
  rowLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: theme.colors.bgAlt,
    alignItems: "center", justifyContent: "center",
  },
  name: { fontSize: 15, fontWeight: "600", color: theme.colors.text },
  unblockBtn: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: theme.radius.full,
  },
  unblockText: { color: theme.colors.textInverse, fontSize: 12, fontWeight: "700" },
});
