// Første skjerm i nettleseren på telefonen: legg appen på hjemskjermen. På iPhone må det gjøres før man lager bruker, fordi hjemskjermen har sin egen lagring.
import { S } from '../state.js';
import { ANDROID, EMBEDDED, canInstall, justInstalled } from '../platform.js';
import { D, line } from './ui.js';
const SHARE = 'M12 15V3.500M8 7l4-3.500L16 7M7.500 10.500H5.500V20.500h13V10.500h-2', ADD = 'M5 4h14v16H5ZM12 8.500v7M8.500 12h7', DOTS = 'M12 5.500h.01M12 12h.01M12 18.500h.01', HOME = 'M4 4h6.500v6.500H4ZM13.500 4H20v6.500h-6.500ZM4 13.500h6.500V20H4ZM13.500 13.500H20V20h-6.500Z';
const DUMBBELL = 'M8 12h8M8 6.500v11M16 6.500v11M4.500 9v6M19.500 9v6';
/** @param {string} d @param {string} text @param {string} [sub] */
const step = (d, text, sub = '') => `<div class="opt"><span class="w-ic">${line(d, 28, d === DOTS ? 4 : 2)}</span><span class="grow"><b>${text}</b>${sub ? `<span class="s14">${sub}</span>` : ''}</span></div>`;
export function install() {
  if (!S.install) return '';
  const steps = (EMBEDDED ? step(DOTS, `Åpne siden i ${ANDROID ? 'Chrome' : 'Safari'}`, 'Velg det i menyen i denne appen') : '') + (ANDROID
    ? step(DOTS, 'Åpne menyen i Chrome', 'De tre prikkene øverst') + step(ADD, 'Velg Legg til på startsiden', 'Kan også hete Installer appen') + step(HOME, 'Åpne Trainr derfra')
    : step(SHARE, 'Trykk på Del', 'Knappen ligger på verktøylinja eller i menyen i Safari') + step(ADD, 'Velg Legg til på Hjem-skjerm') + step(HOME, 'Åpne Trainr derfra'));
  const body = justInstalled ? '<div class="g-text"><h1>Trainr er installert</h1><p>Lukk nettleseren og åpne Trainr fra startsiden.</p></div>'
    : `<div class="g-text"><h1>${ANDROID ? 'Installer Trainr' : 'Legg Trainr på hjemskjermen'}</h1><p>${ANDROID ? 'Da åpnes den som en vanlig app, og virker uten nett.' : 'Gjør dette før du lager bruker. Da åpnes Trainr som en vanlig app, og virker uten nett.'}</p></div>${ANDROID && canInstall() ? '' : `<div class="i-steps">${steps}</div>`}`;
  return `<div class="full detail guide" data-key="install"><div class="i-app"><span>${line(DUMBBELL, 52, 3.4)}</span></div>${body}<div class="g-end">${ANDROID && canInstall() ? '<button class="main b52" data-act="install">Installer</button>' : ''}<button class="no-btn" data-act="install-skip">Fortsett i nettleseren</button></div></div>`;
}
