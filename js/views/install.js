// Velkomsten til nye i nettleseren på telefonen. Stegene for hjemskjermen står i meldingen Eirik sender.
import { S } from '../state.js';
import { logo } from './ui.js';
export const install = () => (S.install ? `<div class="full detail guide welcome" data-key="install"><div class="i-hello">${logo()}<div class="g-text"><h1>Velkommen til Trainr</h1><p>Følg stegene i meldingen du fikk fra Eirik, og åpne Trainr fra hjemskjermen.</p></div></div><div class="g-end"><button class="no-btn" data-act="install-skip">Fortsett i nettleseren</button></div></div>` : '');
