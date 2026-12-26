import { createApi } from "@/service/api.config";
import type { Vente } from "@/model/model";

const api = createApi("vente");
const notificationsApi = createApi("notifications");

class VenteService {
  async getAll(): Promise<Vente[]> {
    const res = await api.get("/mes-achats");
    return res.data;
  }

  async getById(id: number): Promise<Vente> {
    const res = await api.get(`/${id}`);
    return res.data;
  }
}

export const venteService = new VenteService();

export const ordersApi = {
  getAll: venteService.getAll.bind(venteService),
  getById: venteService.getById.bind(venteService),
  getSellerAnalytics: async (from: string, to: string): Promise<SellerAnalytics> => (await api.get('/seller/analytics', { params: { from, to } })).data,
  getSellerWallet: async () => (await api.get('/seller/wallet')).data,
  getSellerRemises: async () => (await api.get('/seller/remises')).data,
  generateHandoverQr: async (remiseId: number) => (await api.post(`/seller/remises/${remiseId}/qr`)).data,
  confirmHandover: async (content: string, venteId: number) => (await api.post('/remise/confirm', { content, venteId })).data,
};

export type OrionNotification = { id: number; type: string; title: string; message: string; referenceId: number | null; createdAt: string; readAt: string | null };
/** `unreadByType` alimente les chiffres du menu ; absent sur un serveur pas encore à jour. */
export type NotificationList = { items: OrionNotification[]; unreadCount: number; unreadByType?: Record<string, number> };

export const notificationsService = {
  getAll: async (): Promise<NotificationList> => (await notificationsApi.get('/')).data,
  markRead: async (id: number): Promise<NotificationList> => (await notificationsApi.patch(`/${id}/read`)).data,
  /** Adresse d'envoi de ce téléphone, pour qu'il sonne même application fermée. */
  registerDevice: async (token: string) => { await notificationsApi.post('/appareils', { token }); },
  removeDevice: async (token: string) => { await notificationsApi.post('/appareils/retirer', { token }); },
  /** Sans `types` : tout. Avec `types` : seulement ceux de la page du menu que l'on vient d'ouvrir. */
  markAllRead: async (types?: string[]): Promise<NotificationList> => (await notificationsApi.post('/read-all', types ? { types } : undefined)).data,
};

export type SellerAnalytics = {
  from: string;
  to: string;
  summary: { revenue: number; orderCount: number; unitsSold: number; averageOrderValue: number };
  series: Array<{ date: string; revenue: number; orders: number; units: number }>;
  topProducts: Array<{ produitId: number; name: string; quantity: number; revenue: number; orders: number }>;
  recentOrders: Array<{ venteId: number; reference: string; date: string; montant: number; statut: string; articles: Array<{ produitId: number; nom: string; quantite: number; prixUnitaire: number }> }>;
};

// --- Retraits vers Mobile Money (payout FedaPay) ---
const paiementApi = createApi("paiement");

export type WithdrawalStatus = 'en_cours' | 'envoye' | 'echoue';
export type Withdrawal = { id: number; reference: string; montant: number; mode: string; telephone: string; statut: WithdrawalStatus; erreur?: string | null; createdAt: string };
export type WithdrawalOptions = { pays: string; indicatif: string; longueurNumero: number | null; minimum: number; maximum: number; delaiHeures: number; modes: Array<{ mode: string; label: string }> };
export type WithdrawalBalances = { libere: number; enAttenteDelai: number; prochaineDisponibilite: string | null; enCours: number; retire: number; disponible: number };

export const withdrawalsApi = {
  options: async (): Promise<WithdrawalOptions> => (await paiementApi.get('/retraits/options')).data,
  list: async (): Promise<{ soldes: WithdrawalBalances; retraits: Withdrawal[] }> => (await paiementApi.get('/retraits')).data,
  request: async (payload: { montant: number; mode: string; telephone: string }): Promise<Withdrawal> => (await paiementApi.post('/retraits', payload)).data,
  refresh: async (id: number): Promise<Withdrawal> => (await paiementApi.post(`/retraits/${id}/actualiser`)).data,
};
