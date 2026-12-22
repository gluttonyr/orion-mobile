export type MapPoint = { latitude: number; longitude: number };

export const LOME: MapPoint = { latitude: 6.1375, longitude: 1.2123 };

export const roundPoint = (latitude: number, longitude: number): MapPoint => ({
  latitude: Math.round(latitude * 1e6) / 1e6,
  longitude: Math.round(longitude * 1e6) / 1e6,
});

export const samePoint = (a: MapPoint | null, b: MapPoint | null) =>
  Boolean(a && b && Math.abs(a.latitude - b.latitude) < 1e-6 && Math.abs(a.longitude - b.longitude) < 1e-6);

export type MapPointPickerProps = {
  value: MapPoint | null;
  onChange: (point: MapPoint) => void;
  hint?: string;
  /** Nom lisible de l'endroit sous l'épingle (ex. « Assigamé, Avenue Georges Pompidou, Lomé »), quand il est connu. */
  onPlaceName?: (name: string) => void;
  /** Texte d'aide de la recherche (par défaut : adresse de livraison). */
  searchPlaceholder?: string;
};
