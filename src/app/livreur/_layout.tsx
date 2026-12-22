import { Redirect, Stack } from "expo-router";
import { useAuth } from "@/features/auth/hooks";

/** Espace réservé aux comptes livreur créés par un gestionnaire de livraison. */
export default function CourierLayout() {
  const { isAuthenticated, isLoading, user } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated) return <Redirect href="/login" />;
  if (user?.role !== "LIVREUR") return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
