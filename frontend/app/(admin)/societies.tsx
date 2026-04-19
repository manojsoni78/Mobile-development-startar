import React, { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity,
  Alert, TextInput, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../src/theme";
import { api, formatError } from "../../src/api";

export default function AdminSocieties() {
  const [items, setItems] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/societies");
      setItems(data);
    } catch (e) { Alert.alert("Error", formatError(e)); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function add() {
    if (!name.trim()) {
      Alert.alert("Enter a name");
      return;
    }
    try {
      await api.post("/societies", { name: name.trim() });
      setName("");
      load();
    } catch (e) { Alert.alert("Failed", formatError(e)); }
  }

  async function remove(id: string, n: string) {
    Alert.alert(`Remove "${n}"?`, "Services using this society will remain but no new ones can select it.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove", style: "destructive", onPress: async () => {
          try { await api.delete(`/societies/${id}`); load(); }
          catch (e) { Alert.alert("Failed", formatError(e)); }
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Text style={styles.title}>Societies</Text>
          <Text style={styles.sub}>Allowed societies for new ads</Text>
        </View>

        <View style={styles.addCard}>
          <TextInput
            testID="society-name-input"
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Society name (e.g. Newtown Heights)"
            placeholderTextColor={theme.colors.textDisabled}
          />
          <TouchableOpacity
            testID="add-society-btn"
            style={styles.addBtn}
            onPress={add}
          >
            <Ionicons name="add" size={20} color={theme.colors.textInverse} />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          testID="societies-list"
          data={items}
          keyExtractor={(it) => it.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.colors.primary} />
          }
          ListEmptyComponent={!loading ? <Text style={styles.empty}>No societies yet.</Text> : null}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={styles.iconBox}>
                  <Ionicons name="business" size={18} color={theme.colors.primary} />
                </View>
                <Text style={styles.rowName}>{item.name}</Text>
              </View>
              <TouchableOpacity
                testID={`remove-society-${item.id}`}
                style={styles.removeBtn}
                onPress={() => remove(item.id, item.name)}
              >
                <Ionicons name="close" size={14} color={theme.colors.dangerText} />
              </TouchableOpacity>
            </View>
          )}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  header: { padding: theme.spacing.lg, paddingBottom: theme.spacing.sm },
  title: { fontSize: 26, fontWeight: "700", color: theme.colors.primaryDark },
  sub: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 2 },
  addCard: {
    flexDirection: "row", gap: 10, padding: theme.spacing.lg, paddingTop: 0,
  },
  input: {
    flex: 1, borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: theme.radius.md, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: theme.colors.text, backgroundColor: theme.colors.card,
  },
  addBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16, borderRadius: theme.radius.md,
    justifyContent: "center",
  },
  addBtnText: { color: theme.colors.textInverse, fontWeight: "700" },
  list: { paddingHorizontal: theme.spacing.lg, paddingBottom: 40 },
  empty: { textAlign: "center", marginTop: 40, color: theme.colors.textDisabled },
  row: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: theme.colors.card, padding: theme.spacing.md, borderRadius: theme.radius.md,
    marginBottom: 8, borderWidth: 1, borderColor: theme.colors.border,
  },
  rowLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBox: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: theme.colors.badgeShopBg,
    alignItems: "center", justifyContent: "center",
  },
  rowName: { fontSize: 15, fontWeight: "600", color: theme.colors.text },
  removeBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: theme.colors.dangerBg,
    alignItems: "center", justifyContent: "center",
  },
});
