import { state } from './store.js?v=20261229c';

export const CREST = 'assets/crest.svg';
export const logoUrl = () => state.settings.logo_url || CREST;

/** Fontes prontas: [nome, estilo, pesos disponíveis no Google Fonts]. */
export const PRESET_FONTS = [
  ['Cinzel Decorative', 'Fantasia', [400, 700, 900]], ['Cinzel', 'Fantasia', [400, 500, 700, 900]],
  ['Uncial Antiqua', 'Fantasia', [400]], ['MedievalSharp', 'Fantasia', [400]], ['Metamorphous', 'Fantasia', [400]],
  ['Almendra', 'Fantasia', [400, 700]], ['Pirata One', 'Fantasia', [400]], ['New Rocker', 'Fantasia', [400]],
  ['Grenze Gotisch', 'Fantasia', [400, 700, 900]], ['UnifrakturCook', 'Fantasia', [700]], ['IM Fell English SC', 'Fantasia', [400]],
  ['Macondo', 'Fantasia', [400]], ['Eagle Lake', 'Fantasia', [400]], ['Berkshire Swash', 'Fantasia', [400]],
  ['Philosopher', 'Clássica', [400, 700]], ['Marcellus', 'Clássica', [400]], ['Cormorant Garamond', 'Clássica', [400, 500, 700]],
  ['Playfair Display', 'Clássica', [400, 700, 900]], ['Merriweather', 'Clássica', [400, 700, 900]], ['Alegreya', 'Clássica', [400, 500, 700, 900]],
  ['Orbitron', 'Gamer', [400, 700, 900]], ['Rajdhani', 'Gamer', [400, 500, 700]], ['Russo One', 'Gamer', [400]],
  ['Black Ops One', 'Gamer', [400]], ['Audiowide', 'Gamer', [400]], ['Press Start 2P', 'Gamer', [400]],
  ['Bebas Neue', 'Gamer', [400]], ['Teko', 'Gamer', [400, 500, 700]], ['Saira Condensed', 'Gamer', [400, 500, 700, 900]],
  ['Exo 2', 'Gamer', [400, 500, 700, 900]], ['Oswald', 'Moderna', [400, 500, 700]], ['Barlow Condensed', 'Moderna', [400, 500, 700, 900]],
  ['Alegreya Sans', 'Texto', [400, 500, 700]], ['Lato', 'Texto', [400, 700, 900]], ['Inter', 'Texto', [400, 500, 700, 900]],
  ['Roboto', 'Texto', [400, 500, 700, 900]], ['Poppins', 'Texto', [400, 500, 700, 900]], ['Montserrat', 'Texto', [400, 500, 700, 900]],
  ['Nunito', 'Texto', [400, 600, 700, 900]], ['Open Sans', 'Texto', [400, 600, 700]],
];
const WEIGHTS = new Map(PRESET_FONTS.map(([n, , w]) => [n, w]));

const FONT_OK = /^[A-Za-z0-9 ]{2,40}$/;
const COLOR_OK = /^#[0-9a-f]{3,8}$/i;
const loaded = new Set(['Cinzel', 'Cinzel Decorative', 'Alegreya Sans', 'Rajdhani']);

function ensureFont(name) {
  if (!name || !FONT_OK.test(name) || loaded.has(name)) return;
  if (state.settings.custom_fonts?.some((f) => f.name === name)) return;
  loaded.add(name);
  const w = WEIGHTS.get(name);
  const fam = name.trim().replace(/ /g, '+');
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = `https://fonts.googleapis.com/css2?family=${fam}${w && w.length > 1 ? ':wght@' + w.join(';') : ''}&display=swap`;
  // fonte digitada à mão pode não ter esses pesos: tenta de novo só com o peso normal
  if (!w) l.onerror = () => { l.href = `https://fonts.googleapis.com/css2?family=${fam}&display=swap`; l.onerror = null; };
  document.head.append(l);
}

/** Carrega de uma vez todas as fontes prontas (usado só na pré-visualização do Estúdio). */
export function loadAllPresetFonts() {
  if (document.getElementById('gm-all-fonts')) return;
  const l = document.createElement('link');
  l.id = 'gm-all-fonts'; l.rel = 'stylesheet';
  l.href = `https://fonts.googleapis.com/css2?${PRESET_FONTS.map(([n]) => 'family=' + n.replace(/ /g, '+')).join('&')}&display=swap`;
  document.head.append(l);
}

