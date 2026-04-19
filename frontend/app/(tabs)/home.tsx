import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, TextInput, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '../../src/theme';
import { apiGet, Personality } from '../../src/api';

export default function Home() {
  const router = useRouter();
  const [items, setItems] = useState<Personality[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState<string>('All');

  const load = async () => {
    try {
      const [ps, cats] = await Promise.all([apiGet('/personalities'), apiGet('/categories')]);
      setItems(ps);
      setCategories(['All', ...cats]);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const onRefresh = () => { setRefreshing(true); load(); };

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return items.filter(p => {
      const matchCat = activeCat === 'All' || (p.category || 'General') === activeCat;
      const matchSearch = !s || p.name.toLowerCase().includes(s);
      return matchCat && matchSearch;
    });
  }, [items, search, activeCat]);

  const getInitials = (name: string) => name.split(' ').filter(Boolean).slice(0, 2).map(n => n[0]).join('').toUpperCase();

  return (
    <SafeAreaView style={styles.container} testID="home-screen">
      <View style={styles.header}>
        <Text style={styles.title}>Famous Quotes</Text>
        <Text style={styles.subtitle}>Discover wisdom from great minds</Text>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Feather name="search" size={16} color={colors.textSecondary} />
        <TextInput
          testID="search-input"
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search personalities..."
          placeholderTextColor={colors.textSecondary}
          autoCapitalize="none"
          returnKeyType="search"
        />
        {!!search && (
          <TouchableOpacity onPress={() => setSearch('')} testID="search-clear">
            <Feather name="x" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Categories */}
      {categories.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catsRow}
        >
          {categories.map(c => (
            <TouchableOpacity
              key={c}
              testID={`cat-${c}`}
              style={[styles.catChip, activeCat === c && styles.catChipActive]}
              onPress={() => setActiveCat(c)}
              activeOpacity={0.7}
            >
              <Text style={[styles.catChipText, activeCat === c && styles.catChipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: spacing.xl }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(i) => i.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {items.length === 0 ? 'No personalities yet.' : 'No results. Try another search.'}
            </Text>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              testID={`personality-${item.id}`}
              style={styles.card}
              activeOpacity={0.7}
              onPress={() => router.push(`/personality/${item.id}`)}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <View style={styles.metaRow}>
                  <Text style={styles.count}>{item.quote_count} quote{item.quote_count === 1 ? '' : 's'}</Text>
                  {!!item.category && (
                    <View style={styles.catBadge}>
                      <Text style={styles.catBadgeText}>{item.category}</Text>
                    </View>
                  )}
                </View>
              </View>
              <Feather name="chevron-right" size={20} color={colors.textSecondary} />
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
  title: { fontFamily: fonts.heading, fontSize: 36, color: colors.textPrimary, letterSpacing: -0.5 },
  subtitle: { fontFamily: fonts.body, fontSize: 14, color: colors.textSecondary, marginTop: spacing.xs },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: spacing.lg, marginTop: spacing.sm,
    paddingHorizontal: 14, height: 44,
    backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border,
  },
  searchInput: { flex: 1, fontFamily: fonts.body, fontSize: 14, color: colors.textPrimary, paddingVertical: 0 },
  catsRow: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: 8 },
  catChip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginRight: 8,
  },
  catChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catChipText: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
  catChipTextActive: { color: '#fff', fontFamily: fonts.bodyBold },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, paddingTop: spacing.xs },
  card: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 16,
    backgroundColor: colors.surface, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border, gap: 14,
  },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#EDEAE2', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.heading, fontSize: 18, color: colors.primary },
  name: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.textPrimary },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' },
  count: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
  catBadge: { paddingHorizontal: 8, paddingVertical: 2, backgroundColor: '#EDEAE2', borderRadius: 6 },
  catBadgeText: { fontFamily: fonts.body, fontSize: 11, color: colors.primary },
  empty: { textAlign: 'center', marginTop: spacing.xl, fontFamily: fonts.body, color: colors.textSecondary },
});
