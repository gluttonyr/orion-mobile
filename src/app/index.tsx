import {
  Bell,
  Briefcase,
  ArrowRight,
  ChevronRight,
  CirclePlay,
  FileText,
  Heart,
  Home,
  Info,
  LifeBuoy,
  LayoutGrid,
  MessageCircle,
  Package,
  Plus,
  Radio,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  ShieldCheck,
  Truck,
  UserRound,
  Video,
  X,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DashboardLayout } from '@/components/dashboard/layout';
import { DashboardHome } from '@/components/dashboard/screens/home';
import { StoresScreen } from '@/components/dashboard/screens/stores';
import { ProductsScreen } from '@/components/dashboard/screens/products';
import { SellerOrdersScreen, WalletScreen } from '@/components/dashboard/screens/wallet';
import { WithdrawalMethodsScreen } from '@/components/dashboard/screens/withdrawal';
import { OpportunitiesScreen } from '@/components/dashboard/screens/opportunities';
import { AnalyticsScreen } from '@/components/dashboard/screens/analytics';
import { MessagesScreen } from '@/components/dashboard/screens/messages';
import { ProfileScreen as DashboardProfile } from '@/components/dashboard/screens/profile';
import { ClientApplicationsScreen, ClientDashboardHome, ClientOrdersScreen } from '@/components/dashboard/screens/client';
import { SubscriptionsScreen } from '@/components/dashboard/screens/subscriptions';
import { AdminScreen } from '@/components/dashboard/screens/admin';
import { MarketplaceScreen as DashboardMarketplace } from '@/components/dashboard/screens/marketplace';
import type { DashboardScreen } from '@/components/dashboard/shared';
import { useAuth } from '@/features/auth/hooks';
import { useProducts } from '@/features/products/hooks';
import { useOpportunities } from '@/features/opportunities/hooks';
import { useCart } from '@/store/cart-store';
import { StoreProvider } from '@/features/seller/boutique-context';
import { WalletProvider } from '@/features/seller/wallet-context';
import { SubscriptionProvider } from '@/features/seller/subscription-context';
import { formatFcfa, toDesignOpportunity, toDesignProduct, uploadedImageUrl } from '@/features/redesign/mappers';
import { createApi } from '@/service/api.config';
import { useConversations } from '@/features/messages/hooks';
import { ShortComposer, ShortsFeed } from '@/features/shorts/ShortsMobile';

const publicSiteSettingsApi = createApi('site-settings');
type PublicSiteImages = { heroImages: string[]; carouselImages: string[] };
const imageList = (value: unknown): string[] => Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && item.length > 0) : [];
/** L'API peut omettre un champ (ex. « carouselImages » remplacé par « carouselProductIds ») : on ne fait jamais confiance à sa forme. */
const toSiteImages = (data: unknown): PublicSiteImages => {
  const record = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  return { heroImages: imageList(record.heroImages), carouselImages: imageList(record.carouselImages) };
};
import { LiveCenterScreen } from '@/features/live/LiveCenterScreen';
import type { ImagePickerAsset } from 'expo-image-picker';
import { LiveAvatar } from '@/components/LiveAvatar';
import { ManagerOnWebScreen } from '@/features/livreur/ManagerOnWebScreen';
import { getSellingProductPrice } from '@/features/products/pricing';
import { ThemeModeButton, useThemeMode } from '@/store/theme-mode';
import { useToast } from '@/store/toast-store';
import { pick, ui } from '@/constants/scheme';
import { GoldBar, MarketTag, Woven } from '@/components/orion/Motifs';
import { Pills, PricePill, RoundButton, ScreenTitle, StoryRing } from '@/components/orion/Vitrine';
import { boutiqueService } from '@/service/boutique.service';
import type { Boutique } from '@/model/model';
import { Text, TextInput } from '@/components/ui/OrionText';

const colors = {
  ink: ui.ink,
  muted: ui.muted,
  soft: ui.soft,
  line: ui.line,
  burgundy: ui.brand,
  burgundyDark: ui.brandDark,
  burgundySoft: ui.brandSoft,
  green: pick('#147A57', '#4FBF8A'),
  gold: pick('#E8A93A', '#E0A84B'),
  navy: '#07121E',
  surface: ui.surface,
  canvas: ui.canvas,
};

const photos = {
  shoes: 'https://images.pexels.com/photos/36463718/pexels-photo-36463718.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
};

type Tab = 'home' | 'marketplace' | 'shorts' | 'live' | 'profile';

function Logo({ light = false }: { light?: boolean }) {
  return (
    <View style={styles.logoWrap}>
      <Text style={[styles.logoOro, light && styles.logoLight]}>ORO</Text>
      <Text style={[styles.logoOrion, light && styles.logoLight]}>ORION</Text>
    </View>
  );
}

function Header({ onSearch, onNotifications, onOpenProfile }: { onSearch: () => void; onNotifications: () => void; onOpenProfile: () => void }) {
  const { user } = useAuth();
  const router = useRouter();
  return (
    <View style={styles.header}>
      <Logo />
      <View style={styles.headerActions}>
        <ThemeModeButton />
        <Pressable style={styles.iconButton} onPress={onSearch}>
          <Search size={20} color={colors.ink} strokeWidth={1.8} />
        </Pressable>
        {user ? <>
          <Pressable style={styles.iconButton} onPress={onNotifications}>
            <Bell size={20} color={colors.ink} strokeWidth={1.8} />
            <View style={styles.notificationDot} />
          </Pressable>
          <LiveAvatar size={36} onOfflinePress={onOpenProfile} />
        </> : <Pressable style={styles.loginPill} onPress={() => router.push('/login')} accessibilityRole="button"><UserRound size={16} color={ui.onBrand} /><Text style={styles.loginPillText}>Connexion</Text></Pressable>}
      </View>
    </View>
  );
}

function SectionTitle({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={styles.sectionHeading}>{title}</Text>
      {action ? <Pressable onPress={onPress}><Text style={styles.sectionAction}>{action}</Text></Pressable> : null}
    </View>
  );
}

