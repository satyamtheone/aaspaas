export const showAlert = (title, message) =>
  window.alert([title, message].filter(Boolean).join("\n"));
