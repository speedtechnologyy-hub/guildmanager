import { sb, q } from '../supabase.js?v=20261229c';
import { state } from '../store.js?v=20261229c';

/** Níveis vindos do ranking do servidor do jogo (api/wod-ranking.php). Só existe quando o painel ativa. */
export const wodOn = () => !!state.raw?.ranking_sync?.enabled;
export const wodAt = () => state.wod?.at || 0;
/** Nível atual do personagem: o do ranking do servidor, se achar o nick; senão o que está salvo no site. */
export function wodLevel(nick, fallback) {
  const v = state.wod?.players?.[String(nick || '').trim().toLowerCase()];
  return v ? v[0] : fallback;
}

export async function loadWod() {
  if (!wodOn()) { state.wod = null; return null; }
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 10000);
  try {
    const r = await fetch('api/wod-ranking.php', { signal: c.signal, cache: 'no-store' });
    const j = await r.json();
    state.wod = j && j.enabled && j.players ? j : null;
    state.wodError = j && j.error ? j.error : '';
  } catch { state.wodError = 'Não consegui falar com o ranking agora'; }
  finally { clearTimeout(t); }
  return state.wod;
}

let timer = 0;
/** Atualiza a cada 5 minutos enquanto o site está aberto. */
export function startWod() {
  clearInterval(timer);
  timer = setInterval(() => { if (!document.hidden) loadWod(); }, 5 * 60 * 1000);
}

/** Grava no banco os níveis que mudaram (precisa de permissão de líder). Devolve { found, changed, missing }. */
export async function syncWodToDb() {
  if (!state.wod) await loadWod();
  if (!state.wod) throw new Error(state.wodError || 'Ranking desativado ou sem resposta.');
  const chars = await q(sb.from('characters').select('id,nick,level'));
  let changed = 0, found = 0;
  for (const c of chars) {
    const v = state.wod.players[String(c.nick || '').trim().toLowerCase()];
    if (!v) continue;
    found++;
    if (c.level !== v[0]) { await q(sb.from('characters').update({ level: v[0] }).eq('id', c.id)); changed++; }
  }
  try { localStorage.setItem('gm-wod-sync', String(Date.now())); } catch { /* sem armazenamento */ }
  return { found, changed, missing: chars.length - found, total: chars.length };
}
export const wodSyncedAgo = () => { try { return Date.now() - (+localStorage.getItem('gm-wod-sync') || 0); } catch { return Infinity; } };
