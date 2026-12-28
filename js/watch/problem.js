/** Feil som vises i appen. key: tilgangen virker ikke lenger. rate: for mange kall. service: tjenesten svarte feil. missing: finnes ikke. */
export class Problem extends Error {
  /** @param {'key'|'rate'|'service'|'missing'} code @param {string} [detail] */
  constructor(code, detail = '') { super(`${code} ${detail}`); this.code = code; }
}
