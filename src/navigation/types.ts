import { MediaAsset } from '../services/mediaService';

export type RootStackParamList = {
  Home: undefined;
  RevisitMemories: undefined;
  ImmersiveMemories: { assets: MediaAsset[]; startIndex: number };
  RandomMemories: undefined;
  Favorites: undefined;
  FolderBrowser: undefined;
  FolderDetail: { albumName: string; albumId: string };
  DeletionReview: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
