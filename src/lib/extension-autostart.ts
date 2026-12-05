const STORAGE_KEY = 'youwee-extension-autostart';
const CHANGE_EVENT = 'youwee-extension-autostart-change';

/** Whether "Download now" from the browser extension may start without asking. */
export function loadExtensionAutoStart(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveExtensionAutoStart(enabled: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage failures; the app will keep asking.
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: enabled }));
}

export function onExtensionAutoStartChange(listener: (enabled: boolean) => void): () => void {
  const handler = (event: Event) => listener((event as CustomEvent<boolean>).detail);
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}
