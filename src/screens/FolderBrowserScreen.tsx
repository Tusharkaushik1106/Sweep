import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Dimensions,
  Image,
  Pressable,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, typography, spacing } from '../theme';
import { RootStackParamList } from '../navigation/types';
import {
  getAlbums,
  getMediaByAlbum,
  requestGalleryPermission,
  AlbumInfo,
} from '../services/galleryService';

type Nav = NativeStackNavigationProp<RootStackParamList, 'FolderBrowser'>;

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_GAP = spacing.md;
const CARD_WIDTH = (SCREEN_W - spacing.base * 2 - CARD_GAP) / 2;

// How many albums to fetch previews for per batch
const PREVIEW_BATCH_SIZE = 6;

interface FolderData extends AlbumInfo {
  previews: string[];
}

export default function FolderBrowserScreen() {
  const navigation = useNavigation<Nav>();
  const [folders, setFolders] = useState<FolderData[]>([]);
  const [loading, setLoading] = useState(true);
  const loadedPreviews = useRef(new Set<string>());

  const loadFolders = useCallback(async () => {
    setLoading(true);
    const granted = await requestGalleryPermission();
    if (!granted) {
      setLoading(false);
      return;
    }

    const albums = await getAlbums();
    const nonEmpty = albums
      .filter((a) => a.assetCount > 0)
      .sort((a, b) => b.assetCount - a.assetCount);

    // Initialize folders without previews so the list renders immediately
    const initial: FolderData[] = nonEmpty.map((a) => ({ ...a, previews: [] }));
    setFolders(initial);
    setLoading(false);

    // Fetch previews in batches to avoid flooding the API
    for (let i = 0; i < nonEmpty.length; i += PREVIEW_BATCH_SIZE) {
      const batch = nonEmpty.slice(i, i + PREVIEW_BATCH_SIZE);
      const results = await Promise.all(
        batch.map(async (album) => {
          if (loadedPreviews.current.has(album.id)) return null;
          loadedPreviews.current.add(album.id);
          try {
            const page = await getMediaByAlbum(album.title, 4);
            return { id: album.id, uris: page.assets.map((a) => a.uri) };
          } catch {
            return { id: album.id, uris: [] as string[] };
          }
        }),
      );

      setFolders((prev) =>
        prev.map((f) => {
          const match = results.find((r) => r && r.id === f.id);
          return match ? { ...f, previews: match.uris } : f;
        }),
      );
    }
  }, []);

  useEffect(() => {
    loadFolders();
  }, [loadFolders]);

  const openFolder = useCallback(
    (folder: FolderData) => {
      navigation.navigate('FolderDetail', {
        albumName: folder.title,
        albumId: folder.id,
      });
    },
    [navigation],
  );

  const renderCollage = useCallback((previews: string[], id: string) => {
    if (previews.length === 0) {
      return (
        <View style={[styles.collage, styles.emptyCollage]}>
          <MaterialIcons name="folder" size={40} color={colors.border} />
        </View>
      );
    }

    if (previews.length === 1) {
      return (
        <Image source={{ uri: previews[0] }} style={styles.collage} resizeMode="cover" key={`${id}-0`} />
      );
    }

    if (previews.length === 2) {
      return (
        <View style={styles.collage}>
          <Image source={{ uri: previews[0] }} style={styles.collageHalf} resizeMode="cover" key={`${id}-0`} />
          <Image source={{ uri: previews[1] }} style={styles.collageHalf} resizeMode="cover" key={`${id}-1`} />
        </View>
      );
    }

    return (
      <View style={styles.collage}>
        <View style={styles.collageRow}>
          <Image source={{ uri: previews[0] }} style={styles.collageQuad} resizeMode="cover" key={`${id}-0`} />
          <Image source={{ uri: previews[1] }} style={styles.collageQuad} resizeMode="cover" key={`${id}-1`} />
        </View>
        <View style={styles.collageRow}>
          <Image source={{ uri: previews[2] }} style={styles.collageQuad} resizeMode="cover" key={`${id}-2`} />
          {previews[3] ? (
            <Image source={{ uri: previews[3] }} style={styles.collageQuad} resizeMode="cover" key={`${id}-3`} />
          ) : (
            <View style={[styles.collageQuad, styles.emptyQuad]} />
          )}
        </View>
      </View>
    );
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: FolderData }) => (
      <Pressable
        style={styles.card}
        onPress={() => openFolder(item)}
      >
        {renderCollage(item.previews, item.id)}
        <View style={styles.cardInfo}>
          <Text style={styles.folderName} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.photoCount}>
            {item.assetCount} {item.assetCount === 1 ? 'item' : 'items'}
          </Text>
        </View>
      </Pressable>
    ),
    [openFolder, renderCollage],
  );

  const keyExtractor = useCallback((item: FolderData) => item.id, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back" size={24} color={colors.primaryText} />
        </Pressable>
        <Text style={styles.headerTitle}>Folders</Text>
        <View style={styles.headerBtn} />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : folders.length === 0 ? (
        <View style={styles.centered}>
          <MaterialIcons name="folder-open" size={48} color={colors.border} />
          <Text style={[typography.body, { marginTop: spacing.base, color: colors.secondaryText }]}>
            No albums found
          </Text>
        </View>
      ) : (
        <FlatList
          data={folders}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          // Performance: only render items near the viewport
          windowSize={5}
          maxToRenderPerBatch={6}
          initialNumToRender={8}
          removeClippedSubviews
          getItemLayout={(_data, index) => ({
            length: CARD_WIDTH + CARD_GAP + spacing.md + 40, // approx card height
            offset: (CARD_WIDTH + CARD_GAP + spacing.md + 40) * Math.floor(index / 2),
            index,
          })}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingTop: spacing.xl + spacing.base,
    paddingBottom: spacing.sm,
  },
  headerBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    fontWeight: '700',
    color: colors.primaryText,
    letterSpacing: -0.2,
  },
  list: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.xl,
  },
  row: {
    gap: CARD_GAP,
    marginBottom: CARD_GAP,
  },
  card: {
    width: CARD_WIDTH,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.card,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  collage: {
    width: '100%',
    aspectRatio: 1,
    overflow: 'hidden',
  },
  emptyCollage: {
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  collageHalf: {
    flex: 1,
  },
  collageRow: {
    flex: 1,
    flexDirection: 'row',
  },
  collageQuad: {
    flex: 1,
  },
  emptyQuad: {
    backgroundColor: colors.primaryLight,
  },
  cardInfo: {
    padding: spacing.md,
  },
  folderName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    fontWeight: '600',
    color: colors.primaryText,
    marginBottom: 2,
  },
  photoCount: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    fontWeight: '500',
    color: colors.secondaryText,
  },
});