function HomeScreen({ onTab, displayName, isSeller, onOpenWallet }: { onTab: (tab: Tab) => void; displayName: string; isSeller: boolean; onOpenProfile: () => void; onOpenOpportunities: () => void; onViewOpportunity: (id: string) => void; onOpenMessages: () => void; onOpenWallet: () => void }) {
  const router = useRouter();
  const { getTotalItems } = useCart();
  const { products: apiProducts, loading: productsLoading, error: productsError } = useProducts();
  const [siteImages, setSiteImages] = useState<PublicSiteImages>({ heroImages: [], carouselImages: [] });
  const [stores, setStores] = useState<Boutique[]>([]);
  const [category, setCategory] = useState('Tout');
  const products = apiProducts.map(toDesignProduct);
  const categories = ['Tout', ...Array.from(new Set(products.map((product) => product.category).filter(Boolean))).slice(0, 7)];
  const visible = products.filter((product) => category === 'Tout' || product.category === category);
  const featured = visible[0];
  const feed = visible.slice(1, 13);
  const heroImage = siteImages.heroImages.map(uploadedImageUrl).find(Boolean);
  const stalls = stores.filter((store) => store.active !== false).slice(0, 10).map((store) => {
    const firstItem = apiProducts.find((item) => item.boutiqueId === store.id || (item.boutiqueId == null && store.proprietaireId != null && item.proprietaireId === store.proprietaireId));
    return { store, image: uploadedImageUrl(store.logo) || (firstItem ? toDesignProduct(firstItem).image : '') };
  });
  const firstName = displayName.split(/\s+/)[0];
  useEffect(() => { let mounted = true; publicSiteSettingsApi.get('/').then(({ data }) => { if (mounted) setSiteImages(toSiteImages(data)); }).catch(() => undefined); return () => { mounted = false; }; }, []);
  useEffect(() => { let mounted = true; boutiqueService.getAll().then((rows) => { if (mounted) setStores(Array.isArray(rows) ? rows : []); }).catch(() => undefined); return () => { mounted = false; }; }, []);
  const openProduct = (id: string) => router.push(`/(client)/product/${id}` as any);
  const columns = [feed.filter((_, index) => index % 2 === 0), feed.filter((_, index) => index % 2 === 1)];
  const cartCount = getTotalItems();

  return (
    <ScrollView contentContainerStyle={styles.homeContent} showsVerticalScrollIndicator={false}>
      {/* En-tête : la marque, la recherche, le panier */}
      <View style={styles.homeHeader}>
        <View>
          <Text style={styles.wordmark}>Orion</Text>
          <Text style={styles.greeting}>{firstName ? `Bonjour ${firstName}` : 'Les boutiques d’ici'}</Text>
        </View>
        <View style={styles.headerActions}>
          <RoundButton label="Rechercher" onPress={() => onTab('marketplace')}><Search size={20} color={ui.ink} strokeWidth={2} /></RoundButton>
          <RoundButton label={`Panier, ${cartCount} article${cartCount > 1 ? 's' : ''}`} badge={cartCount} onPress={() => router.push('/(client)/cart' as any)}><ShoppingBag size={20} color={ui.ink} strokeWidth={1.9} /></RoundButton>
        </View>
      </View>

      {/* Les étals, comme des stories : le direct d'abord, puis les boutiques */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stories}>
        <StoryRing label="En direct" badge="Live" onPress={() => onTab('live')} icon={<Radio size={24} color={ui.gold} />} />
        {stalls.map(({ store, image }) => <StoryRing key={store.id} label={store.nom} uri={image || undefined} onPress={() => router.push(`/(client)/store/${store.id}` as any)} />)}
      </ScrollView>

      {categories.length > 1 ? <Pills items={categories.map((name) => ({ key: name, label: name }))} value={category} onChange={setCategory} style={styles.homePills} /> : null}

      {/* À la une : une grande photo */}
      {featured ? (
        <Pressable style={styles.featured} onPress={() => openProduct(featured.id)} accessibilityRole="button" accessibilityLabel={`Voir ${featured.name}`}>
          <Image source={{ uri: featured.image }} style={styles.featuredImage} />
          <View style={styles.featuredChip}><Text style={styles.featuredChipText}>À la une</Text></View>
          <View style={styles.featuredCard}>
            <View style={styles.flex}><Text style={styles.featuredName} numberOfLines={1}>{featured.name}</Text><Text style={styles.featuredMeta} numberOfLines={1}>{featured.category}</Text></View>
            <PricePill>{featured.price}</PricePill>
          </View>
        </Pressable>
      ) : heroImage ? (
        <View style={[styles.featured, styles.featuredPhoto]}><Image source={{ uri: heroImage }} style={[styles.featuredImage, styles.featuredContain]} /></View>
      ) : null}

      {/* Le fil en mosaïque */}
      {productsLoading ? <ActivityIndicator color={ui.brand} style={{ marginVertical: 24 }} /> : productsError ? <Text style={styles.emptyNote}>{productsError}</Text> : products.length === 0 ? (
        <View style={styles.emptyCard}><Store size={22} color={ui.brand} /><Text style={styles.emptyCardText}>Les boutiques d’ici préparent leurs vitrines. Revenez bientôt.</Text></View>
      ) : (
        <View style={styles.mosaic}>
          {columns.map((column, columnIndex) => (
            <View key={columnIndex} style={styles.mosaicColumn}>
              {column.map((product, index) => (
                <Pressable key={product.id} onPress={() => openProduct(product.id)} accessibilityRole="button" accessibilityLabel={`Voir ${product.name}`} style={[styles.tile, { height: (index + columnIndex) % 2 === 0 ? 200 : 150 }]}>
                  <Image source={{ uri: product.image }} style={styles.tileImage} />
                  <PricePill tone="white" style={styles.tilePrice}>{product.price}</PricePill>
                </Pressable>
              ))}
            </View>
          ))}
        </View>
      )}

      {/* Une seule invitation à vendre, discrète */}
      <Pressable style={styles.sellCard} onPress={isSeller ? onOpenWallet : () => router.push('/(auth)/register' as any)} accessibilityRole="button">
        <View style={styles.flex}>
          <Text style={styles.sellCardTitle}>{isSeller ? 'Votre étal sur Orion' : 'Vous vendez au marché ?'}</Text>
          <Text style={styles.sellCardText}>{isSeller ? 'Produits, commandes et gains au même endroit.' : 'Ouvrez votre boutique en quelques minutes.'}</Text>
        </View>
        <View style={styles.sellCardButton}><ArrowRight size={18} color={ui.onGold} /></View>
      </Pressable>
      <View style={styles.bottomSpace} />
    </ScrollView>
  );
}
function ShortsScreen({ refreshKey, onCreate }: { refreshKey: number; onCreate: () => void }) {
  return <ShortsFeed refreshKey={refreshKey} onCreate={onCreate} />;
}


function MarketplaceScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const { products: apiProducts, loading, error } = useProducts();
  const { addToCart, getTotalItems } = useCart();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Tout');
  const [favorites, setFavorites] = useState<string[]>([]);
  const products = apiProducts.map(toDesignProduct);
  const categories = ['Tout', ...Array.from(new Set(products.map((product) => product.category).filter(Boolean)))];
  const filtered = products.filter((product) => product.name.toLowerCase().includes(search.toLowerCase()) && (category === 'Tout' || product.category === category));
  const toggleFav = (id: string) => setFavorites((list) => list.includes(id) ? list.filter((f) => f !== id) : [...list, id]);
  const cartCount = getTotalItems();
  const add = (product: (typeof products)[number]) => {
    const item = apiProducts.find((entry) => String(entry.id) === product.id);
    if (!item) return;
    addToCart({ id: product.id, name: product.name, price: getSellingProductPrice(item), image: product.image, seller: 'Orion' });
    showToast(`${product.name} a été ajouté au panier.`);
  };

  return <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false} stickyHeaderIndices={[1]}>
    <ScreenTitle title="Le marché" subtitle="Les produits des boutiques d’ici." right={<RoundButton label={`Panier, ${cartCount} article${cartCount > 1 ? 's' : ''}`} badge={cartCount} onPress={() => router.push('/(client)/cart' as any)}><ShoppingBag size={20} color={ui.ink} strokeWidth={1.9} /></RoundButton>} />
    <View style={styles.searchSticky}>
      <View style={styles.searchField}><Search size={18} color={ui.muted} /><TextInput style={styles.searchInput} placeholder="Rechercher un produit" placeholderTextColor={ui.muted} value={search} onChangeText={setSearch} returnKeyType="search" />{search ? <Pressable onPress={() => setSearch('')} accessibilityLabel="Effacer la recherche" hitSlop={8}><X size={16} color={ui.muted} /></Pressable> : null}</View>
      {categories.length > 1 ? <Pills items={categories.map((name) => ({ key: name, label: name }))} value={category} onChange={setCategory} style={styles.marketPills} /> : null}
    </View>
    {loading ? <ActivityIndicator color={ui.brand} style={{ marginVertical: 28 }} /> : error ? <Text style={styles.emptyNote}>{error}</Text> : filtered.length === 0 ? (
      <View style={styles.emptyCard}><Search size={22} color={ui.brand} /><Text style={styles.emptyCardText}>{products.length ? 'Aucun produit ne correspond à votre recherche.' : 'Les boutiques d’ici arrivent sur Orion : leurs produits apparaîtront ici.'}</Text></View>
    ) : (
      <View style={styles.marketGrid}>
        {filtered.map((product) => (
          <View key={product.id} style={styles.marketCard}>
            <Pressable onPress={() => router.push(`/(client)/product/${product.id}` as any)} accessibilityRole="button" accessibilityLabel={`Voir ${product.name}`}>
              <View style={styles.marketPhoto}>
                <Image source={{ uri: product.image }} style={styles.tileImage} />
                <PricePill tone="white" style={styles.tilePrice}>{product.price}</PricePill>
              </View>
              <Text style={styles.marketName} numberOfLines={1}>{product.name}</Text>
              <Text style={styles.marketMeta} numberOfLines={1}>{product.regularPrice ? `Au lieu de ${product.regularPrice}` : product.category}</Text>
            </Pressable>
            <Pressable style={styles.favoriteB} onPress={() => toggleFav(product.id)} accessibilityRole="button" accessibilityLabel={favorites.includes(product.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'} hitSlop={6}><Heart size={17} color={ui.burgundy} fill={favorites.includes(product.id) ? ui.burgundy : 'transparent'} /></Pressable>
            <Pressable style={styles.addB} onPress={() => add(product)} accessibilityRole="button" accessibilityLabel={`Ajouter ${product.name} au panier`} hitSlop={6}><Plus size={20} color={ui.onGold} strokeWidth={2.6} /></Pressable>
          </View>
        ))}
      </View>
    )}
  </ScrollView>;
}
function SupportLinks() {
  const router = useRouter();
  const links: [string, typeof Store, string][] = [['Centre d’aide', LifeBuoy, '/(client)/support/help'], ['Conditions d’utilisation', FileText, '/(client)/support/conditions'], ['À propos d’Orion', Info, '/(client)/support/about']];
  return <View style={styles.menuGroup}>{links.map(([label, IconComponent, href], index) => <Pressable key={label} style={[styles.menuRow, index > 0 && styles.menuRowDivider]} onPress={() => router.push(href as any)} accessibilityRole="button"><View style={styles.menuIcon}><IconComponent size={19} color={ui.burgundy} /></View><Text style={styles.menuText}>{label}</Text><ChevronRight size={18} color={ui.muted} /></Pressable>)}</View>;
}
/** Profil sans compte : on invite à se connecter ou à créer un compte, comme le bouton « Connexion » du site. */
function GuestProfileScreen() {
  const router = useRouter();
  return <ScrollView contentContainerStyle={styles.tabContent}>
    <ScreenTitle title="Profil" subtitle="Vous naviguez sans compte." />
    <View style={styles.guestCard}>
      <StoryRing label="" icon={<UserRound size={26} color={ui.gold} />} />
      <Text style={styles.guestTitle}>Rejoignez le marché d’ici.</Text>
      <Text style={styles.guestText}>Un compte suffit pour commander, suivre vos achats, postuler aux missions ou ouvrir votre boutique.</Text>
      <Pressable style={styles.bigPrimary} onPress={() => router.push('/login')} accessibilityRole="button"><Text style={styles.bigPrimaryText}>Se connecter</Text></Pressable>
      <Pressable style={styles.bigGold} onPress={() => router.push('/register')} accessibilityRole="button"><Text style={styles.bigGoldText}>Créer un compte</Text></Pressable>
    </View>
    <Text style={styles.groupLabel}>Aide et informations</Text>
    <SupportLinks />
  </ScrollView>;
}

function ProfileScreen({ onTab, onDashboard, onLogout, displayName, isSeller }: { onTab: (tab: Tab) => void; onDashboard: () => void; onLogout: () => void; displayName: string; isSeller: boolean }) {
  const shortcuts: [string, typeof Store, Tab][] = [['Le marché', LayoutGrid, 'marketplace'], ['Mes shorts', CirclePlay, 'shorts'], ['Lives', Radio, 'live']];
  return <ScrollView contentContainerStyle={styles.tabContent}>
    <ScreenTitle title="Profil" />
    <View style={styles.profileCardB}>
      <LiveAvatar size={68} />
      <View style={styles.flex}><Text style={styles.profileNameB} numberOfLines={1}>{displayName}</Text><Text style={styles.profileRoleB}>{isSeller ? 'Commerçant Orion' : 'Membre Orion'}</Text></View>
    </View>
    <Pressable style={styles.sellCard} onPress={onDashboard} accessibilityRole="button">
      <View style={styles.flex}><Text style={styles.sellCardTitle}>{isSeller ? 'Mon étal' : 'Mon espace'}</Text><Text style={styles.sellCardText}>{isSeller ? 'Produits, commandes, gains et messages.' : 'Achats, messages et missions.'}</Text></View>
      <View style={styles.sellCardButton}><ArrowRight size={18} color={ui.onGold} /></View>
    </Pressable>
    <Text style={styles.groupLabel}>Raccourcis</Text>
    <View style={styles.menuGroup}>{shortcuts.map(([label, IconComponent, tab], index) => <Pressable key={label} style={[styles.menuRow, index > 0 && styles.menuRowDivider]} onPress={() => onTab(tab)} accessibilityRole="button"><View style={styles.menuIcon}><IconComponent size={19} color={ui.burgundy} /></View><Text style={styles.menuText}>{label}</Text><ChevronRight size={18} color={ui.muted} /></Pressable>)}</View>
    <Text style={styles.groupLabel}>Aide et informations</Text>
    <SupportLinks />
    <Pressable style={styles.logoutB} onPress={onLogout} accessibilityRole="button"><Text style={styles.logoutBText}>Se déconnecter</Text></Pressable>
  </ScrollView>;
}
export default function Index() {
  const { mode } = useThemeMode();
  const dark = mode === 'dark';
  const router = useRouter();
  const { isAuthenticated, isLoading, user, logout } = useAuth();
  const { open } = useLocalSearchParams<{ open?: string }>();
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>('home');
  const [clipVisible, setClipVisible] = useState(false);
  const [shortAsset, setShortAsset] = useState<ImagePickerAsset | null>(null);
  const [shortRefreshKey, setShortRefreshKey] = useState(0);
  const [showDashboard, setShowDashboard] = useState(false);
  const [dashScreen, setDashScreen] = useState<DashboardScreen>('home');
  const { width } = useWindowDimensions();
  const contentWidth = useMemo(() => Math.min(width, 480), [width]);
  const openClip = async () => {
    if (!user) { router.push('/login'); return; }
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Accès à la galerie', 'Autorise Orion à accéder à tes vidéos pour créer un Short.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsEditing: false, quality: 1 });
    if (result.canceled || !result.assets[0]) return;
    const selected = result.assets[0];
    if (selected.fileSize && selected.fileSize > 150 * 1024 * 1024) {
      Alert.alert('Vidéo trop volumineuse', 'La limite d’envoi est de 150 Mo. Choisis une vidéo plus légère.');
      return;
    }
    setShortAsset(selected);
    setClipVisible(true);
  };
  const closeComposer = () => setClipVisible(false);
  const onShortPublished = () => {
    setClipVisible(false);
    setTab('shorts');
    setShortRefreshKey((key) => key + 1);
  };
  const openDashboard = (target: DashboardScreen = 'home') => {
    if (!user) {
      router.push('/login');
      return;
    }
    if (user.role === 'ADMIN' && !['admin-users', 'admin-orders', 'admin-wallet', 'admin-settings', 'admin-store-categories'].includes(target)) {
      target = 'admin-users';
    } else if (user.role !== 'COMMERCANT' && !['home', 'applications', 'orders', 'messages', 'profile'].includes(target)) {
      Alert.alert('Section indisponible', 'Cette section est réservée aux comptes commerçants.');
      return;
    }
    setDashScreen(target);
    setShowDashboard(true);
  };
  // Lien profond « ?open=dashboard » (ex. bouton « Espace vendeur » du compte).
  useEffect(() => {
    if (open === 'dashboard' && user) openDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user?.id]);
  const logoutFromDashboard = () => { showToast('Vous êtes déconnecté.'); void logout(); };
  const goToPublicHome = () => { setTab('home'); setShowDashboard(false); };

  if (isLoading) return <SafeAreaView style={[styles.safeArea, dark && darkStyles.canvas]}><View style={styles.loading}><ActivityIndicator color={colors.burgundy} size="large" /></View></SafeAreaView>;
  // Un livreur n'utilise l'app que pour ses courses.
  if (user?.role === 'LIVREUR') return <Redirect href={'/livreur' as any} />;
  // Le gestionnaire de livraison travaille sur le site (premier mot de passe, commandes, livreurs).
  if (user?.role === 'GESTIONNAIRE_LIVRAISON') return <ManagerOnWebScreen name={user.prenom} onLogout={() => { showToast('Vous êtes déconnecté.'); void logout(); }} />;

  if (showDashboard) {
    const isSeller = user?.role === 'COMMERCANT';
    const isAdmin = user?.role === 'ADMIN';
    const dashContent = isAdmin ? <AdminScreen screen={dashScreen} />
      : !isSeller && dashScreen === 'home' ? <ClientDashboardHome onNavigate={setDashScreen} />
      : !isSeller && dashScreen === 'applications' ? <ClientApplicationsScreen />
      : !isSeller && dashScreen === 'orders' ? <ClientOrdersScreen />
      : isSeller && dashScreen === 'orders' ? <SellerOrdersScreen />
      : dashScreen === 'home' ? <DashboardHome onNavigate={setDashScreen} />
      : dashScreen === 'stores' ? <StoresScreen />
      : dashScreen === 'products' ? <ProductsScreen />
      : dashScreen === 'marketplace' ? <DashboardMarketplace />
      : dashScreen === 'wallet' ? <WalletScreen onNavigate={() => setDashScreen('withdrawal-methods')} />
      : dashScreen === 'withdrawal-methods' ? <WithdrawalMethodsScreen />
      : dashScreen === 'analytics' ? <AnalyticsScreen />
      : dashScreen === 'opportunities' ? <OpportunitiesScreen onOpenMessages={() => setDashScreen('messages')} />
      : dashScreen === 'subscriptions' ? <SubscriptionsScreen />
      : dashScreen === 'messages' ? <MessagesScreen />
      : <DashboardProfile />;
    return <SubscriptionProvider><WalletProvider><StoreProvider><SafeAreaView style={[styles.safeArea, dark && darkStyles.canvas]}><DashboardLayout active={dashScreen} onNavigate={setDashScreen} onHome={goToPublicHome} onExit={logoutFromDashboard}>{dashContent}</DashboardLayout></SafeAreaView></StoreProvider></WalletProvider></SubscriptionProvider>;
  }

  const displayName = user ? ([user.prenom, user.nom].filter(Boolean).join(' ') || user.email || 'Membre Orion') : '';
  const screen = tab === 'home' ? <HomeScreen onTab={setTab} displayName={displayName} isSeller={user?.role === 'COMMERCANT'} onOpenProfile={() => setTab('profile')} onOpenOpportunities={() => router.push('/(client)/opportunities')} onViewOpportunity={(id) => router.push(`/(client)/opportunities/${id}` as any)} onOpenMessages={() => !user ? router.push('/login') : user.role === 'COMMERCANT' ? openDashboard('messages') : router.push('/(client)/messages')} onOpenWallet={() => user?.role === 'COMMERCANT' ? openDashboard() : Alert.alert('Espace commerçant', 'Cette section est réservée aux comptes commerçants.')} /> : tab === 'shorts' ? <ShortsScreen refreshKey={shortRefreshKey} onCreate={() => { void openClip(); }} /> : tab === 'live' ? <LiveCenterScreen onCreateClip={openClip} onOpenProfile={() => setTab('profile')} /> : tab === 'marketplace' ? <MarketplaceScreen /> : !user ? <GuestProfileScreen /> : <ProfileScreen onTab={setTab} onDashboard={openDashboard} onLogout={() => { showToast('Vous êtes déconnecté.'); void logout(); }} displayName={displayName} isSeller={user?.role === 'COMMERCANT'} />;
  return <SafeAreaView style={[styles.safeArea, dark && darkStyles.canvas]}><View style={[styles.app, dark && darkStyles.canvas, { maxWidth: contentWidth }]}>{screen}<View style={styles.floatingNav}>{(() => {
  const tabs: { key: Tab | 'missions'; label: string; icon: typeof Home }[] = [{ key: 'home', label: 'Accueil', icon: Home }, { key: 'marketplace', label: 'Marché', icon: LayoutGrid }, { key: 'shorts', label: 'Shorts', icon: CirclePlay }, { key: 'missions', label: 'Missions', icon: Briefcase }, { key: 'profile', label: 'Profil', icon: UserRound }];
  const renderTab = (item: (typeof tabs)[number]) => { const Icon = item.icon; const active = tab === item.key; return <Pressable key={item.key} style={[styles.floatingItem, active && styles.floatingItemActive]} onPress={() => item.key === 'missions' ? router.push('/(client)/opportunities' as any) : setTab(item.key)} accessibilityRole="tab" accessibilityLabel={item.label} accessibilityState={{ selected: active }} android_ripple={null}><Icon size={20} color={active ? ui.onGold : '#F6DFE6'} strokeWidth={active ? 2.4 : 1.9} />{active ? <Text style={styles.floatingLabel} numberOfLines={1}>{item.label}</Text> : null}</Pressable>; };
  return <>{tabs.map(renderTab)}</>;
})()}</View></View><ShortComposer visible={clipVisible} asset={shortAsset} onClose={closeComposer} onPublished={onShortPublished} onChooseAnother={openClip} /></SafeAreaView>;
}

