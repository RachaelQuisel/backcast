import { Stack, usePathname } from 'expo-router';
import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  AtkinsonHyperlegibleNext_400Regular,
  AtkinsonHyperlegibleNext_500Medium,
  AtkinsonHyperlegibleNext_600SemiBold,
  AtkinsonHyperlegibleNext_700Bold,
  AtkinsonHyperlegibleNext_800ExtraBold,
} from '@expo-google-fonts/atkinson-hyperlegible-next';
import { useUserStore } from '@/store/user-store';

export { ErrorBoundary } from '@/components/error-boundary';

export default function RootLayout() {
  const initialize = useUserStore((s) => s.initialize);
  const pathname = usePathname();

  // Weights used by `Type` in constants/theme.ts. Rendering is not blocked
  // while they load: text shows in the system font for the first frames
  // instead of the app rendering nothing, which would also break static web
  // rendering (Expo embeds these fonts in the exported HTML).
  useFonts({
    AtkinsonHyperlegibleNext_400Regular,
    AtkinsonHyperlegibleNext_500Medium,
    AtkinsonHyperlegibleNext_600SemiBold,
    AtkinsonHyperlegibleNext_700Bold,
    AtkinsonHyperlegibleNext_800ExtraBold,
  });

  // The privacy policy is a public page (App Store reviewers open its URL), so
  // landing on it directly must not create an anonymous account. Any other
  // route starts the session; initialize() ignores repeat calls.
  const isPublicPage = pathname === '/privacy';
  useEffect(() => {
    if (!isPublicPage) initialize();
  }, [initialize, isPublicPage]);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#0A0A0F' },
          animation: 'slide_from_right',
        }}
      />
    </>
  );
}
