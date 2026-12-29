import { sb, q } from '../../supabase.js?v=20261229c';
import { state } from '../../store.js?v=20261229c';
import { esc, clsBadge, fmtDateTime } from '../../lib/util.js?v=20261229c';
import { toast, busy, errMsg } from '../../lib/ui.js?v=20261229c';
import { canEdit } from '../../lib/admin-tabs.js?v=20261229c';
import { loadWod, syncWodToDb } from '../../lib/wod.js?v=20261229c';

const DEF_URL = 'https://wydwod.com.br/ranking';
const key = (n) => String(n || '').trim().toLowerCase();

export default async function ranking(el) {
  const edit = canEdit('ranking');

  function status(cfg, found, total) {
    if (!cfg.enabled) return '<p class="small muted">Desligado.</p>';
    if (!state.wod) return '<p class="small">⚠ ' + esc(state.wodError || 'Sem resposta do ranking.') + '</p>';
    const at = fmtDateTime(new Date(state.wod.at * 1000).toISOString());
    return '<p class="small">Ranking lido: ' + state.wod.count + ' jogadores · atualizado ' + at + '. Encontrados na guild: <b>' + found + '</b> de ' + total + '.</p>';
  }

  function line({ c, v }) {
    let sub;
    if (v) sub = 'no ranking: level <b>' + v[0] + '</b>' + (v[1] ? ' · ' + esc(v[1]) : '') + (c.level !== v[0] ? ' (cadastro: ' + (c.level ?? '-') + ')' : '');
    else sub = 'não está entre os 100 primeiros' + (c.level ? ' · cadastro: ' + c.level : '');
    return '<div>' + clsBadge(c.class_code) + '<div><div class="name">' + esc(c.nick) + '</div><div class="sub">' + sub + '</div></div></div>';
  }

  async function draw() {
    const cfg = state.raw?.ranking_sync || {};
    await loadWod();
    const chars = await q(sb.from('characters').select('id,nick,level,class_code,is_main').order('nick'));
    const w = state.wod?.players || {};
    const rows = chars.map((c) => ({ c, v: w[key(c.nick)] }));
    const found = rows.filter((r) => r.v).length;
    const buttons = edit
      ? '<div class="row" style="gap:8px"><button class="btn primary" type="submit">Salvar</button><button class="btn" type="button" id="sync">Gravar níveis no cadastro agora</button></div>'
      : '';
    const list = cfg.enabled && state.wod ? '<div class="rows" style="margin-top:12px">' + rows.map(line).join('') + '</div>' : '';
    el.innerHTML = '<h2>Níveis do servidor</h2>'
      + '<p class="muted small" style="max-width:60ch">Ligue para o site buscar sozinho o level de cada personagem no ranking do servidor, pelo nick. '
      + 'Os níveis aparecem sempre atualizados (o ranking é lido a cada 5 minutos). O ranking mostra só os 100 primeiros de cada classe: '
      + 'quem estiver fora dessa lista continua com o level digitado no cadastro.</p>'
      + '<form class="stack" id="f" style="margin:16px 0;max-width:560px">'
      + '<label class="check"><input type="checkbox" name="on" ' + (cfg.enabled ? 'checked' : '') + (edit ? '' : ' disabled') + '> Buscar níveis automaticamente</label>'
      + '<label class="f">Endereço do ranking<input name="url" value="' + esc(cfg.url || DEF_URL) + '" placeholder="' + DEF_URL + '"' + (edit ? '' : ' disabled') + '></label>'
      + buttons + '</form>' + status(cfg, found, chars.length) + list;

    const f = el.querySelector('#f');
    f.onsubmit = (e) => {
      e.preventDefault();
      busy(f.querySelector('[type=submit]'), async () => {
        const url = f.url.value.trim() || DEF_URL;
        if (!/^https:\/\/[^/\s]+\//.test(url)) throw new Error('Use o endereço completo, começando com https://');
        const value = { enabled: f.on.checked, url };
        await q(sb.from('site_settings').upsert({ key: 'ranking_sync', value, updated_at: new Date().toISOString() }, { onConflict: 'key' }));
        state.raw = { ...(state.raw || {}), ranking_sync: value };
        toast(value.enabled ? 'Ligado. Buscando os níveis…' : 'Desligado.', 'ok');
        await draw();
      }).catch((err) => toast(errMsg(err), 'bad'));
    };
    el.querySelector('#sync')?.addEventListener('click', (e) => {
      busy(e.currentTarget, async () => {
        const r = await syncWodToDb();
        toast(r.changed + ' nível(is) atualizado(s); ' + r.found + ' encontrado(s) de ' + r.total + '.', 'ok');
        await draw();
      }).catch((err) => toast(errMsg(err), 'bad'));
    });
  }

  try { await draw(); } catch (err) { el.innerHTML = '<p class="muted">' + esc(errMsg(err)) + '</p>'; }
}
