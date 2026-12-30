module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    ...(process.env.GOOGLE_SERVICES_FILE
      ? { googleServicesFile: process.env.GOOGLE_SERVICES_FILE }
      : {}),
  },
  plugins: [
    ...config.plugins,
    [
      "react-native-maps",
      { androidGoogleMapsApiKey: process.env.ANDROID_MAPS_API_KEY },
    ],
  ],
  extra: { eas: { projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID } },
});
