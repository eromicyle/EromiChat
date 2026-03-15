import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS } from '../constants';

// Screens
import ChannelsScreen       from '../screens/channels/ChannelsScreen';
import ChannelDetailScreen  from '../screens/channels/ChannelDetailScreen';
import PostDetailScreen     from '../screens/channels/PostDetailScreen';
import CreatePostScreen     from '../screens/channels/CreatePostScreen';
import PollsScreen          from '../screens/polls/PollsScreen';
import CreatePollScreen     from '../screens/polls/CreatePollScreen';

import InboxScreen          from '../screens/messages/InboxScreen';
import ConversationScreen   from '../screens/messages/ConversationScreen';

import MarketplaceScreen    from '../screens/marketplace/MarketplaceScreen';
import ItemDetailScreen     from '../screens/marketplace/ItemDetailScreen';
import CreateItemScreen     from '../screens/marketplace/CreateItemScreen';

import EventsScreen         from '../screens/events/EventsScreen';
import EventDetailScreen    from '../screens/events/EventDetailScreen';
import CreateEventScreen    from '../screens/events/CreateEventScreen';

import NotificationsScreen  from '../screens/notifications/NotificationsScreen';
import ProfileScreen        from '../screens/profile/ProfileScreen';
import EditProfileScreen    from '../screens/profile/EditProfileScreen';

import { useNotificationStore } from '../store/notificationStore';

const Tab   = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const headerStyle = {
  headerStyle:         { backgroundColor: COLORS.surface },
  headerTitleStyle:    { color: COLORS.text, fontWeight: FONTS.weights.semibold },
  headerTintColor:     COLORS.primary,
  headerBackTitleVisible: false,
};

// ─── Channels Stack ────────────────────────────────────────────────────────
function ChannelsStack() {
  return (
    <Stack.Navigator screenOptions={headerStyle}>
      <Stack.Screen name="Channels"      component={ChannelsScreen}      options={{ title: 'EromiChat' }} />
      <Stack.Screen name="ChannelDetail" component={ChannelDetailScreen} options={({ route }) => ({ title: `#${route.params?.name}` })} />
      <Stack.Screen name="PostDetail"    component={PostDetailScreen}    options={{ title: 'Post' }} />
      <Stack.Screen name="CreatePost"    component={CreatePostScreen}    options={{ title: 'New Post', presentation: 'modal' }} />
      <Stack.Screen name="Polls"         component={PollsScreen}         options={({ route }) => ({ title: `#${route.params?.channelName} Polls` })} />
      <Stack.Screen name="CreatePoll"    component={CreatePollScreen}    options={{ title: 'Create Poll', presentation: 'modal' }} />
    </Stack.Navigator>
  );
}

// ─── Messages Stack ───────────────────────────────────────────────────────
function MessagesStack() {
  return (
    <Stack.Navigator screenOptions={headerStyle}>
      <Stack.Screen name="Inbox"        component={InboxScreen}        options={{ title: 'Messages' }} />
      <Stack.Screen name="Conversation" component={ConversationScreen} options={({ route }) => ({ title: route.params?.username })} />
    </Stack.Navigator>
  );
}

// ─── Marketplace Stack ────────────────────────────────────────────────────
function MarketplaceStack() {
  return (
    <Stack.Navigator screenOptions={headerStyle}>
      <Stack.Screen name="Marketplace"  component={MarketplaceScreen}  options={{ title: 'Marketplace' }} />
      <Stack.Screen name="ItemDetail"   component={ItemDetailScreen}   options={{ title: 'Item Details' }} />
      <Stack.Screen name="CreateItem"   component={CreateItemScreen}   options={{ title: 'List Item', presentation: 'modal' }} />
    </Stack.Navigator>
  );
}

// ─── Events Stack ─────────────────────────────────────────────────────────
function EventsStack() {
  return (
    <Stack.Navigator screenOptions={headerStyle}>
      <Stack.Screen name="Events"       component={EventsScreen}       options={{ title: 'Events' }} />
      <Stack.Screen name="EventDetail"  component={EventDetailScreen}  options={{ title: 'Event Details' }} />
      <Stack.Screen name="CreateEvent"  component={CreateEventScreen}  options={{ title: 'Create Event', presentation: 'modal' }} />
    </Stack.Navigator>
  );
}

// ─── Profile Stack ────────────────────────────────────────────────────────
function ProfileStack() {
  return (
    <Stack.Navigator screenOptions={headerStyle}>
      <Stack.Screen name="Profile"      component={ProfileScreen}      options={{ title: 'Profile' }} />
      <Stack.Screen name="EditProfile"  component={EditProfileScreen}  options={{ title: 'Edit Profile', presentation: 'modal' }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
    </Stack.Navigator>
  );
}

// ─── Badge component for notification tab ─────────────────────────────────
function TabBadge({ count }) {
  if (!count || count === 0) return null;
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
}

// ─── Bottom Tab Navigator ─────────────────────────────────────────────────
export default function AppNavigator() {
  const { unreadCount } = useNotificationStore();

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
          const icons = {
            ChannelsTab:     focused ? 'chatbubbles'      : 'chatbubbles-outline',
            MessagesTab:     focused ? 'mail'             : 'mail-outline',
            MarketplaceTab:  focused ? 'storefront'       : 'storefront-outline',
            EventsTab:       focused ? 'calendar'         : 'calendar-outline',
            ProfileTab:      focused ? 'person-circle'    : 'person-circle-outline',
          };
          return (
            <View>
              <Ionicons name={icons[route.name]} size={size} color={color} />
              {route.name === 'ProfileTab' && <TabBadge count={unreadCount} />}
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="ChannelsTab"    component={ChannelsStack}    options={{ title: 'Channels' }} />
      <Tab.Screen name="MessagesTab"    component={MessagesStack}    options={{ title: 'Messages' }} />
      <Tab.Screen name="MarketplaceTab" component={MarketplaceStack} options={{ title: 'Market' }} />
      <Tab.Screen name="EventsTab"      component={EventsStack}      options={{ title: 'Events' }} />
      <Tab.Screen name="ProfileTab"     component={ProfileStack}     options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  badge: {
    position:        'absolute',
    top:             -4,
    right:           -8,
    backgroundColor: COLORS.error,
    borderRadius:    999,
    minWidth:        16,
    height:          16,
    alignItems:      'center',
    justifyContent:  'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color:      COLORS.white,
    fontSize:   9,
    fontWeight: FONTS.weights.bold,
  },
});
