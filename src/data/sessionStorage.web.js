const key = (name) => "nearby-aid-now:" + name;
export async function setItemAsync(name, value) {
  sessionStorage.setItem(key(name), value);
}
export async function getItemAsync(name) {
  return sessionStorage.getItem(key(name));
}
export async function deleteItemAsync(name) {
  sessionStorage.removeItem(key(name));
}
