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
};

export function useMyDeliveries() {
  const [deliveries, setDeliveries] = useState<CustomerDelivery[]>([]);
  const refresh = useCallback(() => {
    api.get<CustomerDelivery[]>("/mes-livraisons").then(({ data }) => setDeliveries(data)).catch(() => setDeliveries([]));
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return { deliveries, refresh };
}

/** Prix d'une livraison avant paiement (le serveur le recalcule au paiement). */
export type DeliveryQuote = { distanceKm: number; nuit: boolean; fraisService: number; fraisOrion: number; total: number; grilleProvisoire: boolean };

export async function getDeliveryQuote(produitIds: number[], point: { latitude: number; longitude: number }) {
  const { data } = await api.post<DeliveryQuote>("/devis", { produitIds, ...point });
  return data;
}
