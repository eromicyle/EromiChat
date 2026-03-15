import { useState, useEffect } from 'react';

/**
 * Debounces a value — useful for search inputs.
 *
 * Usage:
 *   const debouncedSearch = useDebounce(search, 400);
 *   useEffect(() => { fetchItems(debouncedSearch); }, [debouncedSearch]);
 */
export const useDebounce = (value, delay = 400) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};
