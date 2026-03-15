import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { eventService } from '../../services/appServices';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';
import { format } from 'date-fns';

export default function EventsScreen({ navigation }) {
  const [events, setEvents]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchEvents = async () => {
    try {
      const res = await eventService.getAll(true);
      setEvents(res.data.data.events);
    } catch (e) {
      console.log('Events error:', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchEvents(); }, []);

  const renderEvent = ({ item }) => {
    const date = new Date(item.event_date);
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('EventDetail', { eventId: item.id })}
        activeOpacity={0.8}
      >
        <View style={styles.dateBox}>
          <Text style={styles.dateMonth}>{format(date, 'MMM').toUpperCase()}</Text>
          <Text style={styles.dateDay}>{format(date, 'd')}</Text>
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.eventTitle} numberOfLines={2}>{item.title}</Text>
          <View style={styles.infoRow}>
            <Ionicons name="time-outline" size={14} color={COLORS.textTertiary} />
            <Text style={styles.infoText}>{format(date, 'h:mm a')}</Text>
          </View>
          {item.location && (
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={14} color={COLORS.textTertiary} />
              <Text style={styles.infoText} numberOfLines={1}>{item.location}</Text>
            </View>
          )}
          <View style={styles.infoRow}>
            <Ionicons name="people-outline" size={14} color={COLORS.textTertiary} />
            <Text style={styles.infoText}>{item.rsvp_count} going</Text>
            {item.user_has_rsvped && (
              <View style={styles.rsvpBadge}>
                <Text style={styles.rsvpBadgeText}>You're in</Text>
              </View>
            )}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
      </TouchableOpacity>
    );
  };

  if (loading) return <View style={styles.center}><ActivityIndicator color={COLORS.primary} size="large" /></View>;

  return (
    <View style={styles.container}>
      <FlatList
        data={events}
        keyExtractor={(item) => item.id}
        renderItem={renderEvent}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchEvents(); }} tintColor={COLORS.primary} />
        }
        ItemSeparatorComponent={() => <View style={{ height: SPACING.xs }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="calendar-outline" size={48} color={COLORS.textTertiary} />
            <Text style={styles.emptyText}>No upcoming events</Text>
          </View>
        }
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('CreateEvent')}>
        <Ionicons name="add" size={28} color={COLORS.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center:    { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list:      { padding: SPACING.md, paddingBottom: 80 },
  card: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: COLORS.surface,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    gap:             SPACING.md,
  },
  dateBox: {
    width:           50,
    alignItems:      'center',
    backgroundColor: COLORS.primaryLight,
    borderRadius:    RADIUS.sm,
    padding:         SPACING.xs,
  },
  dateMonth:   { fontSize: FONTS.sizes.xs, fontWeight: FONTS.weights.bold, color: COLORS.primary },
  dateDay:     { fontSize: FONTS.sizes.xl, fontWeight: FONTS.weights.bold, color: COLORS.primary },
  cardBody:    { flex: 1, gap: 4 },
  eventTitle:  { fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold, color: COLORS.text },
  infoRow:     { flexDirection: 'row', alignItems: 'center', gap: 4 },
  infoText:    { fontSize: FONTS.sizes.xs, color: COLORS.textSecondary, flex: 1 },
  rsvpBadge:   { backgroundColor: COLORS.success + '20', borderRadius: RADIUS.full, paddingHorizontal: SPACING.sm, paddingVertical: 1 },
  rsvpBadgeText: { color: COLORS.success, fontSize: FONTS.sizes.xs, fontWeight: FONTS.weights.semibold },
  empty:       { alignItems: 'center', paddingTop: 80, gap: SPACING.md },
  emptyText:   { color: COLORS.textTertiary, fontSize: FONTS.sizes.md },
  fab: {
    position: 'absolute', bottom: SPACING.lg, right: SPACING.lg,
    backgroundColor: COLORS.primary, width: 56, height: 56,
    borderRadius: 28, alignItems: 'center', justifyContent: 'center', elevation: 6,
  },
});
