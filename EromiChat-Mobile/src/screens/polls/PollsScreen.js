import React, { useEffect, useState } from 'react';
import {
  View, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { pollService } from '../../services/appServices';
import { COLORS, SPACING } from '../../constants';
import PollCard from '../../components/posts/PollCard';
import EmptyState from '../../components/common/EmptyState';

export default function PollsScreen({ navigation, route }) {
  const { channelId, channelName } = route.params || {};
  const [polls, setPolls]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchPolls = async () => {
    try {
      const res = await pollService.getByChannel(channelId);
      setPolls(res.data.data);
    } catch (e) {
      console.log('Polls error:', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchPolls(); }, [channelId]);

  if (loading) {
    return <View style={styles.center}><ActivityIndicator color={COLORS.primary} size="large" /></View>;
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={polls}
        keyExtractor={(item) => item.poll_id}
        renderItem={({ item }) => <PollCard poll={item} />}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); fetchPolls(); }}
            tintColor={COLORS.primary}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="bar-chart-outline"
            title="No polls yet"
            subtitle="Create the first poll in this channel!"
          />
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('CreatePoll', { channelId, channelName })}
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
  fab: {
    position:        'absolute',
    bottom:          SPACING.lg,
    right:           SPACING.lg,
    backgroundColor: COLORS.primary,
    width:           56, height: 56,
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
