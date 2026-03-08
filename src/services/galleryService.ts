import * as MediaLibrary from 'expo-media-library';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface GalleryAsset {
  id: string;
  uri: string;
  filename: string;
  mediaType: 'photo' | 'video' | 'unknown';
  width: number;
  height: number;
  creationTime: number;
  modificationTime: number;
  duration: number;
  albumId?: string;
  location?: {
    latitude: number;
    longitude: number;
  };
}

export interface GalleryPage {
  assets: GalleryAsset[];
  endCursor: string;
  hasNextPage: boolean;
  totalCount: number;
}

export interface AlbumInfo {
  id: string;
  title: string;
  assetCount: number;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const MEDIA_TYPES = [MediaLibrary.MediaType.photo];

function mapAsset(asset: MediaLibrary.Asset, albumId?: string): GalleryAsset {
  const loc = (asset as any).location;
  return {
    id: asset.id,
    uri: asset.uri,
    filename: asset.filename,
    mediaType:
      asset.mediaType === 'photo'
        ? 'photo'
        : asset.mediaType === 'video'
          ? 'video'
          : 'unknown',
    width: asset.width,
    height: asset.height,
    creationTime: asset.creationTime,
    modificationTime: asset.modificationTime,
    duration: asset.duration,
    albumId,
    location: loc
      ? { latitude: loc.latitude, longitude: loc.longitude }
      : undefined,
  };
}

// ---------------------------------------------------------------------------
// Permission
// ---------------------------------------------------------------------------

export async function requestGalleryPermission(): Promise<boolean> {
  try {
    console.log('[gallery] requesting permission...');
    // expo-media-library v18 in Expo Go crashes on permission calls
    // because AUDIO permission is missing from manifest.
    // Workaround: try to fetch 1 asset — if it works, we have permission.
    const probe = await MediaLibrary.getAssetsAsync({ first: 1 });
    console.log('[gallery] probe success, totalCount:', probe.totalCount);
    return true;
  } catch (e) {
    console.warn('[gallery] probe failed, trying permission request...');
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      return status === 'granted';
    } catch (e2) {
      console.warn('[gallery] permission request also failed:', e2);
      // Last resort: assume permission granted if user set it in settings
      return false;
    }
  }
}

export async function checkGalleryPermission(): Promise<boolean> {
  try {
    const { status, accessPrivileges } = await MediaLibrary.getPermissionsAsync();
    return status === 'granted' || accessPrivileges === 'limited';
  } catch (e) {
    return false;
  }
}

// ---------------------------------------------------------------------------
// getAllMedia
//
// Paginated fetch of all photos + videos sorted by creation time (newest
// first). Uses cursor-based pagination so the caller never needs to load
// everything into memory at once.
// ---------------------------------------------------------------------------

export async function getAllMedia(
  pageSize: number = 50,
  after?: string,
): Promise<GalleryPage> {
  const result = await MediaLibrary.getAssetsAsync({
    first: pageSize,
    after,
    sortBy: [MediaLibrary.SortBy.creationTime],
    mediaType: MEDIA_TYPES,
  });

  return {
    assets: result.assets.map((a) => mapAsset(a)),
    endCursor: result.endCursor,
    hasNextPage: result.hasNextPage,
    totalCount: result.totalCount,
  };
}

// ---------------------------------------------------------------------------
// getRandomMedia
//
// Returns `count` randomly selected assets from the device gallery.
//
// Strategy for large galleries:
//   1. Get the total asset count (cheap — only fetches 1 item).
//   2. Pick `count` random page offsets spread across the library.
//   3. Fetch a small window at each offset and pick one asset from it.
//
// This avoids loading hundreds/thousands of assets into memory just to
// shuffle them. For libraries < 500 items the simpler bulk approach is used.
// ---------------------------------------------------------------------------

const RANDOM_BULK_THRESHOLD = 500;

