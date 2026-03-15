import { useState, useCallback } from 'react';

/**
 * Generic pagination hook for FlatList screens.
 *
 * Usage:
 *   const { data, loading, refreshing, loadingMore, hasMore,
 *           load, refresh, loadMore } = usePagination(fetchFn);
 *
 *   fetchFn receives (page) and must return { data: [], totalPages: N }
 */
export const usePagination = (fetchFn) => {
  const [data, setData]             = useState([]);
  const [page, setPage]             = useState(1);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore]       = useState(true);

  const load = useCallback(async (pageNum = 1, append = false) => {
    try {
      const result = await fetchFn(pageNum);
      setData((prev) => append ? [...prev, ...result.data] : result.data);
      setHasMore(pageNum < (result.totalPages || 1));
      setPage(pageNum);
    } catch (e) {
      console.log('Pagination error:', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [fetchFn]);

  const refresh = useCallback(() => {
    setRefreshing(true);
    load(1, false);
  }, [load]);

  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    load(page + 1, true);
  }, [loadingMore, hasMore, page, load]);

  return { data, loading, refreshing, loadingMore, hasMore, load, refresh, loadMore, setData };
};
