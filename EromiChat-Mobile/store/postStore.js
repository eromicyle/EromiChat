/**
 * postStore.js  (REWRITTEN)
 *
 * PROBLEMS in the old file:
 *  1. API routes were wrong: '/posts?channel_id=...' → correct is '/posts/channel/:channelId'
 *     '/posts/create'  → correct is POST '/posts'
 *     '/posts/vote'    → correct is POST '/posts/:postId/vote'
 *     '/posts/comment' → correct is POST '/posts/:postId/comments'
 *
 *  2. vote() passed { value: 1/-1 } but backend expects { vote_type: 'up'|'down' }
 *
 *  3. No pagination support — only one page of posts was ever fetched.
 *
 *  4. No error handling on createPost / vote / addComment.
 *
 * This store is now an OPTIONAL supplement to ChannelDetailScreen's
 * local state. ChannelDetailScreen and PostDetailScreen both work without it.
 * Use it if you want shared post state across screens.
 */

import { create }   from 'zustand';
import api          from '../services/api';

const usePostStore = create((set, get) => ({
  postsByChannel:  {},   // { [channelId]: Post[] }
  paginationByChannel: {}, // { [channelId]: { page, hasMore } }
  currentPost:     null,
  loading:         false,
  error:           null,

  // ── Fetch posts for a channel (paginated) ──────────────────────────────
  fetchPosts: async (channelId, { reset = false } = {}) => {
    const pagination = get().paginationByChannel[channelId] || { page: 1, hasMore: true };
    if (!reset && !pagination.hasMore) return;

    const page = reset ? 1 : pagination.page;
    set({ loading: true, error: null });

    try {
      // ✅ FIXED: correct route
      const { data } = await api.get(`/posts/channel/${channelId}?page=${page}&limit=20`);
      const newPosts = data.data || [];
      const totalPages = data.pagination?.totalPages ?? 1;

      set((s) => ({
        postsByChannel: {
          ...s.postsByChannel,
          [channelId]: reset
            ? newPosts
            : [...(s.postsByChannel[channelId] || []), ...newPosts],
        },
        paginationByChannel: {
          ...s.paginationByChannel,
          [channelId]: { page: page + 1, hasMore: page < totalPages },
        },
        loading: false,
      }));
    } catch (err) {
      set({ error: err.response?.data?.message || err.message, loading: false });
    }
  },

  // ── Prepend a new post (called when socket emits new_post) ─────────────
  addPost: (channelId, post) => {
    set((s) => ({
      postsByChannel: {
        ...s.postsByChannel,
        [channelId]: [post, ...(s.postsByChannel[channelId] || [])],
      },
    }));
  },

  // ── Create post ────────────────────────────────────────────────────────
  createPost: async ({ channelId, content, is_anonymous = false, image_url }) => {
    // ✅ FIXED: correct route and field names
    const { data } = await api.post('/posts', {
      channelId,
      content,
      is_anonymous,
      image_url,
    });
    return data.data;
  },

  // ── Vote ───────────────────────────────────────────────────────────────
  vote: async (postId, vote_type, channelId) => {
    // ✅ FIXED: correct route and field name ('vote_type' not 'value')
    const { data } = await api.post(`/posts/${postId}/vote`, { vote_type });

    // Update vote counts in store
    if (channelId) {
      set((s) => ({
        postsByChannel: {
          ...s.postsByChannel,
          [channelId]: (s.postsByChannel[channelId] || []).map((p) =>
            p.id === postId
              ? { ...p, upvotes: data.data.upvotes, downvotes: data.data.downvotes }
              : p
          ),
        },
      }));
    }

    return data.data;
  },

  // ── Add comment ────────────────────────────────────────────────────────
  addComment: async (postId, content, is_anonymous = false) => {
    // ✅ FIXED: correct route
    const { data } = await api.post(`/posts/${postId}/comments`, {
      content,
      is_anonymous,
    });
    return data.data;
  },

  // ── Fetch single post (for PostDetailScreen) ───────────────────────────
  fetchPost: async (postId) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get(`/posts/${postId}`);
      set({ currentPost: data.data, loading: false });
    } catch (err) {
      set({ error: err.response?.data?.message || err.message, loading: false });
    }
  },

  clearCurrentPost: () => set({ currentPost: null }),
  clearChannel:     (channelId) => set((s) => {
    const { [channelId]: _, ...rest } = s.postsByChannel;
    return { postsByChannel: rest };
  }),
}));

export default usePostStore;
