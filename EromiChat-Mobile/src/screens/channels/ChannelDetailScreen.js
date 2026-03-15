import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { postService } from '../../services/appServices';
import { joinChannel, leaveChannel, getSocket } from '../../services/socketService';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';
import PostCard from '../../components/posts/PostCard';

export default function ChannelDetailScreen({ navigation, route }) {
  const { channelId, name } = route.params;
  const [posts, setPosts]       = useState([]);
  const [page, setPage]         = useState(1);
  const [loading, setLoading]   = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing]   = useState(false);
  const [hasMore, setHasMore]   = useState(true);

  const fetchPosts = useCallback(async (pageNum = 1, append = false) => {
    try {
      const res = await postService.getByChannel(channelId, pageNum);
      const { data, pagination } = res.data;
      setPosts((prev) => append ? [...prev, ...data] : data);
      setHasMore(pageNum < pagination.totalPages);
    } catch (e) {
      console.log('Posts error:', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [channelId]);

  useEffect(() => {
    fetchPosts(1);
    joinChannel(channelId);

    // Real-time new posts
    const socket = getSocket();
    const handleNewPost = (post) => {
      setPosts((prev) => [post, ...prev]);
    };
    socket?.on('new_post', handleNewPost);

    return () => {
      leaveChannel(channelId);
      socket?.off('new_post', handleNewPost);
    };
  }, [channelId, fetchPosts]);

  const loadMore = () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const next = page + 1;
    setPage(next);
    fetchPosts(next, true);
  };

  const onRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchPosts(1);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onPress={() => navigation.navigate('PostDetail', { postId: item.id })}
            onVote={(type) => postService.vote(item.id, type)}
          />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="chatbubble-outline" size={48} color={COLORS.textTertiary} />
            <Text style={styles.emptyText}>No posts yet. Be the first!</Text>
          </View>
        }
        ListFooterComponent={loadingMore ? <ActivityIndicator color={COLORS.primary} style={{ padding: SPACING.md }} /> : null}
      />

      {/* Floating create post button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('CreatePost', { channelId, channelName: name })}
      >
        <Ionicons name="add" size={28} color={COLORS.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center:    { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list:      { padding: SPACING.md, paddingBottom: 80 },
  empty:     { alignItems: 'center', paddingTop: 80, gap: SPACING.md },
  emptyText: { color: COLORS.textTertiary, fontSize: FONTS.sizes.md },
  fab: {
    position:        'absolute',
    bottom:          SPACING.lg,
    right:           SPACING.lg,
    backgroundColor: COLORS.primary,
    width:           56,
    height:          56,
    borderRadius:    28,
    alignItems:      'center',
    justifyContent:  'center',
    elevation:       6,
    shadowColor:     '#000',
    shadowOffset:    { width: 0, height: 3 },
    shadowOpacity:   0.2,
    shadowRadius:    4,
  },
});
