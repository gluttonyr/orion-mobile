/** Le client reçoit sa commande aujourd'hui ou dans cinq jours au plus tard. */
export const MAX_DELAY_DAYS = 5;
const DAY_MS = 86_400_000;

// L'heure du Togo est l'heure UTC : le jour est le même pour le client, le serveur et le livreur.
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);
const longDay = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** Choix proposés au client avant de payer. */
export const delayChoices = (now = Date.now()) => Array.from({ length: MAX_DELAY_DAYS + 1 }, (_, days) => {
  const date = longDay(isoDay(now + days * DAY_MS));
  return { days, label: days === 0 ? "Aujourd’hui" : days === 1 ? "Demain" : `Dans ${days} jours`, date };
});

export type Deadline = { text: string; tone: "late" | "today" | "soon" | "none" };

/** Pour quand le client attend sa commande, tel que le lisent le gestionnaire, le livreur et le client. */
export function deadlineOf({ livraisonSouhaitee: day, statut }: { livraisonSouhaitee?: string | null; statut?: string }, now = Date.now()): Deadline {
  if (!day) return { text: "Délai non précisé", tone: "none" };
  if (statut === "livree") return { text: `Demandée pour le ${longDay(day)}`, tone: "none" };
  const today = isoDay(now);
  if (day < today) return { text: `En retard, attendue le ${longDay(day)}`, tone: "late" };
  if (day === today) return { text: "À livrer aujourd’hui", tone: "today" };
  if (day === isoDay(now + DAY_MS)) return { text: "À livrer au plus tard demain", tone: "soon" };
  return { text: `À livrer au plus tard le ${longDay(day)}`, tone: "soon" };
}