const FMT = { woff2: 'woff2', woff: 'woff', ttf: 'truetype', otf: 'opentype' };
function customFonts() {
  let el = document.getElementById('gm-fonts');
  if (!el) { el = document.createElement('style'); el.id = 'gm-fonts'; document.head.append(el); }
  el.textContent = (state.settings.custom_fonts || [])
    .filter((f) => FONT_OK.test(f.name || '') && /^https:\/\//.test(f.url || ''))
    .map((f) => `@font-face{font-family:'${f.name}';src:url('${encodeURI(f.url)}') format('${FMT[f.format] || 'woff2'}');font-display:swap;font-weight:100 900}`).join('\n');
}

const mix = (a, pct, b) => `color-mix(in srgb, ${a} ${pct}%, ${b})`;

/** Aplica cores, fontes, botões, cartões e medidas do Estúdio. Aceita um tema parcial. */

/* ---------- cor do site (tom da paleta do visual Nival) ---------- */
const NV_KEYS = ["020818", "050a1e", "060e26", "06122a", "06192f", "070d22", "08122e", "091432", "0a1636", "0c1a3e", "0e1e46", "0e2150", "10204a", "1169dc", "122452", "12285c", "14285a", "1a6df0", "1b3a80", "2f7df0", "4a90f5", "4f86e8", "5082ff", "5a8cff", "78a0ff", "8fb1ff", "9db3d1", "9fbcff", "aac8ff", "c6d6ee", "cfe0ff", "eaf3fb"];
const NV_BASE_HUE = 218;
function hex2hsl(h) {
  const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let hh = 0, ss = 0;
  if (d) {
    ss = d / (1 - Math.abs(2 * l - 1));
    hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hh *= 60; if (hh < 0) hh += 360;
  }
  return [hh, ss, l];
}
function hsl2rgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [r, g, b].map((v) => Math.round((v + m) * 255));
}
const NV_HSL = NV_KEYS.map((k) => [k, hex2hsl(k)]);
function applySkinHue(root, hue) {
  const r = root.style;
  const H = Number.isFinite(+hue) && hue !== '' && hue != null ? ((+hue % 360) + 360) % 360 : NV_BASE_HUE;
  const on = Math.round(H) !== NV_BASE_HUE;
  for (const [k, [h0, s0, l0]] of NV_HSL) {
    if (!on) { r.removeProperty('--nv-' + k); r.removeProperty('--nv-' + k + '-rgb'); continue; }
    const s = l0 > 0.8 ? s0 * 0.4 : s0;               // quase-branco não fica "rosado"
    const [R, G, B] = hsl2rgb((h0 + H - NV_BASE_HUE + 360) % 360, s, l0);
    r.setProperty('--nv-' + k, `rgb(${R}, ${G}, ${B})`);
    r.setProperty('--nv-' + k + '-rgb', `${R}, ${G}, ${B}`);
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) { const [R, G, B] = hsl2rgb((224 + H - NV_BASE_HUE + 360) % 360, 0.69, 0.13); meta.content = on ? `rgb(${R}, ${G}, ${B})` : '#0a1636'; }
}

