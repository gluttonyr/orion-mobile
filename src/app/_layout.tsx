import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "@/features/auth/hooks";
import { CartProvider } from "@/store/cart-store";
import { ImageProvider } from "@/store/image-store";
import { LiveProvider } from "@/features/live/LiveContext";
import { ThemeModeProvider, useThemeMode } from "@/store/theme-mode";
import { NotificationsProvider } from "@/store/notifications-store";
import { ToastProvider } from "@/store/toast-store";
import { PushNotifications } from "@/features/notifications/PushNotifications";
import { AppSplash } from "@/components/AppSplash";
import { useFonts } from "expo-font";
import { urbanistFonts } from "@/components/ui/OrionText";

function ThemeStatusBar() {
  const { mode } = useThemeMode();
  return <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />;
}

export default function RootLayout() {
  // Police Urbanist (celle du site) : le texte s'affiche dans la police système le temps du chargement.
  useFonts(urbanistFonts);
  return (
    <ThemeModeProvider><ToastProvider><AuthProvider><NotificationsProvider>
      <LiveProvider>
        <ImageProvider>
          <CartProvider>
            <ThemeStatusBar />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="(client)" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="seller" />
              <Stack.Screen name="livreur" />
            </Stack>
            <PushNotifications />
            <AppSplash />
          </CartProvider>
        </ImageProvider>
      </LiveProvider>
    </NotificationsProvider></AuthProvider></ToastProvider></ThemeModeProvider>
  );
}
