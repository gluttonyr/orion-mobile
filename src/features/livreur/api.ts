import { createApi } from "@/service/api.config";

const api = createApi("livreur");

export type CourseStatus = "attribuee" | "recuperee" | "en_route" | "livree";
export type CourseShop = { id: number; nom: string; adresse: string | null; localisation: string | null; point: { latitude: number; longitude: number } | null };
export type Course = {
  id: number;
  statut: CourseStatus;
  frais: number;
  adresse: string | null;
  dates: { creee: string; attribuee: string | null; recuperee: string | null; enRoute: string | null; livree: string | null };
  /** Jour au plus tard demandé par le client (AAAA-MM-JJ). */
  livraisonSouhaitee: string | null;
  commande: { id: number; reference: string; montant: number; articles: string[]; lignes: { nom: string; quantite: number; image: string | null }[] };
  /** Point de livraison placé par le client sur la carte. */
  point: { latitude: number; longitude: number } | null;
  client: { nom: string; telephone: string | null };
  boutiques: CourseShop[];
};
export type CourierProfile = { id: number; prenom: string; nom: string; telephone: string; vehicule: string; statut: "actif" | "suspendu"; disponible: boolean };

/**
 * Ce que le livreur déclare lui-même ; la remise se fait avec le code du client.
 * Récupérer le colis lance la livraison aussitôt, sauf s'il est déjà en route vers un autre client.
 */
export function nextStep(course: Course, all: Course[]): { statut: CourseStatus; label: string; question: string } | null {
  const elsewhere = all.some((item) => item.id !== course.id && item.statut === "en_route");
  if (course.statut === "attribuee") return elsewhere
    ? { statut: "recuperee", label: "J’ai récupéré le colis", question: "Avez-vous bien le colis en main ? Vous le livrerez après la livraison en cours." }
    : { statut: "en_route", label: "J’ai récupéré le colis", question: "Avez-vous bien le colis en main ? La livraison commence et le client pourra vous suivre." };
  if (course.statut === "recuperee") return { statut: "en_route", label: "Livrer cette commande maintenant", question: "Partez-vous vers ce client maintenant ?" };
  return null;
}

export const courierApi = {
  mine: async (): Promise<{ livreur: CourierProfile; livraisons: Course[] }> => (await api.get("/livraisons")).data,
  setAvailable: async (disponible: boolean): Promise<{ disponible: boolean }> => (await api.patch("/disponibilite", { disponible })).data,
  advance: async (id: number, statut: CourseStatus): Promise<Course> => (await api.patch(`/livraisons/${id}/etape`, { statut })).data,
  /** Position du livreur ; « trajet » : version du tracé déjà reçue. */
  sendPosition: async (point: { latitude: number; longitude: number }, trajet: number | null): Promise<{ livraisonId: number | null; arrivee: { distanceKm: number; minutes: number } | null; trajetVersion: number | null; trajet: [number, number][] | null }> =>
    (await api.post("/position", { ...point, trajet })).data,
  /** Contenu du QR scanné ou code à 6 chiffres tapé. */
  handOver: async (id: number, code: string): Promise<Course> => (await api.post(`/livraisons/${id}/remise`, { code })).data,
};

/** Message d'erreur lisible renvoyé par le serveur (axios). */
export function errorMessage(error: unknown, fallback: string) {
  const data = (error as { response?: { data?: { message?: unknown } } })?.response?.data;
  const message = Array.isArray(data?.message) ? data?.message[0] : data?.message;
  return typeof message === "string" && message ? message : fallback;
}
