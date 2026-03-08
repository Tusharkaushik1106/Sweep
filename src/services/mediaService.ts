/**
 * Re-exports from galleryService for backward compatibility.
 *
 * All new code should import directly from './galleryService'.
 * This file bridges the old `MediaAsset` type name and function signatures
 * used by existing screens / hooks.
 */

export type { GalleryAsset as MediaAsset } from './galleryService';

export {
  requestGalleryPermission as requestPermission,
  getAllMedia,
  getRandomMedia,
  getMediaByAlbum,
  getAlbums,
  formatDate,
  getTimeAgo,
} from './galleryService';

/**
 * Legacy wrapper — screens that call getRecentPhotos keep working.
 * Delegates to getAllMedia which now includes both photos and videos.
 */
export { getAllMedia as getRecentPhotos } from './galleryService';

/**
 * Legacy wrapper — screens that call getRandomPhotos keep working.
 */
export { getRandomMedia as getRandomPhotos } from './galleryService';
