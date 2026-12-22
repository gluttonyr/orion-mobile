import { createApi } from "@/service/api.config";

const api = createApi("livreur");

export type CourseStatus = "attribuee" | "recuperee" | "en_route" | "livree";
export type CourseShop = { id: number; nom: string; adresse: string | null; localisation: string | null };
export type Course = {
  id: number;
  statut: CourseStatus;
  frais: number;
  adresse: string | null;
  dates: { creee: string; attribuee: string | null; recuperee: string | null; enRoute: string | null; livree: string | null };
  commande: { id: number; reference: string; montant: number; articles: string[] };
  client: { nom: string; telephone: string | null };
  boutiques: CourseShop[];
};
export type CourierProfile = { id: number; prenom: string; nom: string; telephone: string; vehicule: string; statut: "actif" | "suspendu"; disponible: boolean };

/** Étape suivante que le livreur peut déclarer ; la remise finale se fait en scannant le QR du client. */
export const NEXT_STEP: Partial<Record<CourseStatus, { statut: CourseStatus; label: string }>> = {
  attribuee: { statut: "recuperee", label: "J’ai récupéré le colis" },
  recuperee: { statut: "en_route", label: "Je pars livrer" },
};

export const courierApi = {
  mine: async (): Promise<{ livreur: CourierProfile; livraisons: Course[] }> => (await api.get("/livraisons")).data,
  setAvailable: async (disponible: boolean): Promise<{ disponible: boolean }> => (await api.patch("/disponibilite", { disponible })).data,
  advance: async (id: number, statut: CourseStatus): Promise<Course> => (await api.patch(`/livraisons/${id}/etape`, { statut })).data,
  /** Contenu du QR scanné ou code à 6 chiffres tapé. */
  handOver: async (id: number, code: string): Promise<Course> => (await api.post(`/livraisons/${id}/remise`, { code })).data,
};

/** Message d'erreur lisible renvoyé par le serveur (axios). */
export function errorMessage(error: unknown, fallback: string) {
  const data = (error as { response?: { data?: { message?: unknown } } })?.response?.data;
  const message = Array.isArray(data?.message) ? data?.message[0] : data?.message;
  return typeof message === "string" && message ? message : fallback;
}
