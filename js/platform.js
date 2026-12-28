// Hva appen kjører på. Android og iPhone har ulik topp, tilbakeknapp og måte å legge appen på hjemskjermen.
const ua = navigator.userAgent;
export const ANDROID = /Android/.test(ua);
export const IOS = !ANDROID && (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1));
/** Åpnet fra hjemskjermen, ikke i nettleseren. */
export const INSTALLED = matchMedia('(display-mode: standalone)').matches || /** @type {any} */ (navigator).standalone === true;
/** Nettleseren inni en annen app, der appen ikke kan legges på hjemskjermen. */
export const EMBEDDED = /FBAN|FBAV|Instagram|Snapchat|; wv\)/.test(ua);
document.documentElement.classList.add(ANDROID ? 'android' : IOS ? 'ios' : 'desktop', INSTALLED ? 'installed' : 'browser');

/** Veiledningen for hjemskjermen (views/install.js). Slått av inntil videre; sett til true for å vise den igjen. */
export const INSTALL_GUIDE = /** @type {boolean} */ (false);

/** Androids egen installering. Finnes bare når nettleseren tilbyr den. @type {any} */
let offer = null;
/** @type {() => void} */ let changed = () => {};
/** @param {() => void} fn */
export const onInstall = (fn) => { changed = fn; };
export const canInstall = () => !!offer;
export let justInstalled = false;
window.addEventListener('beforeinstallprompt', (e) => { if (!INSTALL_GUIDE) return; e.preventDefault(); offer = e; changed(); });
window.addEventListener('appinstalled', () => { offer = null; justInstalled = true; changed(); });
export async function install() { const o = offer; if (!o) return; offer = null; try { await o.prompt(); } catch { /* avbrutt */ } changed(); }
