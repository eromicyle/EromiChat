import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../services/api';
import colors from '../../theme/colors';
import typography from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';
import EmptyState from '../../components/common/EmptyState';
import useDebounce from '../../hooks/useDebounce';

const StudyPartnerScreen = () => {
  const navigation = useNavigation();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);

  const fetchPosts = useCallback(async () => {
    try {
      const query = debouncedSearch ? `?q=${encodeURIComponent(debouncedSearch)}` : '';
      const { data } = await api.get(`/study-partners${query}`);
      setPosts(data.posts || []);
    } catch (err) {
      console.error('[StudyPartner] fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    setLoading(true);
    fetchPosts();
  }, [fetchPosts]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPosts();
  };

  const renderPost = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('StudyPartnerDetail', { post: item })}
      activeOpacity={0.75}
    >
      <View style={styles.cardHeader}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{item.username?.[0]?.toUpperCase() || '?'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.username}>{item.username}</Text>
          <Text style={styles.timeAgo}>{formatRelative(item.created_at)}</Text>
        </View>
        <View style={styles.commentBadge}>
          <Text style={styles.commentCount}>💬 {item.comment_count || 0}</Text>
        </View>
      </View>

      <Text style={styles.postContent}>{item.content}</Text>

      {item.course && (
        <View style={styles.courseTag}>
          <Text style={styles.courseTagText}>📚 {item.course}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Study Partners</Text>
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => navigation.navigate('CreateStudyPartner')}
        >
          <Text style={styles.createButtonText}>+ Post</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by subject, course..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* List */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderPost}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
          ListEmptyComponent={
            <EmptyState
              icon="📖"
              title="No posts yet"
              subtitle="Looking for a study partner? Post it here"
            />
          }
        />
      )}
    </View>
  );
};

const formatRelative = (iso) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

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

  searchContainer: { paddingHorizontal: spacing[4], marginBottom: spacing[3] },
  searchInput: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    ...typography.body,
    color: colors.textPrimary,
  },

  list: { paddingHorizontal: spacing[4], paddingBottom: spacing[8] },

  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing[3], gap: spacing[3] },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryDark,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { ...typography.bodyMedium, color: colors.white },
  username: { ...typography.label, color: colors.textPrimary },
  timeAgo: { ...typography.caption, color: colors.textMuted },
  commentBadge: { backgroundColor: colors.surface, paddingHorizontal: spacing[2], paddingVertical: 3, borderRadius: borderRadius.sm },
  commentCount: { ...typography.caption, color: colors.textSecondary },

  postContent: { ...typography.body, color: colors.textPrimary, marginBottom: spacing[3] },

  courseTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(244, 114, 182, 0.12)',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
  },
  courseTagText: { ...typography.caption, color: colors.channelStudy },
});

export default StudyPartnerScreen;
