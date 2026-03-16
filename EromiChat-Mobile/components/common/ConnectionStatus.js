/**
 * ConnectionStatus.js
 *
 * Displays a banner when the socket connection is lost or restored.
 * Automatically shows/hides based on socket connection state.
 *
 * Usage:
 *   <ConnectionStatus />  // Add to RootNavigator or App.js
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { getSocket } from '../../services/socketService';
import { COLORS, FONTS, SPACING } from '../../constants';

const ConnectionStatus = () => {
  const [isConnected, setIsConnected] = useState(true);
  const [slideAnim] = useState(new Animated.Value(-60)); // Start above screen

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    // Socket event listeners
    const handleConnect = () => {
      setIsConnected(true);
      // Show "Connected" briefly, then hide
      showBanner();
      setTimeout(hideBanner, 2000);
    };

    const handleDisconnect = () => {
      setIsConnected(false);
      showBanner(); // Show and keep visible
    };

    const handleConnectError = () => {
      setIsConnected(false);
      showBanner();
    };

    // Check initial connection state
    setIsConnected(socket.connected);
    if (!socket.connected) {
      showBanner();
    }

    // Attach listeners
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);

    // Cleanup
    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
    };
  }, []);

  const showBanner = () => {
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start();
  };

  const hideBanner = () => {
    Animated.timing(slideAnim, {
      toValue: -60,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  // Only render banner if disconnected or briefly after reconnection
  React.useEffect(() => {
    if (isConnected) {
      // Hide after 2 seconds when connected
      const timer = setTimeout(hideBanner, 2000);
      return () => clearTimeout(timer);
    } else {
      // Show immediately when disconnected
      showBanner();
    }
  }, [isConnected]);

  return (
    <Animated.View
      style={[
        styles.container,
        isConnected ? styles.connected : styles.disconnected,
        { transform: [{ translateY: slideAnim }] },
      ]}
    >
      <View style={styles.content}>
        <View style={[styles.indicator, isConnected ? styles.indicatorConnected : styles.indicatorDisconnected]} />
        <Text style={styles.text}>
          {isConnected ? 'Connected' : 'No connection - Retrying...'}
        </Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingTop: 40, // Account for status bar
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  connected: {
    backgroundColor: COLORS.success,
  },
  disconnected: {
    backgroundColor: COLORS.error,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: SPACING.xs,
  },
  indicatorConnected: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  indicatorDisconnected: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  text: {
    color: COLORS.white,
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
  },
});

export default ConnectionStatus;
