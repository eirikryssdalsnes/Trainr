// Tilbakeknappen på Android. Hvert lag som åpnes, får en plass i historikken, så knappen lukker ett lag om gangen i stedet for hele appen.
import { S } from './state.js';
import { ANDROID } from './platform.js';

/** Det som er åpent, nederst først, som handlingen som lukker det. */
export function layers() {
  /** @type {string[]} */ const l = [], u = S.watchUi, t = S.intro;
  if (S.tab !== 'idag') l.push('tab:idag');
  if (S.list) l.push('close-list');
  if (S.lifts) l.push('lifts-close');
  if (S.vital) l.push('close-vital');
  if (S.detail) l.push('close-detail');
  if (S.draft) l.push('close-draft'); else if (S.session && !S.session.min) l.push('minimize');
  if (S.tpl) l.push('tpl-close');
  if (S.picking && (S.lifts || S.tpl || S.draft || (S.session && !S.session.min))) l.push('close-picker');
  if (S.page) l.push('page-close');
  if (S.make) l.push('make-close');
  if (S.adding && !S.addTo) l.push('close-add'); else if (S.planAdd) l.push('plan-add-close');
  if (S.form) l.push('close-form');
  if (S.form && S.sporting) l.push('sport-close');
  if (S.over && S.session && !S.session.min) l.push('over-close');
  if (S.sickAsk) l.push('sick-close');
  if (S.pair) l.push('pair-close'); else if (S.more !== null) l.push('close-more'); else if (S.own) l.push('own-close'); else if (S.rec) l.push('rec-close'); else if (S.rename) l.push('rename-close'); else if (S.addTo) l.push('close-add'); else if (S.planForm) l.push('plan-form-close');
  if (S.account) l.push('account-close');
  if (u) { l.push('watch-close'); if (u.view === 'guide') for (let i = 0; i <= u.step; i++) l.push('watch-step:-1'); }
  if (t) { l.push('intro-close'); for (let i = 1; i < t.step; i++) l.push('intro-step:-1'); }
  if (S.pauseAsk) l.push('pause-no');
  if (S.ask) l.push('no');
  return l;
}
/** Holder historikken lik det som er åpent. Kalles etter hver tegning. @type {() => void} */
export let follow = () => {};
/** @param {(key:string) => void} close */
export function start(close) {
  if (!ANDROID) return;
  let depth = Number(history.state?.trainr) || 0, going = false;
  follow = () => {
    if (going) return;
    const n = layers().length;
    if (n < depth) { going = true; history.go(n - depth); return; }
    while (depth < n) history.pushState({ trainr: ++depth }, '');
  };
  window.addEventListener('popstate', (e) => {
    depth = Number(e.state?.trainr) || 0;
    if (going) { going = false; follow(); return; } // vi gikk tilbake selv, fordi noe ble lukket i appen
    const l = layers(); if (l.length > depth) close(l[l.length - 1]);
    follow();
  });
}
