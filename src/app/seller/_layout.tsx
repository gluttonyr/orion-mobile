import { Redirect, Tabs } from "expo-router";
import { useAuth } from "@/features/auth/hooks";
import { SubscriptionProvider } from "@/features/seller/subscription-context";
import { WalletProvider } from "@/features/seller/wallet-context";
import { StoreProvider } from "@/features/seller/boutique-context";
import { makeFloatingTabBar } from "@/components/orion/FloatingTabBar";

const SellerTabBar = makeFloatingTabBar([
  { name: "index", label: "Accueil", icon: "grid" },
  { name: "products", label: "Produits", icon: "cube" },
  { name: "orders", label: "Ventes", icon: "receipt" },
  { name: "opportunities", label: "Opportunités", icon: "briefcase" },
  { name: "shop", label: "Étal", icon: "storefront" },
  { name: "messages", label: "Messages", icon: "chatbubbles" },
]);

export default function SellerLayout() {
  const { isAuthenticated, isLoading, isSeller } = useAuth();

  if (isLoading) return null;
  if (!isAuthenticated) return <Redirect href="/login" />;
  if (!isSeller) return <Redirect href="/" />;

  return (
    <SubscriptionProvider>
      <WalletProvider>
        <StoreProvider>
          <Tabs
            tabBar={SellerTabBar}
            screenOptions={{ headerShown: false }}
          >
            <Tabs.Screen
              name="index"
              options={{
                title: "Dashboard",
              }}
            />
            <Tabs.Screen
              name="products"
              options={{
                title: "Produits",
              }}
            />
            <Tabs.Screen
              name="orders"
              options={{
                title: "Commandes",
              }}
            />
            <Tabs.Screen
              name="opportunities"
              options={{
                title: "Opportunités",
              }}
            />
            <Tabs.Screen
              name="shop"
              options={{
                title: "Boutique",
              }}
            />
            <Tabs.Screen
              name="messages"
              options={{
                title: "Messages",
              }}
            />

            {/* Accessibles par navigation, sans onglet dédié */}
            <Tabs.Screen name="wallet" options={{ href: null }} />
            <Tabs.Screen name="subscription" options={{ href: null }} />
            <Tabs.Screen name="analytics" options={{ href: null }} />
            <Tabs.Screen name="profile" options={{ href: null }} />
          </Tabs>
        </StoreProvider>
      </WalletProvider>
    </SubscriptionProvider>
  );
}
