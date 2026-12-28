// Temperaturen under en løpetur, rett fra telefonen til Open-Meteo. Kalles bare når brukeren har sagt ja.
import { tempAt } from '../../supabase/functions/garmin/map.js';
import { Problem } from './problem.js';
/** @param {{url:string, at:number}} q @returns {Promise<number|null>} */
export async function temperature({ url, at }) {
  const r = await fetch(url, { signal: AbortSignal.timeout(10000), referrerPolicy: 'no-referrer', credentials: 'omit' });
  if (!r.ok) throw new Problem('service', `vær ${r.status}`);
  return tempAt(await r.json(), at);
}
