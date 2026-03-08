import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  Pressable,
  Alert,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';
import { colors, spacing } from '../theme';
import { useMediaStore } from '../store/mediaStore';

const { width: SCREEN_W } = Dimensions.get('window');
const COLUMN_COUNT = 3;
const GAP = 2;
const THUMB_SIZE = (SCREEN_W - GAP * (COLUMN_COUNT + 1)) / COLUMN_COUNT;

export default function DeletionReviewScreen() {
  const navigation = useNavigation();
  const { markedForDeletion, undoDeletion, clearDeletionMarks, getDeletionQueue } = useMediaStore();
  const [deleting, setDeleting] = useState(false);
  const [assets, setAssets] = useState<{ id: string; uri: string }[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Load asset URIs on mount
  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      const ids = getDeletionQueue();
      if (ids.length === 0) {
        setLoaded(true);
        return;
      }
      try {
        const result = await MediaLibrary.getAssetsAsync({
          first: 1000,
          mediaType: [MediaLibrary.MediaType.photo],
        });
        const idSet = new Set(ids);
        const matched = result.assets
          .filter((a) => idSet.has(a.id))
          .map((a) => ({ id: a.id, uri: a.uri }));
        if (!cancelled) setAssets(matched);
      } catch {
        // fallback: just show IDs without thumbnails
      }
      if (!cancelled) setLoaded(true);
    }
    load();
    return () => { cancelled = true; };
  }, [markedForDeletion]);

  const deletionIds = getDeletionQueue();

  const handleDeleteAll = useCallback(() => {
    Alert.alert(
      'Delete Photos',
      `Permanently delete ${deletionIds.length} photo${deletionIds.length !== 1 ? 's' : ''}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await MediaLibrary.deleteAssetsAsync(deletionIds);
              clearDeletionMarks();
              navigation.goBack();
            } catch (e) {
              Alert.alert('Error', 'Failed to delete some photos. Please try again.');
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  }, [deletionIds, clearDeletionMarks, navigation]);

  const handleUndo = useCallback((id: string) => {
    undoDeletion(id);
  }, [undoDeletion]);

  const handleClearAll = useCallback(() => {
    Alert.alert(
      'Clear All',
      'Remove all photos from the deletion queue? Nothing will be deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          onPress: () => {
            clearDeletionMarks();
          },
        },
      ],
    );
  }, [clearDeletionMarks]);

  const renderItem = useCallback(({ item }: { item: { id: string; uri: string } }) => (
    <View style={styles.thumbContainer}>
      <Image source={{ uri: item.uri }} style={styles.thumb} resizeMode="cover" />
      <Pressable style={styles.undoBtn} onPress={() => handleUndo(item.id)}>
        <MaterialIcons name="close" size={18} color="#fff" />
      </Pressable>
    </View>
  ), [handleUndo]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back" size={24} color={colors.primaryText} />
        </Pressable>
        <Text style={styles.headerTitle}>Review Deletions</Text>
        <Pressable style={styles.headerBtn} onPress={deletionIds.length > 0 ? handleClearAll : undefined}>
          <Text style={[styles.clearText, deletionIds.length === 0 && { opacity: 0.3 }]}>Clear</Text>
        </Pressable>
      </View>

      {/* Count */}
      <View style={styles.countBar}>
        <Text style={styles.countText}>
          {deletionIds.length} photo{deletionIds.length !== 1 ? 's' : ''} selected for deletion
        </Text>
      </View>

      {/* Grid */}
      {!loaded ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : assets.length === 0 ? (
        <View style={styles.centered}>
          <MaterialIcons name="delete-outline" size={64} color={colors.secondaryText} />
          <Text style={styles.emptyText}>No photos marked for deletion</Text>
          <Text style={styles.emptySubtext}>Swipe left on photos to add them here</Text>
        </View>
      ) : (
        <FlatList
          data={assets}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          numColumns={COLUMN_COUNT}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.row}
        />
      )}

      {/* Delete button */}
      {deletionIds.length > 0 && (
        <View style={styles.footer}>
          <Pressable
            style={[styles.deleteBtn, deleting && { opacity: 0.6 }]}
            onPress={handleDeleteAll}
            disabled={deleting}
          >
            {deleting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <MaterialIcons name="delete-forever" size={22} color="#fff" />
                <Text style={styles.deleteBtnText}>
                  Delete {deletionIds.length} Photo{deletionIds.length !== 1 ? 's' : ''}
                </Text>
              </>
            )}
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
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
    fontSize: 18,
    fontWeight: '700',
    color: colors.primaryText,
  },
  clearText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  countBar: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.base,
  },
  countText: { fontSize: 14, color: colors.secondaryText },
  grid: { paddingHorizontal: GAP },
  row: { gap: GAP, marginBottom: GAP },
  thumbContainer: { position: 'relative' },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: 4,
    backgroundColor: '#eee',
  },
  undoBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { fontSize: 18, fontWeight: '600', color: colors.primaryText },
  emptySubtext: { fontSize: 14, color: colors.secondaryText },
  footer: {
    padding: spacing.base,
    paddingBottom: spacing.xl + spacing.base,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DC3545',
    borderRadius: 14,
    height: 54,
    gap: 8,
  },
  deleteBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
