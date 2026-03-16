import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { channelService } from '../../services/appServices';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

const CHANNEL_ICONS = {
  general:     'chatbubbles-outline',
  anonymous:   'glasses-outline',
  marketplace: 'storefront-outline',
  study:       'book-outline',
  course:      'school-outline',
};

const CHANNEL_COLORS = {
  general:     COLORS.primary,
  anonymous:   '#7C3AED',
  marketplace: '#059669',
  study:       '#D97706',
  course:      '#2563EB',
};

export default function ChannelsScreen({ navigation }) {
  const [channels, setChannels]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchChannels = async () => {
    try {
      const res = await channelService.getAll();
      setChannels(res.data.data);
    } catch (e) {
      console.log('Channels error:', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchChannels(); }, []);

  const renderChannel = ({ item }) => {
    const icon  = CHANNEL_ICONS[item.type]  || 'chatbubble-outline';
    const color = CHANNEL_COLORS[item.type] || COLORS.primary;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('ChannelDetail', { channelId: item.id, name: item.name })}
        activeOpacity={0.7}
      >
        <View style={[styles.iconWrap, { backgroundColor: color + '20' }]}>
          <Ionicons name={icon} size={22} color={color} />
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardName}>#{item.name}</Text>
          {item.description ? (
            <Text style={styles.cardDesc} numberOfLines={1}>{item.description}</Text>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FlatList
        data={channels}
        keyExtractor={(item) => item.id}
        renderItem={renderChannel}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); fetchChannels(); }}
            tintColor={COLORS.primary}
          />
        }
        ListHeaderComponent={
          <Text style={styles.sectionHeader}>All Channels</Text>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:          { flex: 1, backgroundColor: COLORS.background },
  center:        { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list:          { padding: SPACING.md },
  sectionHeader: {
    fontSize:     FONTS.sizes.sm,
    fontWeight:   FONTS.weights.semibold,
    color:        COLORS.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: SPACING.sm,
    marginLeft:   SPACING.xs,
  },
  card: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: COLORS.surface,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    gap:             SPACING.md,
  },
  iconWrap: {
    width:          44,
    height:         44,
    borderRadius:   RADIUS.md,
    alignItems:     'center',
    justifyContent: 'center',
  },
  cardBody:  { flex: 1 },
  cardName:  { fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold, color: COLORS.text },
  cardDesc:  { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary, marginTop: 2 },
  separator: { height: SPACING.xs },
});
