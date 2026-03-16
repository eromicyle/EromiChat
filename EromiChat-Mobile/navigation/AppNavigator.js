/**
 * AppNavigator.js (UPDATED)
 *
 * CHANGES:
 *  1. Unread DM badge added to Messages tab (was only on Profile tab before)
 *  2. LostFoundScreen + CreateLostFoundScreen added to Channels stack
 *  3. StudyPartnerScreen + CreateStudyPartnerScreen added to Channels stack
 *  4. messageStore unread count wired to MessagesTab badge
 *  5. Minor: tabBarIcon now uses a lookup object (cleaner, no switch)
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS } from '../constants';

// ── Channel screens ─────────────────────────────────────────────────────────
import ChannelsScreen            from '../screens/channels/ChannelsScreen';
import ChannelDetailScreen       from '../screens/channels/ChannelDetailScreen';
import PostDetailScreen          from '../screens/channels/PostDetailScreen';
import CreatePostScreen          from '../screens/channels/CreatePostScreen';
import PollsScreen               from '../screens/polls/PollsScreen';
import CreatePollScreen          from '../screens/polls/CreatePollScreen';
import LostFoundScreen           from '../screens/channels/LostFoundScreen';
import CreateLostFoundScreen     from '../screens/channels/CreateLostFoundScreen';
import StudyPartnerScreen        from '../screens/channels/StudyPartnerScreen';
import CreateStudyPartnerScreen  from '../screens/channels/CreateStudyPartnerScreen';

// ── Message screens ─────────────────────────────────────────────────────────
import InboxScreen               from '../screens/messages/InboxScreen';
import ConversationScreen        from '../screens/messages/ConversationScreen';

// ── Marketplace screens ─────────────────────────────────────────────────────
import MarketplaceScreen         from '../screens/marketplace/MarketplaceScreen';
import ItemDetailScreen          from '../screens/marketplace/ItemDetailScreen';
import CreateItemScreen          from '../screens/marketplace/CreateItemScreen';

// ── Events screens ──────────────────────────────────────────────────────────
import EventsScreen              from '../screens/events/EventsScreen';
import EventDetailScreen         from '../screens/events/EventDetailScreen';
import CreateEventScreen         from '../screens/events/CreateEventScreen';

// ── Profile / notifications ─────────────────────────────────────────────────
import NotificationsScreen       from '../screens/notifications/NotificationsScreen';
import ProfileScreen             from '../screens/profile/ProfileScreen';
import EditProfileScreen         from '../screens/profile/EditProfileScreen';

// ── Stores ──────────────────────────────────────────────────────────────────
import { useNotificationStore }  from '../store/notificationStore';
import { useMessageStore }       from '../store/messageStore'; // ← NEW

const Tab   = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const headerStyle = {
  headerStyle:            { backgroundColor: COLORS.surface },
  headerTitleStyle:       { color: COLORS.text, fontWeight: FONTS.weights.semibold },
  headerTintColor:        COLORS.primary,
  headerBackTitleVisible: false,
};

// ── Channels Stack ───────────────────────────────────────────────────────────
function ChannelsStack() {
  return (
    <Stack.Navigator screenOptions={headerStyle}>
      <Stack.Screen name="Channels"           component={ChannelsScreen}           options={{ title: 'EromiChat' }} />
      <Stack.Screen name="ChannelDetail"      component={ChannelDetailScreen}      options={({ route }) => ({ title: `#${route.params?.name}` })} />
      <Stack.Screen name="PostDetail"         component={PostDetailScreen}         options={{ title: 'Post' }} />
      <Stack.Screen name="CreatePost"         component={CreatePostScreen}         options={{ title: 'New Post', presentation: 'modal' }} />
      <Stack.Screen name="Polls"              component={PollsScreen}              options={({ route }) => ({ title: `#${route.params?.channelName} Polls` })} />
      <Stack.Screen name="CreatePoll"         component={CreatePollScreen}         options={{ title: 'Create Poll', presentation: 'modal' }} />
      {/* ✅ NEW: Lost & Found */}
      <Stack.Screen name="LostFound"          component={LostFoundScreen}          options={{ title: 'Lost & Found' }} />
      <Stack.Screen name="CreateLostFound"    component={CreateLostFoundScreen}    options={{ title: 'Report Item', presentation: 'modal' }} />
      {/* ✅ NEW: Study Partners */}
      <Stack.Screen name="StudyPartners"      component={StudyPartnerScreen}       options={{ title: 'Study Partners' }} />
      <Stack.Screen name="CreateStudyPartner" component={CreateStudyPartnerScreen} options={{ title: 'Find a Partner', presentation: 'modal' }} />
    </Stack.Navigator>
  );
}

