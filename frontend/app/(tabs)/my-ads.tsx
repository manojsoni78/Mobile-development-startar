import React, { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../src/theme";
import { api, formatError } from "../../src/api";
import ServiceCard from "../../src/ServiceCard";

const STATUS_COLORS: Record<string, string> = {
  pending: theme.colors.warning,
  approved: theme.colors.success,
  rejected: theme.colors.error,
  suspended: theme.colors.error,
};

export default function MyAds() {
  const router = useRouter();
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/services/mine");
      setServices(data);
    } catch (e) {
      Alert.alert("Error", formatError(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function deleteAd(id: string) {
    Alert.alert("Delete ad?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive", onPress: async () => {
          try {
            await api.delete(`/services/${id}`);
            load();
          } catch (e) { Alert.alert("Failed", formatError(e)); }
        }
      }
    ]);
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>My Ads</Text>
          <Text style={styles.sub}>Manage your posted services</Text>
        </View>
        <TouchableOpacity
          testID="my-ads-create-btn"
          style={styles.headerBtn}
          onPress={() => router.push("/create-ad")}
        >
          <Ionicons name="add" size={22} color={theme.colors.textInverse} />
        </TouchableOpacity>
      </View>

      <FlatList
        testID="my-ads-list"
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
              <Ionicons name="albums-outline" size={48} color={theme.colors.textDisabled} />
              <Text style={styles.emptyTitle}>No ads yet</Text>
              <Text style={styles.emptySub}>Create your first service ad.</Text>
              <TouchableOpacity
                testID="empty-my-create-btn"
                style={styles.emptyBtn}
                onPress={() => router.push("/create-ad")}
              >
                <Text style={styles.emptyBtnText}>Post an Ad</Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <ServiceCard
            service={item}
            trailing={
              <View style={styles.row}>
                <View style={[styles.status, { backgroundColor: STATUS_COLORS[item.status] + "22" }]}>
                  <View style={[styles.dot, { backgroundColor: STATUS_COLORS[item.status] }]} />
                  <Text style={[styles.statusText, { color: STATUS_COLORS[item.status] }]}>
                    {item.status?.toUpperCase()}
                  </Text>
                </View>
                <TouchableOpacity
                  testID={`delete-mine-${item.id}`}
                  style={styles.deleteBtn}
                  onPress={() => deleteAd(item.id)}
                >
                  <Ionicons name="trash-outline" size={16} color={theme.colors.dangerText} />
                  <Text style={styles.deleteText}>Delete</Text>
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
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.md,
  },
  title: { fontSize: 26, fontWeight: "700", color: theme.colors.primaryDark, letterSpacing: -0.5 },
  sub: { fontSize: 13, color: theme.colors.textSecondary },
  headerBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: theme.colors.primary,
    alignItems: "center", justifyContent: "center",
  },
  list: { padding: theme.spacing.lg, paddingBottom: 40 },
  empty: { alignItems: "center", padding: theme.spacing.xl, marginTop: 40 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: theme.colors.text, marginTop: 12 },
  emptySub: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 4 },
  emptyBtn: { marginTop: 16, backgroundColor: theme.colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: theme.radius.full },
  emptyBtnText: { color: theme.colors.textInverse, fontWeight: "700" },
  row: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.colors.border,
  },
  status: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: theme.radius.full,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: "700", letterSpacing: 0.3 },
  deleteBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: theme.colors.dangerBg,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: theme.radius.full,
  },
  deleteText: { fontSize: 12, fontWeight: "700", color: theme.colors.dangerText },
});