export function applyTheme(theme = state.settings.theme) {
  const root = document.documentElement;
  const r = root.style;
  customFonts();
  const t = theme;
  applySkinHue(root, t.skin_hue);
  const set = (name, v) => (v === '' || v == null ? r.removeProperty(name) : r.setProperty(name, v));
  const color = (v) => (COLOR_OK.test(v || '') ? v : '');

  for (const [k, v] of Object.entries({ bg: '--bg', surface: '--surface', text: '--text', muted: '--muted', primary: '--primary', accent: '--accent' })) set(v, color(t[k]));

  // fontes
  [t.heading_font, t.body_font, t.display_font].forEach(ensureFont);
  set('--font-head', FONT_OK.test(t.heading_font || '') ? `'${t.heading_font}', Georgia, serif` : '');
  set('--font-body', FONT_OK.test(t.body_font || '') ? `'${t.body_font}', system-ui, sans-serif` : '');
  set('--font-display', FONT_OK.test(t.display_font || '') ? `'${t.display_font}', Georgia, serif` : '');
  r.fontSize = `${Math.min(125, Math.max(85, +t.font_scale || 100))}%`;

  // molduras de metal seguem a cor escolhida (vazio = ouro)
  const fr = color(t.frame);
  if (fr) {
    set('--gold', fr); set('--gold-hi', mix(fr, 55, '#fff')); set('--gold-lo', mix(fr, 45, '#000'));
    set('--bronze', mix(fr, 25, '#000'));
    set('--metal', `linear-gradient(135deg, ${mix(fr, 50, '#fff')} 0%, ${fr} 22%, ${mix(fr, 45, '#000')} 48%, ${mix(fr, 25, '#000')} 58%, ${fr} 80%, ${mix(fr, 60, '#fff')} 100%)`);
    set('--metal-soft', `linear-gradient(135deg, ${mix(fr, 60, 'transparent')}, ${mix(fr, 45, 'transparent')} 45%, ${mix(fr, 55, 'transparent')})`);
    set('--metal-text', `linear-gradient(180deg, ${mix(fr, 35, '#fff')} 0%, ${fr} 55%, ${mix(fr, 75, '#000')} 100%)`);
  } else ['--gold', '--gold-hi', '--gold-lo', '--bronze', '--metal', '--metal-soft', '--metal-text'].forEach((v) => r.removeProperty(v));

  // botão principal acompanha a cor principal
  const p = color(t.primary) || '#a3162b';
  set('--ruby', `linear-gradient(180deg, ${mix(p, 78, '#fff')} 0%, ${p} 45%, ${mix(p, 45, '#000')} 100%)`);

  set('--heading-color', color(t.heading_color));
  set('--hero-title', color(t.hero_title));
  set('--link', color(t.link));
  set('--topbar-bg', color(t.topbar_bg));
  set('--footer-bg', color(t.footer_bg));
  set('--btn-bg', color(t.btn_bg));
  set('--btn-fg', color(t.btn_text));
  set('--btn-primary-fg', color(t.btn_primary_text));
  set('--btn-radius', `${Math.min(40, Math.max(0, +t.btn_radius || 0))}px`);
  set('--radius', `${Math.min(32, Math.max(0, +t.radius || 0))}px`);
  set('--wrap-w', `${Math.min(1600, Math.max(860, +t.wrap_w || 1120))}px`);
  set('--hero-h', `${Math.min(100, Math.max(30, +t.hero_h || 92))}vh`);
  const n = (v, d, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(+v) && v !== '' && v != null ? +v : d));
  set('--hz', String(n(t.hero_zoom, 100, 100, 300) / 100));
  set('--hx', `${n(t.hero_x, 72, 0, 100)}%`);
  set('--hy', `${n(t.hero_y, 94, 0, 100)}%`);
  set('--hzm', String(n(t.hero_zoom_m, 100, 100, 300) / 100));
  set('--hxm', `${n(t.hero_x_m, 56, 0, 100)}%`);
  set('--hym', `${n(t.hero_y_m, 42, 0, 100)}%`);
  root.toggleAttribute('data-hfit', t.hero_fit === 'contain');
  root.toggleAttribute('data-hfit-m', t.hero_fit_m === 'contain');
  set('--hero-dim', String(Math.min(100, Math.max(0, t.hero_overlay ?? 40)) / 100));
  set('--app-bg-dim', String(Math.min(100, Math.max(0, t.app_bg_dim ?? 70)) / 100));
  set('--login-dim', String(Math.min(100, Math.max(0, t.login_dim ?? 55)) / 100));

  // atributos que ligam estilos alternativos (veja css/studio.css)
  const d = root.dataset;
  d.btn = ['metal', 'flat', 'outline', 'glass', 'soft'].includes(t.btn_style) ? t.btn_style : 'metal';
  d.btnRound = +t.btn_radius > 0 ? '1' : '0';
  d.round = +t.radius > 0 ? '1' : '0';
  d.btnUpper = t.btn_upper === false ? '0' : '1';
  d.topbar = ['glass', 'solid', 'clear'].includes(t.topbar_style) ? t.topbar_style : 'glass';
  d.navAlign = ['left', 'center', 'right'].includes(t.nav_align) ? t.nav_align : 'right';
  d.headSolid = color(t.heading_color) ? '1' : '0';
  d.heroSolid = color(t.hero_title) ? '1' : '0';
  d.hasBg = state.settings.app_bg_url ? '1' : '0';
  d.topbarBg = color(t.topbar_bg) ? '1' : '0';
  d.footerBg = color(t.footer_bg) ? '1' : '0';
  const fx = state.settings.effects || {};
  for (const id of ['embers', 'grain', 'vignette', 'parallax']) d['fx' + id[0].toUpperCase() + id.slice(1)] = fx[id] === false ? '0' : '1';
  r.setProperty('--app-bg', state.settings.app_bg_url ? `url("${encodeURI(state.settings.app_bg_url)}")` : 'none');

  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.bg || '#0a0807');
}

export function applyBrand() {
  document.title = state.settings.guild_name || 'Guild Manager';
  const fav = document.getElementById('favicon');
  if (fav) fav.href = state.settings.favicon_url || logoUrl();
  const name = state.settings.guild_name || 'Guild Manager';
  document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content', name);
  appManifest(name);
}

/** Nome e ícone do app instalado (tela inicial) acompanham a guild em vez de ficarem fixos. */
let manifestUrl = '';
function appManifest(name) {
  try {
    const link = document.querySelector('link[rel="manifest"]');
    if (!link) return;
    const base = location.origin + location.pathname.replace(/[^/]*$/, '');
    const abs = (u) => (/^https?:/i.test(u) ? u : base + String(u).replace(/^\.?\//, ''));
    const logo = state.settings.logo_url;
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0a1636';
    const hex = /^#[0-9a-f]{6}$/i.test(bg) ? bg : document.querySelector('meta[name="theme-color"]')?.content || '#0a1636';
    const icons = logo
      ? [{ src: logo, sizes: '512x512', purpose: 'any' }, { src: logo, sizes: '192x192', purpose: 'any' }]
      : [{ src: abs('assets/icon-192.png'), sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: abs('assets/icon-512.png'), sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: abs('assets/icon-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' }];
    const m = { name, short_name: name.slice(0, 12), description: 'Área de membros da guild: chamada de guerra, ranking e avisos.', lang: 'pt-BR', id: base, start_url: base, scope: base, display: 'standalone', orientation: 'portrait', background_color: hex, theme_color: hex, icons };
    const url = URL.createObjectURL(new Blob([JSON.stringify(m)], { type: 'application/manifest+json' }));
    link.href = url;
    if (manifestUrl) URL.revokeObjectURL(manifestUrl);
    manifestUrl = url;
  } catch { /* se falhar, vale o manifest padrão */ }
}
