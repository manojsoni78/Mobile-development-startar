import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '../../src/theme';
import { apiGet, Quote } from '../../src/api';

export default function PersonalityDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<{ personality: any; quotes: Quote[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const d = await apiGet(`/personalities/${id}/quotes`);
        setData(d);
      } catch (e) { console.warn(e); }
      finally { setLoading(false); }
    })();
  }, [id]);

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
              <Text style={styles.count}>{data.quotes.length} quote{data.quotes.length === 1 ? '' : 's'}</Text>
            </View>
          }
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No quotes available.</Text>}
          renderItem={({ item }) => (
            <View style={styles.quoteCard} testID={`quote-${item.id}`}>
              <Text style={styles.quoteMark}>&ldquo;</Text>
              <Text style={styles.quoteText}>{item.text}</Text>
              <Text style={styles.attrib}>— {item.personality_name}</Text>
            </View>
          )}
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
  count: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  list: { paddingBottom: spacing.xl },
  quoteCard: {
    marginHorizontal: spacing.lg, marginBottom: spacing.md, backgroundColor: colors.surface,
    padding: spacing.lg, borderRadius: 16, borderWidth: 1, borderColor: colors.border, position: 'relative', overflow: 'hidden',
  },
  quoteMark: { position: 'absolute', top: -20, left: 8, fontSize: 120, color: colors.primary, opacity: 0.06, fontFamily: fonts.heading },
  quoteText: { fontFamily: fonts.quote, fontSize: 22, lineHeight: 32, color: colors.textPrimary, marginBottom: spacing.md },
  attrib: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
  empty: { textAlign: 'center', marginTop: spacing.xl, fontFamily: fonts.body, color: colors.textSecondary },
});
