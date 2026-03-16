import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { eventService } from '../../services/appServices';
import { useAuthStore } from '../../store/authStore';
import { showMessage } from 'react-native-flash-message';
import { format } from 'date-fns';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function EventDetailScreen({ route }) {
  const { eventId }   = route.params;
  const { user }      = useAuthStore();
  const [event, setEvent]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [rsvping, setRsvping] = useState(false);

  const fetchEvent = async () => {
    try {
      const res = await eventService.getOne(eventId);
      setEvent(res.data.data);
    } catch (e) {
      console.log(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchEvent(); }, [eventId]);

  const handleRsvp = async () => {
    setRsvping(true);
    try {
      if (event.user_has_rsvped) {
        await eventService.cancelRsvp(eventId);
        setEvent((e) => ({ ...e, user_has_rsvped: false, rsvp_count: e.rsvp_count - 1 }));
        showMessage({ message: 'RSVP cancelled.', type: 'info' });
      } else {
        await eventService.rsvp(eventId);
        setEvent((e) => ({ ...e, user_has_rsvped: true, rsvp_count: e.rsvp_count + 1 }));
        showMessage({ message: "You're going!", type: 'success' });
      }
    } catch (e) {
      showMessage({ message: e.response?.data?.message || 'Failed.', type: 'danger' });
    } finally {
      setRsvping(false);
    }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator color={COLORS.primary} size="large" /></View>;
  if (!event)  return <View style={styles.center}><Text>Event not found.</Text></View>;

  const date = new Date(event.event_date);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>{event.title}</Text>
        <View style={styles.metaRow}>
          <Ionicons name="person-outline" size={14} color={COLORS.textTertiary} />
          <Text style={styles.metaText}>by {event.creator_username}</Text>
        </View>
      </View>

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <View style={styles.infoIcon}><Ionicons name="calendar" size={20} color={COLORS.primary} /></View>
          <View>
            <Text style={styles.infoLabel}>Date</Text>
            <Text style={styles.infoValue}>{format(date, 'EEEE, MMMM d, yyyy')}</Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <View style={styles.infoIcon}><Ionicons name="time" size={20} color={COLORS.primary} /></View>
          <View>
            <Text style={styles.infoLabel}>Time</Text>
            <Text style={styles.infoValue}>{format(date, 'h:mm a')}</Text>
          </View>
        </View>
        {event.location && (
          <View style={styles.infoRow}>
            <View style={styles.infoIcon}><Ionicons name="location" size={20} color={COLORS.primary} /></View>
            <View>
              <Text style={styles.infoLabel}>Location</Text>
              <Text style={styles.infoValue}>{event.location}</Text>
            </View>
          </View>
        )}
        <View style={styles.infoRow}>
          <View style={styles.infoIcon}><Ionicons name="people" size={20} color={COLORS.primary} /></View>
          <View>
            <Text style={styles.infoLabel}>Attendees</Text>
            <Text style={styles.infoValue}>{event.rsvp_count} going</Text>
          </View>
        </View>
      </View>

      {event.description ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About this event</Text>
          <Text style={styles.description}>{event.description}</Text>
        </View>
      ) : null}

      {event.creator_id !== user?.id && (
        <TouchableOpacity
          style={[styles.rsvpBtn, event.user_has_rsvped && styles.rsvpBtnActive, rsvping && styles.btnDisabled]}
          onPress={handleRsvp}
          disabled={rsvping}
        >
          <Ionicons
            name={event.user_has_rsvped ? 'checkmark-circle' : 'add-circle-outline'}
            size={20}
            color={COLORS.white}
          />
          <Text style={styles.rsvpBtnText}>
            {rsvping ? 'Updating...' : event.user_has_rsvped ? "Cancel RSVP" : "RSVP — I'm going!"}
          </Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: COLORS.background },
  center:      { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content:     { padding: SPACING.md, paddingBottom: SPACING.xl },
  header:      { marginBottom: SPACING.md },
  title:       { fontSize: FONTS.sizes.xxl, fontWeight: FONTS.weights.bold, color: COLORS.text, marginBottom: SPACING.xs },
  metaRow:     { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText:    { fontSize: FONTS.sizes.sm, color: COLORS.textTertiary },
  infoCard:    { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: SPACING.md, gap: SPACING.md, marginBottom: SPACING.md },
  infoRow:     { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md },
  infoIcon:    { width: 36, height: 36, borderRadius: RADIUS.sm, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  infoLabel:   { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary },
  infoValue:   { fontSize: FONTS.sizes.md, color: COLORS.text, fontWeight: FONTS.weights.medium },
  section:     { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.md },
  sectionTitle: { fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold, color: COLORS.text, marginBottom: SPACING.sm },
  description: { fontSize: FONTS.sizes.md, color: COLORS.textSecondary, lineHeight: 22 },
  rsvpBtn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, backgroundColor: COLORS.primary, borderRadius: RADIUS.md, padding: SPACING.md },
  rsvpBtnActive: { backgroundColor: COLORS.error },
  btnDisabled: { opacity: 0.6 },
  rsvpBtnText: { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold },
});