// ── Messages Stack ───────────────────────────────────────────────────────────
function MessagesStack() {
  return (
    <Stack.Navigator screenOptions={headerStyle}>
      <Stack.Screen name="Inbox"        component={InboxScreen}        options={{ title: 'Messages' }} />
      <Stack.Screen name="Conversation" component={ConversationScreen} options={({ route }) => ({ title: route.params?.username })} />
    </Stack.Navigator>
  );
}

// ── Marketplace Stack ────────────────────────────────────────────────────────
function MarketplaceStack() {
  return (
    <Stack.Navigator screenOptions={headerStyle}>
      <Stack.Screen name="Marketplace" component={MarketplaceScreen} options={{ title: 'Marketplace' }} />
      <Stack.Screen name="ItemDetail"  component={ItemDetailScreen}  options={{ title: 'Item Details' }} />
      <Stack.Screen name="CreateItem"  component={CreateItemScreen}  options={{ title: 'List Item', presentation: 'modal' }} />
    </Stack.Navigator>
  );
}

// ── Events Stack ─────────────────────────────────────────────────────────────
function EventsStack() {
  return (
    <Stack.Navigator screenOptions={headerStyle}>
      <Stack.Screen name="Events"      component={EventsScreen}      options={{ title: 'Events' }} />
      <Stack.Screen name="EventDetail" component={EventDetailScreen} options={{ title: 'Event Details' }} />
      <Stack.Screen name="CreateEvent" component={CreateEventScreen} options={{ title: 'Create Event', presentation: 'modal' }} />
    </Stack.Navigator>
  );
}

// ── Profile Stack ─────────────────────────────────────────────────────────────
function ProfileStack() {
  return (
    <Stack.Navigator screenOptions={headerStyle}>
      <Stack.Screen name="Profile"       component={ProfileScreen}       options={{ title: 'Profile' }} />
      <Stack.Screen name="EditProfile"   component={EditProfileScreen}   options={{ title: 'Edit Profile', presentation: 'modal' }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
    </Stack.Navigator>
  );
}

// ── Badge component ──────────────────────────────────────────────────────────
function TabBadge({ count }) {
  if (!count || count === 0) return null;
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
}

// ── Tab icon map ─────────────────────────────────────────────────────────────
const TAB_ICONS = {
  ChannelsTab:    { active: 'chatbubbles',   inactive: 'chatbubbles-outline'   },
  MessagesTab:    { active: 'mail',          inactive: 'mail-outline'          },
  MarketplaceTab: { active: 'storefront',    inactive: 'storefront-outline'    },
  EventsTab:      { active: 'calendar',      inactive: 'calendar-outline'      },
  ProfileTab:     { active: 'person-circle', inactive: 'person-circle-outline' },
};

// ── Bottom Tab Navigator ─────────────────────────────────────────────────────
export default function AppNavigator() {
  const { unreadCount }    = useNotificationStore();
  // ✅ NEW: unread DM count from message store
  const { unreadDmCount }  = useMessageStore?.() ?? { unreadDmCount: 0 };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor:   COLORS.primary,
        tabBarInactiveTintColor: COLORS.textTertiary,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor:  COLORS.border,
          paddingBottom:   6,
          paddingTop:      6,
          height:          60,
        },
        tabBarLabelStyle: {
          fontSize:   11,
          fontWeight: FONTS.weights.medium,
        },
        tabBarIcon: ({ focused, color, size }) => {
          const icons  = TAB_ICONS[route.name];
          const name   = focused ? icons.active : icons.inactive;
          return (
            <View>
              <Ionicons name={name} size={size} color={color} />
              {/* ✅ DM badge on Messages tab */}
              {route.name === 'MessagesTab' && <TabBadge count={unreadDmCount} />}
              {/* Notification badge on Profile tab */}
              {route.name === 'ProfileTab'  && <TabBadge count={unreadCount}   />}
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="ChannelsTab"    component={ChannelsStack}    options={{ title: 'Channels'   }} />
      <Tab.Screen name="MessagesTab"    component={MessagesStack}    options={{ title: 'Messages'   }} />
      <Tab.Screen name="MarketplaceTab" component={MarketplaceStack} options={{ title: 'Market'     }} />
      <Tab.Screen name="EventsTab"      component={EventsStack}      options={{ title: 'Events'     }} />
      <Tab.Screen name="ProfileTab"     component={ProfileStack}     options={{ title: 'Profile'    }} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  badge: {
    position:         'absolute',
    top:              -4,
    right:            -8,
    backgroundColor:  COLORS.error,
    borderRadius:     999,
    minWidth:         16,
    height:           16,
    alignItems:       'center',
    justifyContent:   'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color:      COLORS.white,
    fontSize:   9,
    fontWeight: FONTS.weights.bold,
  },
});
