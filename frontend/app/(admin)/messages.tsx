import React, { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../src/theme";
import { api, formatError } from "../../src/api";

export default function AdminMessages() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/admin/messages");
      setItems(data);
    } catch (e) { Alert.alert("Error", formatError(e)); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function markRead(id: string) {
    try { await api.post(`/admin/messages/${id}/read`); load(); }
    catch (e) { Alert.alert("Failed", formatError(e)); }
  }

  const unread = items.filter((i) => !i.read).length;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Messages</Text>
        <Text style={styles.sub}>{unread} unread · {items.length} total</Text>
      </View>
      <FlatList
        testID="messages-list"
        data={items}
        keyExtractor={(it) => it.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.colors.primary} />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Ionicons name="mail-open-outline" size={42} color={theme.colors.textDisabled} />
              <Text style={styles.emptyTitle}>Inbox zero</Text>
              <Text style={styles.emptySub}>No messages from residents yet.</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <View style={[styles.card, !item.read && styles.cardUnread]}>
            <View style={styles.rowBetween}>
              <Text style={styles.subject} numberOfLines={1}>{item.subject}</Text>
              {!item.read ? <View style={styles.unreadDot} /> : null}
            </View>
            <Text style={styles.from}>
              {item.name}{item.email ? ` · ${item.email}` : ""}
            </Text>
            <Text style={styles.msg}>{item.message}</Text>
            <View style={styles.footer}>
              <Text style={styles.date}>{new Date(item.created_at).toLocaleString()}</Text>
              {!item.read ? (
                <TouchableOpacity
                  testID={`mark-read-${item.id}`}
                  style={styles.readBtn}
                  onPress={() => markRead(item.id)}
                >
                  <Text style={styles.readBtnText}>Mark Read</Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.readLabel}>Read</Text>
              )}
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
  },
  cardUnread: { borderLeftWidth: 4, borderLeftColor: theme.colors.primary },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  subject: { fontSize: 15, fontWeight: "700", color: theme.colors.text, flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.secondary },
  from: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 4 },
  msg: { fontSize: 14, color: theme.colors.text, marginTop: 8, lineHeight: 20 },
  footer: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.colors.border,
  },
  date: { fontSize: 11, color: theme.colors.textDisabled },
  readBtn: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: theme.radius.full,
  },
  readBtnText: { color: theme.colors.textInverse, fontWeight: "700", fontSize: 11 },
  readLabel: { fontSize: 11, color: theme.colors.textDisabled, fontStyle: "italic" },
});
