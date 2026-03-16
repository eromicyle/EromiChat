import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../services/api';
import colors from '../../theme/colors';
import typography from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';
import EmptyState from '../../components/common/EmptyState';

const TABS = ['All', 'Lost', 'Found'];

const LostFoundScreen = () => {
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState('All');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchItems = useCallback(async () => {
    try {
      const type = activeTab === 'All' ? '' : activeTab.toLowerCase();
      const { data } = await api.get(`/lost-found${type ? `?type=${type}` : ''}`);
      setItems(data.items || []);
    } catch (err) {
      console.error('[LostFound] fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab]);

  useEffect(() => {
    setLoading(true);
    fetchItems();
  }, [fetchItems]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchItems();
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('LostFoundDetail', { item })}
      activeOpacity={0.75}
    >
      <View style={styles.cardHeader}>
        <View style={[styles.typeBadge, item.type === 'lost' ? styles.lostBadge : styles.foundBadge]}>
          <Text style={styles.typeBadgeText}>{item.type.toUpperCase()}</Text>
        </View>
        <Text style={styles.dateText}>{formatDate(item.created_at)}</Text>
      </View>
      <Text style={styles.itemTitle}>{item.title}</Text>
      <Text style={styles.itemDescription} numberOfLines={2}>
        {item.description}
      </Text>
      <View style={styles.cardFooter}>
        <Text style={styles.locationText}>📍 {item.location || 'Campus'}</Text>
        <Text style={styles.authorText}>by {item.username || 'Anonymous'}</Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Lost & Found</Text>
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => navigation.navigate('CreateLostFound')}
        >
          <Text style={styles.createButtonText}>+ Post</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.activeTab]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* List */}
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          <EmptyState
            icon="🔍"
            title="Nothing here yet"
            subtitle="Be the first to report a lost or found item"
          />
        }
      />
    </View>
  );
};

const formatDate = (iso) => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingTop: spacing[6],
    paddingBottom: spacing[3],
  },
  headerTitle: { ...typography.h3, color: colors.textPrimary },
  createButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
  },
  createButtonText: { ...typography.label, color: colors.white },

  tabs: {
    flexDirection: 'row',
    paddingHorizontal: spacing[4],
    marginBottom: spacing[3],
    gap: spacing[2],
  },
  tab: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
  },
  activeTab: { backgroundColor: colors.primary },
  tabText: { ...typography.label, color: colors.textSecondary },
  activeTabText: { color: colors.white },

  list: { paddingHorizontal: spacing[4], paddingBottom: spacing[8] },

  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing[2] },
  typeBadge: { paddingHorizontal: spacing[2], paddingVertical: 3, borderRadius: borderRadius.sm },
  lostBadge: { backgroundColor: 'rgba(248, 113, 113, 0.15)' },
  foundBadge: { backgroundColor: 'rgba(52, 211, 153, 0.15)' },
  typeBadgeText: { ...typography.small, fontWeight: '700', letterSpacing: 0.5 },
  dateText: { ...typography.caption, color: colors.textMuted },

  itemTitle: { ...typography.bodyMedium, color: colors.textPrimary, marginBottom: spacing[1] },
  itemDescription: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing[3] },

  cardFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  locationText: { ...typography.caption, color: colors.textMuted },
  authorText: { ...typography.caption, color: colors.textMuted },
});

export default LostFoundScreen;
