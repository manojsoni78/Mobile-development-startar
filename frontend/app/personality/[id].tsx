import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '../../src/theme';
import { apiGet, Quote } from '../../src/api';
import { toggleFav, listFavs } from '../../src/favourites';
import { shareQuote } from '../../src/share';

export default function PersonalityDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<{ personality: any; quotes: Quote[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [favIds, setFavIds] = useState<Set<string>>(new Set());

  const refreshFavs = useCallback(async () => {
    const all = await listFavs();
    setFavIds(new Set(all.map(f => f.id)));
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const d = await apiGet(`/personalities/${id}/quotes`);
        setData(d);
      } catch (e) { console.warn(e); }
      finally { setLoading(false); }
      await refreshFavs();
    })();
  }, [id, refreshFavs]);

  const handleFav = async (q: Quote) => {
    await toggleFav({ id: q.id, personality_id: q.personality_id, personality_name: q.personality_name, text: q.text });
    await refreshFavs();
  };

  const handleShare = (q: Quote) => shareQuote(q.text, q.personality_name);

  return (
    <SafeAreaView style={styles.container} testID="personality-detail">
      <View style={styles.topBar}>
        <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: spacing.xl }} />
      ) : data ? (
        <FlatList
          data={data.quotes}
          keyExtractor={(q) => q.id}
          ListHeaderComponent={
            <View style={styles.header}>
              <Text style={styles.name}>{data.personality.name}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.count}>{data.quotes.length} quote{data.quotes.length === 1 ? '' : 's'}</Text>
                {!!data.personality.category && (
                  <View style={styles.catBadge}>
                    <Text style={styles.catBadgeText}>{data.personality.category}</Text>
                  </View>
                )}
              </View>
            </View>
          }
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No quotes available.</Text>}
          renderItem={({ item }) => {
            const faved = favIds.has(item.id);
            return (
              <View style={styles.quoteCard} testID={`quote-${item.id}`}>
                <Text style={styles.quoteMark}>&ldquo;</Text>
                <Text style={styles.quoteText}>{item.text}</Text>
                <View style={styles.quoteActions}>
                  <Text style={styles.attrib}>— {item.personality_name}</Text>
                  <View style={styles.actionsRight}>
                    <TouchableOpacity
                      testID={`fav-${item.id}`}
                      style={styles.iconBtn}
                      onPress={() => handleFav(item)}
                      activeOpacity={0.7}
                    >
                      <Feather name="heart" size={18} color={faved ? colors.error : colors.textSecondary} style={faved ? { } : undefined} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      testID={`share-${item.id}`}
                      style={styles.iconBtn}
                      onPress={() => handleShare(item)}
                      activeOpacity={0.7}
                    >
                      <Feather name="share-2" size={18} color={colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          }}
        />
      ) : (
        <Text style={styles.empty}>Not found</Text>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topBar: { flexDirection: 'row', paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  backBtn: { padding: 8, borderRadius: 999 },
  header: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  name: { fontFamily: fonts.heading, fontSize: 32, color: colors.textPrimary, letterSpacing: -0.5 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  count: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
  catBadge: { paddingHorizontal: 8, paddingVertical: 2, backgroundColor: '#EDEAE2', borderRadius: 6 },
  catBadgeText: { fontFamily: fonts.body, fontSize: 11, color: colors.primary },
  list: { paddingBottom: spacing.xl },
  quoteCard: {
    marginHorizontal: spacing.lg, marginBottom: spacing.md, backgroundColor: colors.surface,
    padding: spacing.lg, borderRadius: 16, borderWidth: 1, borderColor: colors.border, position: 'relative', overflow: 'hidden',
  },
  quoteMark: { position: 'absolute', top: -20, left: 8, fontSize: 120, color: colors.primary, opacity: 0.06, fontFamily: fonts.heading },
  quoteText: { fontFamily: fonts.quote, fontSize: 22, lineHeight: 32, color: colors.textPrimary, marginBottom: spacing.md },
  quoteActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  attrib: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary, flex: 1 },
  actionsRight: { flexDirection: 'row', gap: 4 },
  iconBtn: { padding: 8, borderRadius: 8 },
  empty: { textAlign: 'center', marginTop: spacing.xl, fontFamily: fonts.body, color: colors.textSecondary },
});
