import { File, Paths } from "expo-file-system";
import { downloadAsync } from "expo-file-system/legacy";
import { fetch as expoFetch } from "expo/fetch";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";

let sequence = 0;
export async function loadPhoto(url, token) {
  const file = new File(
    Paths.cache,
    `chat-photo-${Date.now()}-${++sequence}.jpg`,
  );
  const release = () => {
    if (file.exists) file.delete();
  };
  try {
    const result = await downloadAsync(url, file.uri, {
      headers: { Authorization: "Bearer " + token },
    });
    if (result.status !== 200 || !file.size) throw Error("Photo unavailable.");
    return { uri: file.uri, release };
  } catch (error) {
    release();
    throw error;
  }
}
export async function uploadAsset(url, asset, token) {
  let temporary;
  try {
    let uri = asset.uri,
      mime = asset.mimeType || "video/mp4";
    if (asset.type !== "video") {
      const max = Math.max(asset.width || 0, asset.height || 0);
      const actions =
        max > 2048
          ? [
              {
                resize:
                  asset.width >= asset.height
                    ? { width: 2048 }
                    : { height: 2048 },
              },
            ]
          : [];
      const image = await manipulateAsync(uri, actions, {
        format: SaveFormat.JPEG,
        compress: 0.85,
      });
      uri = image.uri;
      mime = "image/jpeg";
      temporary = new File(uri);
    }
    return await expoFetch(url, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": mime },
      body: new File(uri),
    });
  } finally {
    if (temporary?.exists) temporary.delete();
  }
}
