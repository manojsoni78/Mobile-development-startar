import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '../../src/theme';
import { listFavs, toggleFav, FavQuote } from '../../src/favourites';
import { shareQuote } from '../../src/share';

export default function Favourites() {
  const router = useRouter();
  const [favs, setFavs] = useState<FavQuote[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    const all = await listFavs();
    setFavs(all);
    setLoading(false);
    setRefreshing(false);
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const onRefresh = () => { setRefreshing(true); load(); };

  const remove = async (q: FavQuote) => {
    await toggleFav({ id: q.id, personality_id: q.personality_id, personality_name: q.personality_name, text: q.text });
    await load();
  };

  return (
    <SafeAreaView style={styles.container} testID="favs-screen">
      <View style={styles.header}>
        <Text style={styles.title}>Favourites</Text>
        <Text style={styles.subtitle}>
          {favs.length === 0 ? 'Tap the heart on a quote to save it here.' : `${favs.length} saved quote${favs.length === 1 ? '' : 's'}`}
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: spacing.xl }} />
      ) : (
        <FlatList
          data={favs}
          keyExtractor={(q) => q.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Feather name="heart" size={40} color={colors.textSecondary} />
              <Text style={styles.empty}>No favourites yet</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              testID={`fav-item-${item.id}`}
              style={styles.card}
              activeOpacity={0.7}
              onPress={() => router.push(`/personality/${item.personality_id}`)}
            >
              <Text style={styles.quoteMark}>&ldquo;</Text>
              <Text style={styles.quoteText}>{item.text}</Text>
              <View style={styles.actions}>
                <Text style={styles.author}>— {item.personality_name}</Text>
                <View style={styles.actionBtns}>
                  <TouchableOpacity testID={`fav-share-${item.id}`} style={styles.iconBtn} onPress={() => shareQuote(item.text, item.personality_name)}>
                    <Feather name="share-2" size={16} color={colors.textSecondary} />
                  </TouchableOpacity>
                  <TouchableOpacity testID={`fav-remove-${item.id}`} style={styles.iconBtn} onPress={() => remove(item)}>
                    <Feather name="heart" size={16} color={colors.error} />
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  title: { fontFamily: fonts.heading, fontSize: 32, color: colors.textPrimary, letterSpacing: -0.5 },
  subtitle: { fontFamily: fonts.body, fontSize: 14, color: colors.textSecondary, marginTop: 4 },
  list: { padding: spacing.lg, paddingTop: spacing.sm },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md, position: 'relative', overflow: 'hidden' },
  quoteMark: { position: 'absolute', top: -20, left: 8, fontSize: 100, color: colors.primary, opacity: 0.06, fontFamily: fonts.heading },
  quoteText: { fontFamily: fonts.quote, fontSize: 19, lineHeight: 28, color: colors.textPrimary, marginBottom: spacing.md },
  actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  author: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary, flex: 1 },
  actionBtns: { flexDirection: 'row', gap: 4 },
  iconBtn: { padding: 8, borderRadius: 8 },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', marginTop: spacing.xxl, gap: 12 },
  empty: { fontFamily: fonts.body, fontSize: 15, color: colors.textSecondary },
});
