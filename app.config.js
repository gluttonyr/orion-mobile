// Reprend app.json et ajoute la clé Google Maps Android, lue dans l'environnement (jamais écrite dans le dépôt).
// Expo Go n'en a pas besoin. Pour une version publiée (EAS build), mettre GOOGLE_MAPS_ANDROID_KEY dans les secrets EAS.
module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    ['react-native-maps', process.env.GOOGLE_MAPS_ANDROID_KEY ? { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_KEY } : {}],
  ],
});
