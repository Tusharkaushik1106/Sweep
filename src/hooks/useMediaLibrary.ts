import { useState, useEffect, useCallback, useRef } from 'react';
import {
  GalleryAsset,
  GalleryPage,
  requestGalleryPermission,
  getAllMedia,
  getRandomMedia,
  getMediaByAlbum,
} from '../services/galleryService';

export type GalleryMode = 'recent' | 'random' | 'album';

interface UseMediaLibraryOptions {
  mode?: GalleryMode;
  pageSize?: number;
  albumName?: string;
}

const MAX_RESIDENT = 200;
const TRIM_KEEP_RADIUS = 80;

export function useMediaLibrary(
  modeOrOptions: GalleryMode | UseMediaLibraryOptions = 'recent',
  legacyPageSize?: number,
) {
  const opts: UseMediaLibraryOptions =
    typeof modeOrOptions === 'string'
      ? { mode: modeOrOptions, pageSize: legacyPageSize }
      : modeOrOptions;

  const { mode = 'recent', pageSize = 50, albumName } = opts;

  const [assets, setAssets] = useState<GalleryAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const [endCursor, setEndCursor] = useState<string | undefined>();
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [trimmedFront, setTrimmedFront] = useState(0);

  const fetchingRef = useRef(false);
  const endCursorRef = useRef<string | undefined>();
  const hasMoreRef = useRef(true);
  const initializedRef = useRef(false);

  // Keep refs in sync
  endCursorRef.current = endCursor;
  hasMoreRef.current = hasMore;

  // Run once on mount
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        console.log('[useMediaLibrary] init, mode=', mode);
        const granted = await requestGalleryPermission();
        console.log('[useMediaLibrary] permission granted=', granted);
        if (cancelled) return;
        setHasPermission(granted);

        if (!granted) {
          setLoading(false);
          return;
        }

        fetchingRef.current = true;

        if (mode === 'random') {
          const items = await getRandomMedia(pageSize);
          console.log('[useMediaLibrary] random items:', items.length);
          if (cancelled) return;
          setAssets(items);
          setHasMore(false);
          setTotalCount(items.length);
        } else {
          let page: GalleryPage | null = null;
          if (mode === 'album' && albumName) {
            page = await getMediaByAlbum(albumName, pageSize);
          } else {
            page = await getAllMedia(pageSize);
          }
          console.log('[useMediaLibrary] page:', page?.assets.length, 'total:', page?.totalCount);
          if (cancelled) return;
          if (page) {
            setAssets(page.assets);
            setEndCursor(page.endCursor);
            setHasMore(page.hasNextPage);
            setTotalCount(page.totalCount);
          }
        }
      } catch (e) {
        console.warn('[useMediaLibrary] init error:', e);
      } finally {
        if (!cancelled) {
          setLoading(false);
          fetchingRef.current = false;
        }
      }
    }

    init();

    // Safety timeout
    const timeout = setTimeout(() => {
      if (!cancelled) {
        setLoading(false);
        fetchingRef.current = false;
      }
    }, 8000);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMore = useCallback(async () => {
    if (!hasMoreRef.current || fetchingRef.current || mode === 'random') return;
    fetchingRef.current = true;
    setLoading(true);
    try {
      let page: GalleryPage | null = null;
      if (mode === 'album' && albumName) {
        page = await getMediaByAlbum(albumName, pageSize, endCursorRef.current);
      } else {
        page = await getAllMedia(pageSize, endCursorRef.current);
      }
      if (page) {
        setAssets((prev) => [...prev, ...page!.assets]);
        setEndCursor(page.endCursor);
        setHasMore(page.hasNextPage);
      }
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, [mode, pageSize, albumName]);

  const trimAround = useCallback((cursorIndex: number) => {
    setAssets((prev) => {
      if (prev.length <= MAX_RESIDENT) return prev;
      const localIdx = cursorIndex;
      const removeCount = Math.max(0, localIdx - TRIM_KEEP_RADIUS);
      if (removeCount <= 0) return prev;
      setTrimmedFront((f) => f + removeCount);
      return prev.slice(removeCount);
    });
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    fetchingRef.current = true;
    try {
      let page: GalleryPage | null = null;
      if (mode === 'album' && albumName) {
        page = await getMediaByAlbum(albumName, pageSize);
      } else if (mode === 'recent') {
        page = await getAllMedia(pageSize);
      }
      if (page) {
        setAssets(page.assets);
        setEndCursor(page.endCursor);
        setHasMore(page.hasNextPage);
        setTotalCount(page.totalCount);
      }
      setTrimmedFront(0);
    } finally {
      setRefreshing(false);
      fetchingRef.current = false;
    }
  }, [mode, pageSize, albumName]);

  return {
    assets,
    loading,
    refreshing,
    hasPermission,
    hasMore,
    totalCount,
    trimmedFront,
    loadMore,
    refresh,
    trimAround,
  };
}