const styles = StyleSheet.create({
  tabContent: { paddingTop: 6, paddingBottom: 120 },
  searchSticky: { backgroundColor: ui.canvas, paddingTop: 10, paddingBottom: 8 },
  searchField: { marginHorizontal: 20, height: 52, borderRadius: 26, borderWidth: 1, borderColor: ui.line, backgroundColor: ui.surface, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18 },
  searchInput: { flex: 1, color: ui.ink, fontSize: 15, paddingVertical: 10 },
  marketPills: { paddingTop: 12 },
  marketGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 20, paddingTop: 10 },
  marketCard: { width: '47%', flexGrow: 1 },
  marketPhoto: { height: 190, borderRadius: 20, overflow: 'hidden', backgroundColor: ui.soft },
  marketName: { color: ui.ink, fontSize: 14, fontWeight: '800', marginTop: 8, paddingRight: 44 },
  marketMeta: { color: ui.muted, fontSize: 12, marginTop: 1, paddingRight: 44 },
  favoriteB: { position: 'absolute', top: 10, right: 10, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  addB: { position: 'absolute', right: 0, top: 198, width: 40, height: 40, borderRadius: 20, backgroundColor: ui.gold, alignItems: 'center', justifyContent: 'center' },
  guestCard: { marginHorizontal: 20, marginTop: 14, backgroundColor: ui.surface, borderRadius: 24, borderWidth: 1, borderColor: ui.line, padding: 20, alignItems: 'center' },
  guestTitle: { color: ui.ink, fontSize: 22, fontWeight: '800', textAlign: 'center', marginTop: 6 },
  guestText: { color: ui.muted, fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 6, marginBottom: 18 },
  bigPrimary: { alignSelf: 'stretch', height: 54, borderRadius: 27, backgroundColor: ui.burgundy, alignItems: 'center', justifyContent: 'center' },
  bigPrimaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  bigGold: { alignSelf: 'stretch', height: 54, borderRadius: 27, backgroundColor: ui.gold, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  bigGoldText: { color: ui.onGold, fontSize: 16, fontWeight: '800' },
  groupLabel: { color: ui.muted, fontSize: 13, fontWeight: '800', marginTop: 24, marginBottom: 8, marginHorizontal: 24 },
  menuGroup: { marginHorizontal: 20, backgroundColor: ui.surface, borderRadius: 20, borderWidth: 1, borderColor: ui.line, overflow: 'hidden' },
  menuRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14 },
  menuRowDivider: { borderTopWidth: 1, borderTopColor: ui.line },
  menuIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: ui.soft, alignItems: 'center', justifyContent: 'center' },
  menuText: { flex: 1, color: ui.ink, fontSize: 15, fontWeight: '700' },
  profileCardB: { flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 20, marginTop: 12 },
  profileNameB: { color: ui.ink, fontSize: 22, fontWeight: '800' },
  profileRoleB: { color: ui.goldDeep, fontSize: 13, fontWeight: '800', marginTop: 2 },
  logoutB: { marginHorizontal: 20, marginTop: 24, height: 52, borderRadius: 26, borderWidth: 1.5, borderColor: ui.line, alignItems: 'center', justifyContent: 'center' },
  logoutBText: { color: ui.brand, fontSize: 15, fontWeight: '800' },
  homeContent: { paddingTop: 6, paddingBottom: 120 },
  homeHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 10 },
  wordmark: { color: ui.brand, fontSize: 30, fontWeight: '800', letterSpacing: -1, lineHeight: 34 },
  greeting: { color: ui.muted, fontSize: 13, fontWeight: '600' },
  stories: { gap: 12, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 4 },
  homePills: { paddingTop: 16 },
  featured: { marginHorizontal: 20, marginTop: 16, height: 240, borderRadius: 24, overflow: 'hidden', backgroundColor: ui.soft },
  featuredPhoto: { backgroundColor: ui.surface, borderWidth: 1, borderColor: ui.line },
  featuredImage: { width: '100%', height: '100%' },
  featuredContain: { resizeMode: 'contain' },
  featuredChip: { position: 'absolute', top: 14, left: 14, backgroundColor: ui.gold, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  featuredChipText: { color: ui.onGold, fontSize: 12, fontWeight: '800' },
  featuredCard: { position: 'absolute', left: 12, right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10 },
  featuredName: { color: '#1E1719', fontSize: 15, fontWeight: '800' },
  featuredMeta: { color: '#6B5A60', fontSize: 12, marginTop: 1 },
  mosaic: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingTop: 12 },
  mosaicColumn: { flex: 1, gap: 12 },
  tile: { borderRadius: 20, overflow: 'hidden', backgroundColor: ui.soft },
  tileImage: { width: '100%', height: '100%' },
  tilePrice: { position: 'absolute', left: 10, bottom: 10 },
  emptyCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 20, marginTop: 16, backgroundColor: ui.surface, borderRadius: 20, borderWidth: 1, borderColor: ui.line, padding: 16 },
  emptyCardText: { flex: 1, color: ui.muted, fontSize: 14, lineHeight: 20 },
  sellCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 20, marginTop: 20, backgroundColor: '#3A0817', borderRadius: 22, padding: 16 },
  sellCardTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  sellCardText: { color: '#F6DFE6', fontSize: 13, marginTop: 2 },
  sellCardButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: ui.gold, alignItems: 'center', justifyContent: 'center' },
  floatingNav: { position: 'absolute', left: 16, right: 16, bottom: 16, height: 66, borderRadius: 33, backgroundColor: '#3A0817', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, shadowColor: '#1E030C', shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 12 },
  floatingItem: { height: 48, minWidth: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 12 },
  floatingItemActive: { backgroundColor: ui.gold, paddingHorizontal: 14 },
  floatingLabel: { color: ui.onGold, fontSize: 13, fontWeight: '800' },
  loginPill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, backgroundColor: ui.brand, paddingHorizontal: 14, paddingVertical: 9 },
  loginPillText: { color: ui.onBrand, fontSize: 13, fontWeight: '800' },
  guestHero: { borderRadius: 24, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 34, marginTop: 16, marginBottom: 16 },
  safeArea: { flex: 1, backgroundColor: ui.canvas },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  app: { flex: 1, width: '100%', alignSelf: 'center', backgroundColor: ui.canvas },
  flex: { flex: 1 },
  header: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logoWrap: { alignItems: 'flex-start' },
  logoOro: { color: colors.burgundy, fontSize: 24, fontWeight: '800', letterSpacing: -2, lineHeight: 21 },
  logoOrion: { color: colors.burgundy, fontSize: 7, fontWeight: '600', letterSpacing: 4, marginLeft: 3 },
  logoLight: { color: 'white' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  notificationDot: { position: 'absolute', top: 8, right: 8, width: 6, height: 6, backgroundColor: colors.burgundy, borderRadius: 3, borderWidth: 1, borderColor: 'white' },
  storefrontHero: { minHeight: 326, borderRadius: 23, paddingHorizontal: 19, paddingTop: 20, paddingBottom: 17, marginTop: 10, marginBottom: 15, overflow: 'hidden', justifyContent: 'space-between' },
  heroEyebrow: { color: '#E8A93A', fontSize: 9, fontWeight: '800', maxWidth: '80%' },
  heroOrnament: { position: 'absolute', top: -30, right: -25, width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.035)', alignItems: 'center', justifyContent: 'center' },
  heroOrnamentOuter: { width: 108, height: 108, borderWidth: 1, borderColor: 'rgba(240,211,159,0.48)', transform: [{ rotate: '45deg' }], alignItems: 'center', justifyContent: 'center' },
  heroOrnamentInner: { width: 66, height: 66, borderWidth: 1, borderColor: 'rgba(240,211,159,0.4)' },
  heroOrnamentDot: { position: 'absolute', bottom: 28, left: 24, width: 7, height: 7, borderRadius: 4, backgroundColor: '#E8C789' },
  heroProductVisual: { alignSelf: 'center', width: 150, height: 132, marginTop: 16, alignItems: 'center', justifyContent: 'center' },
  heroAdminImages: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', height: 136, marginTop: 18 },
  heroAdminImage: { borderRadius: 14, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: '#FAF0F3', shadowColor: '#1E0510', shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  heroAdminImageMain: { width: '38%', height: 132, zIndex: 2, elevation: 9 },
  heroAdminImageLeft: { width: '29%', height: 104, marginRight: -14, marginBottom: 6, zIndex: 1, transform: [{ rotate: '-7deg' }] },
  heroAdminImageRight: { width: '29%', height: 104, marginLeft: -14, marginBottom: 6, zIndex: 1, transform: [{ rotate: '7deg' }] },
  adminHomeCarousel: { paddingHorizontal: 18, gap: 10, marginTop: 14 },
  adminHomeCarouselImage: { width: 245, height: 110, borderRadius: 13, resizeMode: 'cover', backgroundColor: '#F3E1E7' },
  heroProductHalo: { position: 'absolute', width: 115, height: 115, borderRadius: 58, backgroundColor: 'rgba(245,221,188,0.88)' },
  heroProductImage: { width: '100%', height: '100%', resizeMode: 'contain', borderRadius: 14 },
  heroProductTag: { position: 'absolute', right: -2, bottom: 2, backgroundColor: '#FFFFFF', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 5 },
  heroProductTagText: { color: colors.burgundy, fontSize: 7, fontWeight: '900', letterSpacing: 0.5 },
  homeSearchWrap: { marginBottom: 9 },
  homeSearch: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderColor: colors.line, borderRadius: 13, backgroundColor: ui.surfaceWarm, paddingHorizontal: 13 },
  homeSearchText: { flex: 1, color: '#918780', fontSize: 11 },
  homeCategories: { gap: 8, paddingVertical: 6, paddingBottom: 19 },
  homeCategory: { minHeight: 35, flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 10, backgroundColor: ui.surfaceWarm, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 10 },
  homeCategoryText: { color: ui.ink, fontSize: 10, fontWeight: '700' },
  homeSection: { marginBottom: 15 },
  homeProductPrice: { color: colors.burgundy, fontSize: 11, fontWeight: '900', marginTop: 5 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#8A1538', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: 'white', fontWeight: '700', fontSize: 11 },
  greetingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 18 },
  eyebrow: { color: colors.muted, fontSize: 10, fontWeight: '600', marginBottom: 7 },
  subtle: { color: colors.muted, fontSize: 13, marginTop: 4 },
  createMini: { width: 44, height: 44, borderRadius: 15, backgroundColor: colors.burgundy, alignItems: 'center', justifyContent: 'center', shadowColor: colors.burgundy, shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 5 },
  walletCard: { borderRadius: 18, padding: 18, marginBottom: 18 },
  walletTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  walletLabel: { color: '#F6DFE6', fontSize: 10, fontWeight: '700' },
  walletAmount: { color: 'white', fontWeight: '800', fontSize: 24, marginTop: 14, letterSpacing: -0.5 },
  walletFooter: { borderTopColor: 'rgba(255,255,255,0.25)', borderTopWidth: 1, marginTop: 18, paddingTop: 13, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  walletLink: { color: 'white', fontSize: 12, fontWeight: '600' },
  quickGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
  quickItem: { alignItems: 'center', width: '24%' },
  quickIcon: { width: 43, height: 43, backgroundColor: colors.burgundySoft, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 7 },
  quickLabel: { color: colors.ink, fontSize: 10, textAlign: 'center' },
  livePromo: { flexDirection: 'row', backgroundColor: colors.soft, borderRadius: 16, padding: 10, marginBottom: 26, position: 'relative' },
  livePromoImage: { width: 68, height: 78, borderRadius: 11 },
  livePromoBody: { paddingLeft: 12, flex: 1, justifyContent: 'center' },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  livePillText: { color: colors.burgundy, fontSize: 9, fontWeight: '800', letterSpacing: 0.7 },
  livePromoTitle: { color: colors.ink, fontWeight: '700', fontSize: 13, marginTop: 5 },
  livePromoMeta: { color: colors.muted, fontSize: 10, marginTop: 3 },
  livePromoCtas: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 8 },
  primaryText: { color: colors.burgundy, fontSize: 10, fontWeight: '800' },
  secondaryText: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  moreIcon: { position: 'absolute', right: 10, top: 11 },
  sectionTitle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, marginTop: 3 },
  salesCard: { borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 16, flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
  mutedLabel: { color: colors.muted, fontSize: 11 },
  salesAmount: { color: colors.ink, fontSize: 19, fontWeight: '800', marginTop: 7 },
  positive: { color: colors.green, fontSize: 11, fontWeight: '700', marginTop: 8 },
  chart: { width: 125, height: 76, justifyContent: 'flex-end', position: 'relative' },
  chartBars: { flexDirection: 'row', gap: 7, alignItems: 'flex-end', height: 65 },
  bar: { width: 10, backgroundColor: colors.burgundySoft, borderRadius: 4 },
  chartLine: { position: 'absolute', left: 0, right: 0, bottom: 37, borderTopColor: colors.burgundy, borderTopWidth: 2, transform: [{ rotate: '-9deg' }] },
  chartDot: { position: 'absolute', right: 10, bottom: 46, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.burgundy },
  opportunityCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  opportunityAction: { color: colors.burgundy, fontSize: 10, fontWeight: '800', marginTop: 5 },
  cardTitle: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  cardSubtitle: { color: colors.muted, fontSize: 10, marginTop: 4 },
  alignEnd: { alignItems: 'flex-end' },
  priceSmall: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  horizontalList: { gap: 12, paddingBottom: 10 },
  shortPreviewLink: { borderWidth: 1, borderColor: colors.line, borderRadius: 15, padding: 15, flexDirection: 'row', alignItems: 'center', gap: 10 },
  shortPreviewText: { flex: 1, color: colors.ink, fontSize: 12, fontWeight: '700' },
  shortMini: { width: 118 },
  shortMiniImage: { width: 118, height: 145, marginBottom: 7 },
  roundImage: { borderRadius: 13 },
  playBadge: { position: 'absolute', bottom: 8, left: 8, width: 27, height: 27, borderRadius: 14, backgroundColor: colors.burgundy, alignItems: 'center', justifyContent: 'center' },
  shortMiniTitle: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  bottomSpace: { height: 30 },
  bottomNav: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 78, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: ui.surface, flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 8, paddingBottom: 10, shadowColor: '#3a1420', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: -3 }, elevation: 8 },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 3 },
  navIconWrap: { width: 52, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  navIconWrapActive: { backgroundColor: colors.burgundySoft },
  navIconWrapPressed: { backgroundColor: colors.burgundySoft, transform: [{ scale: 0.92 }] },
  navLabel: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  navLabelActive: { color: colors.burgundy, fontWeight: '800' },
  simpleHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, paddingBottom: 20 },
  screenTitle: { color: colors.ink, fontSize: 25, fontWeight: '800', letterSpacing: -0.5 },
  screenSubtitle: { color: colors.muted, fontSize: 12, marginTop: 4 },
  discoveryBanner: { backgroundColor: colors.burgundySoft, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  bannerEyebrow: { color: colors.burgundy, fontSize: 9, fontWeight: '800' },
  bannerTitle: { color: colors.ink, fontSize: 16, fontWeight: '800', marginTop: 7 },
  bannerText: { color: colors.muted, fontSize: 11, marginTop: 3, maxWidth: 240 },
  shortsContent: { paddingHorizontal: 20, paddingBottom: 110 },
  shortCard: { marginBottom: 20 },
  shortVisual: { height: 420, borderRadius: 20, overflow: 'hidden', justifyContent: 'space-between', padding: 15, position: 'relative', backgroundColor: colors.navy },
  shortVisualImage: { borderRadius: 20 },
  shortVisualTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  creatorTag: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  creatorAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: ui.surface, alignItems: 'center', justifyContent: 'center' },
  creatorInitial: { color: colors.burgundy, fontWeight: '800', fontSize: 12 },
  creatorName: { color: 'white', fontSize: 12, fontWeight: '700' },
  verified: { color: '#F6DFE6', fontSize: 13, fontWeight: '800' },
  shortVisualBottom: { paddingRight: 50 },
  shortTitle: { color: 'white', fontSize: 22, lineHeight: 27, fontWeight: '800' },
  shortPrice: { color: 'white', fontSize: 17, fontWeight: '800', marginTop: 7 },
  productButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: ui.surface, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, marginTop: 12 },
  productButtonText: { color: colors.burgundy, fontSize: 11, fontWeight: '800' },
  shortActions: { position: 'absolute', right: 13, bottom: 24, alignItems: 'center', gap: 17 },
  actionCount: { color: 'white', fontSize: 9, marginTop: 3, textAlign: 'center', fontWeight: '700' },
  liveAnnouncement: { borderWidth: 1, borderColor: colors.line, borderRadius: 15, padding: 11, marginTop: 8, flexDirection: 'row', alignItems: 'center' },
  liveAnnouncementIcon: { width: 35, height: 35, borderRadius: 11, backgroundColor: colors.burgundySoft, justifyContent: 'center', alignItems: 'center', marginRight: 9 },
  liveAnnouncementLabel: { color: colors.burgundy, fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  liveAnnouncementTitle: { color: colors.ink, fontSize: 12, fontWeight: '700', marginTop: 3 },
  liveActions: { alignItems: 'flex-end', gap: 6, marginLeft: 8 },
  reminderButton: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  reminderText: { color: colors.burgundy, fontSize: 9, fontWeight: '700' },
  joinButton: { backgroundColor: colors.burgundy, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 9 },
  joinText: { color: 'white', fontSize: 9, fontWeight: '800' },
  titleWithDot: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  redDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#D93458' },
  liveStatusCard: { borderRadius: 19, overflow: 'hidden', marginBottom: 25 },
  liveStatusGradient: { padding: 18 },
  statusHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  onAir: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  onAirDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#E14D67' },
  onAirText: { color: '#F1A5B4', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  platform: { color: '#F6DFE6', fontSize: 11, fontWeight: '700' },
  liveTitle: { color: 'white', fontSize: 21, fontWeight: '800', marginTop: 22 },
  liveMeta: { color: '#F6DFE6', fontSize: 11, marginTop: 5 },
  liveStats: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.16)', marginTop: 21, paddingTop: 16, flexDirection: 'row', gap: 35 },
  liveStatValue: { color: 'white', fontSize: 17, fontWeight: '800' },
  liveStatLabel: { color: '#F6DFE6', fontSize: 10, marginTop: 4 },
  currentProduct: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 10, marginBottom: 17 },
  currentProductImage: { width: 70, height: 74, borderRadius: 11, marginRight: 11 },
  productLiveLabel: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  productLiveText: { color: colors.burgundy, fontSize: 8, fontWeight: '800', letterSpacing: 0.7 },
  currentProductName: { color: colors.ink, fontSize: 14, fontWeight: '800', marginTop: 5 },
  currentProductPrice: { color: colors.burgundy, fontSize: 12, fontWeight: '800', marginTop: 3 },
  stockText: { color: colors.muted, fontSize: 10, marginTop: 5 },
  stockStrong: { color: colors.green, fontWeight: '800' },
  dealCard: { backgroundColor: colors.burgundySoft, borderRadius: 16, padding: 15, marginBottom: 25 },
  dealHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dealTag: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.burgundy, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 5 },
  dealTagText: { color: 'white', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  dealTimer: { color: colors.burgundy, fontSize: 17, fontWeight: '800' },
  dealTitle: { color: colors.ink, fontSize: 14, fontWeight: '700', marginTop: 13 },
  dealPriceRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 6 },
  oldPrice: { color: colors.muted, fontSize: 10, textDecorationLine: 'line-through' },
  dealPrice: { color: colors.burgundy, fontWeight: '800', fontSize: 17 },
  remaining: { color: colors.burgundy, fontSize: 9, fontWeight: '700' },
  orderRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  orderIcon: { width: 37, height: 37, borderRadius: 11, backgroundColor: colors.burgundySoft, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  confirmed: { color: colors.green, fontSize: 9, marginTop: 4, fontWeight: '700' },
  bridgeCard: { backgroundColor: ui.soft, borderRadius: 15, padding: 14, flexDirection: 'row', alignItems: 'center', marginTop: 24, marginBottom: 12 },
  bridgeIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.burgundySoft, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  primaryCta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.burgundy, borderRadius: 13, paddingVertical: 14, marginTop: 8 },
  primaryCtaText: { color: 'white', fontSize: 12, fontWeight: '800', flex: 1 },
  outlineCta: { alignItems: 'center', paddingVertical: 15 },
  outlineCtaText: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  searchBar: { height: 48, borderWidth: 1, borderColor: colors.line, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 14, marginBottom: 15 },
  searchPlaceholder: { color: colors.muted, fontSize: 11 },
  chips: { gap: 8, paddingBottom: 25 },
  chip: { borderWidth: 1, borderColor: colors.line, borderRadius: 999, backgroundColor: ui.surface, paddingHorizontal: 14, paddingVertical: 9, color: ui.ink, fontSize: 12, fontWeight: '700', overflow: 'hidden' },
  chipActive: { backgroundColor: colors.burgundy, borderRadius: 999, paddingHorizontal: 15, paddingVertical: 9, color: 'white', fontSize: 12, overflow: 'hidden', fontWeight: '800' },
  productGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  productCard: { width: '47%', position: 'relative', marginBottom: 12 },
  productImage: { width: '100%', height: 175, borderRadius: 16, marginBottom: 8, backgroundColor: ui.soft },
  favorite: { position: 'absolute', top: 10, right: 10, width: 29, height: 29, borderRadius: 15, backgroundColor: ui.surface, alignItems: 'center', justifyContent: 'center' },
  productPrice: { color: colors.burgundy, fontSize: 13, fontWeight: '800', marginTop: 6 },
  addToCartBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1.5, borderColor: colors.burgundy, borderRadius: 999, paddingVertical: 8, marginTop: 10 },
  addToCartText: { color: colors.burgundy, fontSize: 11, fontWeight: '800' },
  profileHeader: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18 },
  profileAvatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#8A1538', alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  profileAvatarText: { color: 'white', fontSize: 19, fontWeight: '800' },
  profileName: { color: colors.ink, fontSize: 19, fontWeight: '800' },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  profileRole: { color: colors.burgundy, fontSize: 11, fontWeight: '700' },
  check: { width: 15, height: 15, borderRadius: 8, backgroundColor: colors.burgundy, color: 'white', textAlign: 'center', fontSize: 10, fontWeight: '800' },
  profileBanner: { borderRadius: 19, padding: 20, marginVertical: 10 },
  profileBannerEyebrow: { color: '#F6DFE6', fontSize: 9, fontWeight: '800' },
  profileBannerTitle: { color: 'white', fontSize: 23, fontWeight: '800', marginTop: 12, lineHeight: 27 },
  profileBannerText: { color: '#F6DFE6', fontSize: 11, marginTop: 14 },
  profileMenu: { height: 61, borderBottomWidth: 1, borderBottomColor: colors.line, flexDirection: 'row', alignItems: 'center' },
  profileMenuIcon: { width: 35, height: 35, borderRadius: 11, backgroundColor: colors.burgundySoft, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  profileMenuText: { color: colors.ink, fontSize: 13, fontWeight: '600', flex: 1 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(7,18,30,0.45)', justifyContent: 'flex-end' },
  createSheet: { backgroundColor: ui.surface, borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 20, paddingBottom: 34 },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.line, alignSelf: 'center', marginBottom: 20 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 17 },
  sheetTitle: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  closeButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  createAction: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, paddingHorizontal: 10, borderRadius: 14, marginBottom: 7 },
  createActionAccent: { backgroundColor: colors.burgundy },
  createActionIcon: { width: 39, height: 39, borderRadius: 12, backgroundColor: colors.burgundySoft, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  createActionIconAccent: { backgroundColor: 'rgba(255,255,255,0.18)' },
  createActionText: { color: colors.ink, fontSize: 13, fontWeight: '700', flex: 1 },
  createActionTextAccent: { color: 'white' },
  clipPreview: { height: 180, backgroundColor: colors.navy, borderRadius: 16, overflow: 'hidden', position: 'relative', marginBottom: 18 },
  clipPreviewImage: { width: '100%', height: '100%', opacity: 0.75 },
  clipPlay: { position: 'absolute', width: 42, height: 42, borderRadius: 21, backgroundColor: colors.burgundy, alignItems: 'center', justifyContent: 'center', left: '50%', top: '50%', marginLeft: -21, marginTop: -21 },
  clipDuration: { position: 'absolute', bottom: 10, right: 11, backgroundColor: 'rgba(0,0,0,0.55)', color: 'white', fontSize: 10, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 6 },
  clipSectionLabel: { color: colors.ink, fontSize: 12, fontWeight: '800', marginBottom: 8 },
  momentRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  radioSelected: { borderColor: colors.burgundy },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.burgundy },
  momentText: { color: colors.ink, fontSize: 12, fontWeight: '600', flex: 1 },
  momentTime: { color: colors.muted, fontSize: 10 },
  dashboardCta: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.ink, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 16, marginBottom: 18 },
  dashboardCtaText: { color: 'white', fontSize: 13, fontWeight: '800', flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 110 },
  hero: { borderRadius: 24, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 30, marginTop: 10, marginBottom: 18 },
  heroTitle: { color: '#FFFFFF', fontSize: 32, fontWeight: '800', lineHeight: 34, letterSpacing: -1 },
  heroSubtitle: { color: '#F6DFE6', fontSize: 14, lineHeight: 20, marginTop: 14 },
  showcase: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', height: 170, marginTop: 20 },
  showcaseCard: { width: '35%', borderRadius: 16, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: '#FFFFFF', overflow: 'visible', shadowColor: '#1E030C', shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  showcasePhoto: { backgroundColor: ui.canvas },
  showcaseLeft: { height: 132, marginRight: -12, transform: [{ rotate: '-7deg' }], zIndex: 1 },
  showcaseMiddle: { height: 160, zIndex: 2, elevation: 10 },
  showcaseRight: { height: 132, marginLeft: -12, transform: [{ rotate: '7deg' }], zIndex: 1 },
  showcaseImage: { width: '100%', height: '100%', borderRadius: 13 },
  showcaseImageContain: { resizeMode: 'contain' },
  showcaseTag: { position: 'absolute', bottom: -10, left: -4, paddingLeft: 14, paddingRight: 7 },
  showcaseTagText: { fontSize: 10 },
  heroButtons: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 26 },
  heroPrimaryButton: { minHeight: 46, borderRadius: 999, backgroundColor: ui.gold, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  heroPrimaryText: { color: ui.onGold, fontSize: 14, fontWeight: '800' },
  heroSecondaryButton: { minHeight: 46, borderRadius: 999, borderWidth: 1.5, borderColor: '#FFFFFF', paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  heroSecondaryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  heroTrustRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 18 },
  heroTrustItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroTrustText: { color: '#F6DFE6', fontSize: 12, fontWeight: '700' },
  marquee: { marginHorizontal: -16, backgroundColor: ui.gold, marginBottom: 18 },
  marqueeRow: { gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
  marqueePill: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 999, paddingVertical: 5, paddingLeft: 5, paddingRight: 14 },
  marqueeImage: { width: 38, height: 38, borderRadius: 19 },
  marqueeName: { color: ui.ink, fontSize: 12, fontWeight: '700', maxWidth: 120 },
  marqueePrice: { color: ui.brand, fontSize: 11, fontWeight: '800' },
  doors: { gap: 10, marginBottom: 22 },
  door: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: ui.surface, borderWidth: 1, borderColor: ui.line, borderRadius: 18, padding: 12 },
  doorIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: ui.burgundy, alignItems: 'center', justifyContent: 'center' },
  doorTitle: { color: ui.brand, fontSize: 17, fontWeight: '800' },
  doorCopy: { color: colors.muted, fontSize: 12, marginTop: 2 },
  categoryRow: { gap: 10, paddingBottom: 22 },
  categoryTile: { width: 104, backgroundColor: ui.surface, borderRadius: 16, borderWidth: 1, borderColor: ui.line, padding: 6 },
  categoryPhoto: { width: '100%', height: 84, borderRadius: 12 },
  categoryName: { color: ui.ink, fontSize: 12, fontWeight: '800', marginTop: 7, marginBottom: 2, textAlign: 'center' },
  stallRow: { gap: 12, paddingBottom: 22 },
  stallCard: { width: 230, backgroundColor: ui.surface, borderRadius: 20, borderWidth: 1, borderColor: ui.line, padding: 12, gap: 10 },
  stallHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stallLogo: { width: 42, height: 42, borderRadius: 21, backgroundColor: ui.burgundy, alignItems: 'center', justifyContent: 'center' },
  stallInitial: { color: ui.gold, fontSize: 18, fontWeight: '800' },
  stallName: { color: ui.ink, fontSize: 14, fontWeight: '800' },
  stallMeta: { color: colors.muted, fontSize: 11, marginTop: 1 },
  stallItems: { flexDirection: 'row', gap: 6 },
  stallItem: { flex: 1, height: 62, borderRadius: 10 },
  stallSoon: { minHeight: 62, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: ui.line, borderRadius: 12, backgroundColor: ui.canvas, paddingHorizontal: 10 },
  stallSoonText: { flex: 1, color: ui.brand, fontSize: 12, fontWeight: '700' },
  stallVisit: { color: ui.brand, fontSize: 12, fontWeight: '800' },
  selection: { position: 'relative', marginBottom: 18 },
  selectionBand: { top: 70, left: -16, right: -16, height: 170 },
  emptyNote: { color: colors.muted, fontSize: 13, marginBottom: 14 },
  homeProductRail: { gap: 12, paddingBottom: 10 },
  homeProductCard: { width: 160, backgroundColor: ui.surface, borderWidth: 1, borderColor: ui.line, borderRadius: 18, padding: 8 },
  homeProductImage: { width: '100%', height: 128, borderRadius: 12, backgroundColor: ui.soft },
  homeProductCategory: { color: ui.goldDeep, fontSize: 10, fontWeight: '800', marginTop: 8 },
  homeProductName: { color: ui.ink, fontSize: 13, fontWeight: '700', marginTop: 3, marginBottom: 8 },
  homeProductTag: { marginLeft: 2 },
  homeProductOriginalPrice: { color: colors.muted, fontSize: 10, textDecorationLine: 'line-through', marginTop: 4 },
  homeAddButton: { minHeight: 34, borderRadius: 999, backgroundColor: ui.brand, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 10 },
  homeAddText: { color: ui.onBrand, fontSize: 12, fontWeight: '800' },
  sellerHomeLink: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, borderWidth: 1, borderColor: ui.line, backgroundColor: ui.surface, paddingHorizontal: 14, marginBottom: 18 },
  sellerHomeLinkText: { flex: 1, color: ui.brand, fontSize: 13, fontWeight: '800' },
  missions: { borderRadius: 24, paddingHorizontal: 18, paddingTop: 22, paddingBottom: 30, marginBottom: 22, gap: 10 },
  missionsTitle: { color: '#FFFFFF', fontSize: 23, fontWeight: '800', lineHeight: 27 },
  missionEmpty: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, gap: 10, marginTop: 6 },
  missionEmptyText: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  missionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14 },
  missionType: { alignSelf: 'flex-start', color: ui.brand, backgroundColor: ui.soft, borderRadius: 999, overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 3, fontSize: 11, fontWeight: '700' },
  missionTitle: { color: ui.ink, fontSize: 14, fontWeight: '800', marginTop: 6 },
  missionsButton: { alignSelf: 'flex-start', minHeight: 44, borderRadius: 999, backgroundColor: ui.gold, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  listCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: ui.surface, borderWidth: 1, borderColor: ui.line, borderRadius: 16, padding: 12, marginBottom: 8 },
  opportunityIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: ui.soft, alignItems: 'center', justifyContent: 'center' },
  mediaRow: { flexDirection: 'row', gap: 10, marginTop: 14, marginBottom: 22 },
  mediaCard: { flex: 1, backgroundColor: ui.surface, borderWidth: 1, borderColor: ui.line, borderRadius: 18, padding: 14, gap: 6 },
  mediaTitle: { color: ui.brand, fontSize: 15, fontWeight: '800', marginTop: 4 },
  sell: { borderRadius: 24, padding: 20, gap: 10 },
  sellTitle: { color: ui.onGold, fontSize: 24, fontWeight: '800', lineHeight: 28 },
  sellText: { color: '#5B2A36', fontSize: 14, lineHeight: 20, marginBottom: 4 },
  sellStep: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sellStepNumber: { width: 32, height: 32, borderRadius: 16, backgroundColor: ui.burgundy, alignItems: 'center', justifyContent: 'center' },
  sellStepNumberText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  sellStepText: { color: ui.onGold, fontSize: 15, fontWeight: '800' },
  sellButton: { alignSelf: 'flex-start', minHeight: 46, borderRadius: 999, backgroundColor: ui.burgundy, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  sellButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  sectionHeading: { color: ui.brand, fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  sectionAction: { color: ui.brand, fontSize: 12, fontWeight: '800' },
  marketHero: { borderRadius: 24, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 30, marginTop: 12, marginBottom: 16 },
  marketSearch: { height: 50, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 999, backgroundColor: '#FFFFFF', paddingHorizontal: 16, marginTop: 18 },
  marketSearchInput: { flex: 1, color: ui.ink, fontSize: 14 },
  productTag: { marginTop: 6, marginLeft: 2 },
});

const darkStyles = StyleSheet.create({ canvas: { backgroundColor: '#15161B' }, bottomNav: { backgroundColor: '#18191F', borderTopColor: '#2B2D35' } });


