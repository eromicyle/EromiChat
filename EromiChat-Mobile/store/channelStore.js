import { create } from 'zustand';
import api from '../services/api';

const useChannelStore = create((set) => ({
  // State
  channels: [],
  activeChannel: null,
  loading: false,
  error: null,

  // ── Fetch all channels ─────────────────────────────────────────────────
  fetchChannels: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get('/channels');
      set({ channels: data.channels, loading: false });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  // ── Set active channel ─────────────────────────────────────────────────
  setActiveChannel: (channel) => set({ activeChannel: channel }),

  clearActiveChannel: () => set({ activeChannel: null }),
}));

export default useChannelStore;
