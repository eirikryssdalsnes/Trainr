// Hva appen kjører på. Android og iPhone har ulik topp, tilbakeknapp og måte å legge appen på hjemskjermen.
const ua = navigator.userAgent;
export const ANDROID = /Android/.test(ua);
export const IOS = !ANDROID && (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1));
/** Åpnet fra hjemskjermen, ikke i nettleseren. */
export const INSTALLED = matchMedia('(display-mode: standalone)').matches || /** @type {any} */ (navigator).standalone === true;
document.documentElement.classList.add(ANDROID ? 'android' : IOS ? 'ios' : 'desktop', INSTALLED ? 'installed' : 'browser');
