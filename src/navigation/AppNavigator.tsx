import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import {
  HomeScreen,
  RevisitMemoriesScreen,
  ImmersiveMemoriesScreen,
  RandomMemoriesScreen,
  FavoritesScreen,
  FolderBrowserScreen,
  FolderDetailScreen,
  DeletionReviewScreen,
} from '../screens';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Home"
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="RevisitMemories" component={RevisitMemoriesScreen} />
      <Stack.Screen
        name="ImmersiveMemories"
        component={ImmersiveMemoriesScreen}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen
        name="RandomMemories"
        component={RandomMemoriesScreen}
        options={{ animation: 'slide_from_bottom' }}
      />
      <Stack.Screen name="Favorites" component={FavoritesScreen} />
      <Stack.Screen name="FolderBrowser" component={FolderBrowserScreen} />
      <Stack.Screen name="FolderDetail" component={FolderDetailScreen} />
      <Stack.Screen name="DeletionReview" component={DeletionReviewScreen} />
    </Stack.Navigator>
  );
}
