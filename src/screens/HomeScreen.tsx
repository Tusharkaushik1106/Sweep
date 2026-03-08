import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Image,
  Pressable,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenContainer, PrimaryButton, Card, IconButton } from '../components';
import { colors, typography, spacing } from '../theme';
import { RootStackParamList } from '../navigation/types';
import { useMediaLibrary } from '../hooks/useMediaLibrary';

type HomeNav = NativeStackNavigationProp<RootStackParamList, 'Home'>;
const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function HomeScreen() {
  const navigation = useNavigation<HomeNav>();
  const { assets, hasPermission } = useMediaLibrary('recent', 5);
  const heroAsset = assets[0];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
        <Text style={{ fontSize: 28, fontWeight: '700', marginBottom: 8 }}>Sweep</Text>
        <Text style={{ fontSize: 16, color: '#888', marginBottom: 32, textAlign: 'center' }}>
          Swipe through your gallery memories
        </Text>

        <Pressable
          onPress={() => navigation.navigate('RevisitMemories')}
          style={{ backgroundColor: colors.primary, padding: 16, borderRadius: 12, width: '100%', alignItems: 'center', marginBottom: 12 }}
        >
          <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>Start Journey</Text>
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('RandomMemories')}
          style={{ backgroundColor: '#f0f0f0', padding: 16, borderRadius: 12, width: '100%', alignItems: 'center', marginBottom: 12 }}
        >
          <Text style={{ fontSize: 16 }}>Random Memories</Text>
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('FolderBrowser')}
          style={{ backgroundColor: '#f0f0f0', padding: 16, borderRadius: 12, width: '100%', alignItems: 'center', marginBottom: 12 }}
        >
          <Text style={{ fontSize: 16 }}>Browse by Folder</Text>
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('Favorites')}
          style={{ backgroundColor: '#f0f0f0', padding: 16, borderRadius: 12, width: '100%', alignItems: 'center', marginBottom: 12 }}
        >
          <Text style={{ fontSize: 16 }}>Favorites</Text>
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('DeletionReview')}
          style={{ backgroundColor: '#f0f0f0', padding: 16, borderRadius: 12, width: '100%', alignItems: 'center' }}
        >
          <Text style={{ fontSize: 16 }}>Review Deletions</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
  },
  headerTitle: {
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    fontSize: 20,
    color: colors.primaryText,
    letterSpacing: -0.3,
  },
  heroContainer: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.lg,
  },
  heroCard: {
    width: '100%',
    aspectRatio: 4 / 5,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.primaryLight,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  heroImage: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  heroPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
  },
  heroOverlay: {
    padding: spacing.lg,
  },
  heroLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.8)',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: spacing.sm,
  },
  heroTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    fontWeight: '700',
    color: colors.white,
    lineHeight: 30,
  },
  content: {
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  heading: {
    ...typography.heading,
    textAlign: 'center',
    marginBottom: spacing.sm,
    letterSpacing: -0.5,
  },
  subtitle: {
    ...typography.body,
    color: colors.secondaryText,
    textAlign: 'center',
    marginBottom: spacing.xl,
    maxWidth: 320,
    lineHeight: 24,
  },
  primaryAction: {
    width: '100%',
    marginBottom: spacing.xl + spacing.base,
  },
  cards: {
    width: '100%',
    gap: spacing.base,
  },
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: 'rgba(249, 248, 246, 0.95)',
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.base,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  tabLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    fontWeight: '500',
    color: colors.secondaryText,
    letterSpacing: 0.2,
  },
  tabActive: {
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
    color: colors.primary,
  },
});
