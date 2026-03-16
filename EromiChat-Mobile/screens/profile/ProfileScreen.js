/**
 * ProfileScreen.js  (UPGRADED)
 *
 * CHANGE: Avatar now shows real photo (user.avatar_url) via the upgraded
 * Avatar component. Falls back to initials if no photo set.
 * Also shows bio and department under the username when present.
 */

import React                      from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Alert,
} from 'react-native';
import { SafeAreaView }           from 'react-native-safe-area-context';
import { Ionicons }               from '@expo/vector-icons';
import { useAuthStore }           from '../../store/authStore';
import { useNotificationStore }   from '../../store/notificationStore';
import Avatar                     from '../../components/common/Avatar';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function ProfileScreen({ navigation }) {
  const { user, logout }    = useAuthStore();
  const { unreadCount }     = useNotificationStore();

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel',  style: 'cancel' },
      { text: 'Logout',  style: 'destructive', onPress: logout },
    ]);
  };

  const MenuItem = ({ icon, label, badge, onPress, danger }) => (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.menuIcon, danger && styles.menuIconDanger]}>
        <Ionicons name={icon} size={20} color={danger ? COLORS.error : COLORS.primary} />
      </View>
      <Text style={[styles.menuLabel, danger && styles.menuLabelDanger]}>{label}</Text>
      {badge > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      )}
      {!danger && <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>

        {/* ── Avatar + identity ──────────────────────────────────────────── */}
        <View style={styles.avatarSection}>
          {/* ✅ Real photo if available, falls back to initials */}
          <Avatar
            username={user?.username}
            uri={user?.avatar_url}
            size="xl"
            style={styles.avatarRing}
          />
          <Text style={styles.username}>@{user?.username}</Text>
          {user?.department ? (
            <Text style={styles.department}>{user.department}</Text>
          ) : null}
          {user?.bio ? (
            <Text style={styles.bio} numberOfLines={2}>{user.bio}</Text>
          ) : null}

          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => navigation.navigate('EditProfile')}
            activeOpacity={0.8}
          >
            <Ionicons name="pencil" size={13} color={COLORS.primary} />
            <Text style={styles.editBtnText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        {/* ── Menu ───────────────────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.menuCard}>
            <MenuItem
              icon="notifications-outline"
              label="Notifications"
              badge={unreadCount}
              onPress={() => navigation.navigate('Notifications')}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Activity</Text>
          <View style={styles.menuCard}>
            <MenuItem
              icon="storefront-outline"
              label="My Listings"
              onPress={() => navigation.navigate('MarketplaceTab', { screen: 'Marketplace' })}
            />
            <View style={styles.divider} />
            <MenuItem
              icon="calendar-outline"
              label="My Events"
              onPress={() => navigation.navigate('EventsTab', { screen: 'Events' })}
            />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.menuCard}>
            <MenuItem icon="log-out-outline" label="Logout" onPress={handleLogout} danger />
          </View>
        </View>

        <Text style={styles.version}>EromiChat · COMSATS University</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:          { flex: 1, backgroundColor: COLORS.background },
  container:     { padding: SPACING.md, paddingBottom: SPACING.xl },

  avatarSection: { alignItems: 'center', paddingVertical: SPACING.xl },
  avatarRing: {
    borderWidth:  3,
    borderColor:  COLORS.primaryLight,
  },
  username:   { fontSize: FONTS.sizes.xl, fontWeight: FONTS.weights.bold, color: COLORS.text, marginTop: SPACING.md },
  department: { fontSize: FONTS.sizes.sm, color: COLORS.primary, marginTop: 2, fontWeight: FONTS.weights.medium },
  bio:        { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary, marginTop: SPACING.xs, textAlign: 'center', paddingHorizontal: SPACING.lg },
  editBtn: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             5,
    marginTop:       SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.primaryLight,
    borderRadius:    RADIUS.full,
  },
  editBtnText: { fontSize: FONTS.sizes.sm, color: COLORS.primary, fontWeight: FONTS.weights.semibold },

  section:      { marginBottom: SPACING.md },
  sectionTitle: {
    fontSize:      FONTS.sizes.xs,
    fontWeight:    FONTS.weights.semibold,
    color:         COLORS.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom:  SPACING.xs,
    marginLeft:    SPACING.xs,
  },
  menuCard:    { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, overflow: 'hidden' },
  menuItem:    { flexDirection: 'row', alignItems: 'center', padding: SPACING.md, gap: SPACING.md },
  menuIcon:    { width: 36, height: 36, borderRadius: RADIUS.sm, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  menuIconDanger: { backgroundColor: COLORS.error + '20' },
  menuLabel:   { flex: 1, fontSize: FONTS.sizes.md, color: COLORS.text, fontWeight: FONTS.weights.medium },
  menuLabelDanger: { color: COLORS.error },
  divider:     { height: 1, backgroundColor: COLORS.border, marginLeft: SPACING.md + 36 + SPACING.md },
  badge: {
    backgroundColor: COLORS.error,
    borderRadius:    RADIUS.full,
    minWidth:        20, height: 20,
    alignItems:      'center', justifyContent: 'center',
    paddingHorizontal: 5,
  },
  badgeText:   { color: COLORS.white, fontSize: FONTS.sizes.xs, fontWeight: FONTS.weights.bold },
  version:     { textAlign: 'center', color: COLORS.textTertiary, fontSize: FONTS.sizes.xs, marginTop: SPACING.lg },
});
