import { useCallback, useEffect, useState } from "react";
import { createApi } from "@/service/api.config";

const api = createApi("livraison");

/** Livraison d'une commande, vue par le client qui l'a passée. */
export type CustomerDelivery = {
  id: number;
  venteId: number;
  reference: string;
  statut: "a_attribuer" | "attribuee" | "recuperee" | "en_route" | "livree";
  dates: { livree: string | null };
  service: { nom: string; logo: string | null; telephone: string | null } | null;
  livreur: { id: number; nom: string; telephone: string | null } | null;
  /** Code à montrer au livreur ; présent seulement tant qu'un livreur est en charge de la commande. */
  codeRemise: string | null;
  qrDataUrl: string | null;
  /** Jour au plus tard demandé (AAAA-MM-JJ) ; vide pour les anciennes commandes. */
  livraisonSouhaitee: string | null;
};

export type Tracking = {
  statut: CustomerDelivery["statut"];
  destination: { latitude: number; longitude: number } | null;
  position: { latitude: number; longitude: number } | null;
  ageSecondes: number | null;
  autresCourses: boolean;
  arrivee: { distanceKm: number; minutes: number } | null;
  trajetVersion: number | null;
  /** Absent quand le tracé n'a pas changé depuis la version demandée. */
  trajet: [number, number][] | null;
};

export async function getTracking(id: number, trajet: number | null) {
  const { data } = await api.get<Tracking>(`/mes-livraisons/${id}/suivi`, { params: trajet ? { trajet } : {} });
  return data;
}

const REFRESH_MS = 30_000;

export function useMyDeliveries() {
  const [deliveries, setDeliveries] = useState<CustomerDelivery[]>([]);
  const refresh = useCallback(() => {
    api.get<CustomerDelivery[]>("/mes-livraisons").then(({ data }) => setDeliveries(data)).catch(() => undefined);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  // Les étapes avancent toutes seules tant qu'une livraison est en cours.
  const waiting = deliveries.some((delivery) => delivery.statut !== "livree");
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, [waiting, refresh]);
  return { deliveries, refresh };
}

/** Prix d'une livraison avant paiement (le serveur le recalcule au paiement). */
export type DeliveryQuote = { distanceKm: number; nuit: boolean; fraisService: number; fraisOrion: number; total: number; grilleProvisoire: boolean; /** Dans l'ordre de passage du livreur. */ boutiques: PickupShop[] };

/** Boutique où se trouvent des articles du panier. Pas de point si le commerçant ne l'a pas encore placé sur la carte. */
export type PickupShop = { id: number; nom: string; address: string | null; latitude: number | null; longitude: number | null };

export async function getPickupShops(produitIds: number[]) {
  const { data } = await api.post<PickupShop[]>("/boutiques", { produitIds });
  return data;
}

export async function getDeliveryQuote(produitIds: number[], point: { latitude: number; longitude: number }) {
  const { data } = await api.post<DeliveryQuote>("/devis", { produitIds, ...point });
  return data;
}