export async function getRandomMedia(count: number = 20): Promise<GalleryAsset[]> {
  // Quick count check
  const probe = await MediaLibrary.getAssetsAsync({
    first: 1,
    mediaType: MEDIA_TYPES,
  });

  const total = probe.totalCount;
  if (total === 0) return [];

  // Small library — bulk load + shuffle
  if (total <= RANDOM_BULK_THRESHOLD) {
    const all = await MediaLibrary.getAssetsAsync({
      first: total,
      sortBy: [MediaLibrary.SortBy.creationTime],
      mediaType: MEDIA_TYPES,
    });
    return shufflePick(all.assets, count);
  }

  // Large library — sparse sampling via random page offsets
  const picked = new Map<string, MediaLibrary.Asset>();
  const attempts = count * 3; // over-sample to handle dupes

  for (let i = 0; i < attempts && picked.size < count; i++) {
    const offset = Math.floor(Math.random() * total);
    try {
      const windowSize = Math.min(20, total - offset);
      const page = await MediaLibrary.getAssetsAsync({
        first: Math.max(1, windowSize),
        sortBy: [MediaLibrary.SortBy.creationTime],
        mediaType: MEDIA_TYPES,
      });
      if (page.assets.length > 0) {
        const asset = page.assets[Math.floor(Math.random() * page.assets.length)];
        if (!picked.has(asset.id)) {
          picked.set(asset.id, asset);
        }
      }
    } catch {
      // Skip failed page reads
    }
  }

  return [...picked.values()].map((a) => mapAsset(a));
}

function shufflePick(assets: MediaLibrary.Asset[], count: number): GalleryAsset[] {
  // Fisher-Yates partial shuffle — only shuffle `count` elements
  const arr = [...assets];
  const n = Math.min(count, arr.length);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(Math.random() * (arr.length - i));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, n).map((a) => mapAsset(a));
}

// ---------------------------------------------------------------------------
// getMediaByAlbum
//
// Fetches paginated assets from a specific album. Accepts either an album
// name (looked up via getAlbumsAsync) or a direct album ID.
// ---------------------------------------------------------------------------

export async function getMediaByAlbum(
  albumName: string,
  pageSize: number = 50,
  after?: string,
): Promise<GalleryPage> {
  const album = await resolveAlbum(albumName);

  if (!album) {
    return { assets: [], endCursor: '', hasNextPage: false, totalCount: 0 };
  }

  const result = await MediaLibrary.getAssetsAsync({
    first: pageSize,
    after,
    album: album.id,
    sortBy: [MediaLibrary.SortBy.creationTime],
    mediaType: MEDIA_TYPES,
  });

  return {
    assets: result.assets.map((a) => mapAsset(a, album.id)),
    endCursor: result.endCursor,
    hasNextPage: result.hasNextPage,
    totalCount: result.totalCount,
  };
}

// ---------------------------------------------------------------------------
// Album helpers
// ---------------------------------------------------------------------------

let _albumCache: MediaLibrary.Album[] | null = null;

async function resolveAlbum(nameOrId: string): Promise<MediaLibrary.Album | undefined> {
  if (!_albumCache) {
    _albumCache = await MediaLibrary.getAlbumsAsync({ includeSmartAlbums: true });
  }
  return _albumCache.find(
    (a) => a.id === nameOrId || a.title.toLowerCase() === nameOrId.toLowerCase(),
  );
}

export async function getAlbums(): Promise<AlbumInfo[]> {
  const albums = await MediaLibrary.getAlbumsAsync({ includeSmartAlbums: true });
  _albumCache = albums;
  return albums.map((a) => ({
    id: a.id,
    title: a.title,
    assetCount: a.assetCount ?? 0,
  }));
}

export function invalidateAlbumCache(): void {
  _albumCache = null;
}

// ---------------------------------------------------------------------------
// Formatting utilities
// ---------------------------------------------------------------------------

export function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getTimeAgo(timestamp: number): string {
  const days = Math.floor((Date.now() - timestamp) / (1000 * 60 * 60 * 24));
  if (days < 1) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) {
    const w = Math.floor(days / 7);
    return `${w} week${w !== 1 ? 's' : ''} ago`;
  }
  if (days < 365) {
    const m = Math.floor(days / 30);
    return `${m} month${m !== 1 ? 's' : ''} ago`;
  }
  const y = Math.floor(days / 365);
  return `${y} year${y !== 1 ? 's' : ''} ago`;
}
