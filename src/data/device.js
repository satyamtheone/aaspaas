import * as Location from "expo-location";
import * as Picker from "expo-image-picker";
export async function position() {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted)
    throw Error("Location permission is required for nearby discovery.");
  const { coords } = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  const point = [coords.longitude, coords.latitude];
  let place = point
    .map((x) => x.toFixed(3))
    .reverse()
    .join(", ");
  try {
    const [address] = await Location.reverseGeocodeAsync(coords);
    place =
      [address?.district, address?.city].filter(Boolean).join(", ") || place;
  } catch {}
  return { point, place };
}
export async function selectAsset(avatar = false) {
  const result = await Picker.launchImageLibraryAsync({
    mediaTypes: avatar ? ["images"] : ["images", "videos"],
    quality: 0.75,
  });
  if (!result.canceled) return result.assets[0];
}
