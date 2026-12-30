export async function loadPhoto(url, token, signal) {
  const response = await fetch(url, {
    headers: { Authorization: "Bearer " + token },
    signal,
  });
  if (!response.ok) throw Error("Photo unavailable.");
  const uri = URL.createObjectURL(await response.blob());
  return { uri, release: () => URL.revokeObjectURL(uri) };
}
export async function uploadAsset(url, asset, token) {
  const body = asset.file || (await (await fetch(asset.uri)).blob());
  return fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type":
        body.type ||
        asset.mimeType ||
        (asset.type === "video" ? "video/mp4" : "image/jpeg"),
    },
    body,
  });
}
