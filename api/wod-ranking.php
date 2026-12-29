<?php
// Lê o ranking público do servidor (HTML) e devolve { nick -> [nível, guilda] } para o site mostrar o nível sempre atualizado.
// Só funciona quando o painel (Níveis do servidor) está ativado. Guarda o resultado 5 minutos para não sobrecarregar o servidor do jogo.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=120');
header('X-Content-Type-Options: nosniff');

$SB  = 'https://uhlmxifsozrjajkghqql.supabase.co';
$KEY = 'sb_publishable_MPsKLkP6O15TGIFrOlYgAQ_vdO5E37G';

function out($a, $code = 200) { http_response_code($code); echo json_encode($a, JSON_UNESCAPED_UNICODE); exit; }
function get($url, $headers = [], $timeout = 8) {
  $ch = curl_init($url);
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => $timeout, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_MAXFILESIZE => 3000000, CURLOPT_HTTPHEADER => $headers, CURLOPT_USERAGENT => 'GuildManager/1.0', CURLOPT_PROTOCOLS => CURLPROTO_HTTPS]);
  $r = curl_exec($ch); $ok = $r !== false && curl_getinfo($ch, CURLINFO_HTTP_CODE) === 200; curl_close($ch);
  return $ok ? $r : null;
}

// 1) configuração feita pelo painel
$raw = get("$SB/rest/v1/site_settings?key=eq.ranking_sync&select=value", ["apikey: $KEY", "Authorization: Bearer $KEY"]);
$cfg = $raw ? (json_decode($raw, true)[0]['value'] ?? null) : null;
if (!$cfg || empty($cfg['enabled'])) out(['enabled' => false]);

// 2) endereço permitido: https, sem IP, sem porta, e que não aponte para rede interna
$u = parse_url(trim($cfg['url'] ?? ''));
if (!$u || ($u['scheme'] ?? '') !== 'https' || empty($u['host']) || isset($u['port']) || filter_var($u['host'], FILTER_VALIDATE_IP)) out(['enabled' => true, 'error' => 'Endereço inválido'], 400);
$ip = gethostbyname($u['host']);
if ($ip === $u['host'] || !filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) out(['enabled' => true, 'error' => 'Endereço não permitido'], 400);
$base = 'https://' . $u['host'] . ($u['path'] ?? '/ranking');

// 3) cache de 5 minutos (se o servidor do jogo falhar, vale o último)
$file = sys_get_temp_dir() . '/wod-rank-' . md5($base) . '.json';
if (is_file($file) && time() - filemtime($file) < 300) { readfile($file); exit; }

// 4) uma página por classe (o ranking mostra os 100 primeiros de cada)
$players = [];
foreach ([0, 1, 2, 3] as $cl) {
  $html = get($base . '?classe=' . $cl);
  if (!$html) continue;
  if (!preg_match_all('/<tr class="rk2-row[^"]*"[^>]*>(.*?)<\/tr>/s', $html, $rows)) continue;
  foreach ($rows[1] as $tr) {
    if (!preg_match('/<strong class="rk2-nick">([^<]*)<\/strong>/', $tr, $n)) continue;
    if (!preg_match('/<b class="rk2-level">(\d+)<\/b>/', $tr, $l)) continue;
    preg_match('/rk2-guild-name">([^<]*)</', $tr, $g);
    $nick = mb_strtolower(trim(html_entity_decode($n[1], ENT_QUOTES | ENT_HTML5, 'UTF-8')), 'UTF-8');
    $lv = (int)$l[1];
    if ($nick === '' || $lv < 1) continue;
    $players[$nick] = [$lv, isset($g[1]) ? trim(html_entity_decode($g[1], ENT_QUOTES | ENT_HTML5, 'UTF-8')) : ''];
  }
}
if (!$players) {
  if (is_file($file)) { readfile($file); exit; }
  out(['enabled' => true, 'error' => 'Não consegui ler o ranking agora'], 502);
}
$json = json_encode(['enabled' => true, 'at' => time(), 'count' => count($players), 'players' => $players], JSON_UNESCAPED_UNICODE);
@file_put_contents($file, $json, LOCK_EX);
echo $json;
