import { create } from 'zustand';

interface MediaStore {
  /** Record of asset IDs marked as favorites. */
  favorites: Record<string, boolean>;
  /** Record of asset IDs marked for deletion (not yet deleted). */
  markedForDeletion: Record<string, boolean>;

  addFavorite: (id: string) => void;
  removeFavorite: (id: string) => void;
  toggleFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;

  markForDeletion: (id: string) => void;
  undoDeletion: (id: string) => void;
  isMarkedForDeletion: (id: string) => boolean;

  /** Clear all deletion marks (e.g. after user confirms or cancels bulk delete). */
  clearDeletionMarks: () => void;
  /** Get all asset IDs currently marked for deletion. */
  getDeletionQueue: () => string[];
}

export const useMediaStore = create<MediaStore>((set, get) => ({
  favorites: {},
  markedForDeletion: {},

  addFavorite: (id) =>
    set((state) => ({
      favorites: { ...state.favorites, [id]: true },
    })),

  removeFavorite: (id) =>
    set((state) => {
      const next = { ...state.favorites };
      delete next[id];
      return { favorites: next };
    }),

  toggleFavorite: (id) => {
    if (get().isFavorite(id)) {
      get().removeFavorite(id);
    } else {
      get().addFavorite(id);
    }
  },

  isFavorite: (id) => !!get().favorites[id],

  markForDeletion: (id) =>
    set((state) => ({
      markedForDeletion: { ...state.markedForDeletion, [id]: true },
    })),

  undoDeletion: (id) =>
    set((state) => {
      const next = { ...state.markedForDeletion };
      delete next[id];
      return { markedForDeletion: next };
    }),

  isMarkedForDeletion: (id) => !!get().markedForDeletion[id],

  clearDeletionMarks: () => set({ markedForDeletion: {} }),

  getDeletionQueue: () => Object.keys(get().markedForDeletion),
}));
