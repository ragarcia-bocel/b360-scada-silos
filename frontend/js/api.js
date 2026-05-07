/**
 * api.js — ThingsBoard Cloud REST API Client
 *
 * Únicamente HTTP REST. Sin WebSocket, sin MQTT.
 * Flujo:
 *   1. POST /api/auth/login         → obtiene JWT
 *   2. GET  /api/.../timeseries     → polling cada poll_interval_ms
 *
 * El backend FastAPI expone GET /api/silos que devuelve
 * el mismo schema que ThingsBoard para facilitar la simulación.
 */

const API = (() => {
  let _cfg      = null;
  let _token    = null;
  let _onUpdate = null;
  let _pollTimer = null;

  /* ─── INIT ─────────────────────────────────────────────── */
  async function init(onUpdateCallback) {
    _onUpdate = onUpdateCallback;

    const res = await fetch('../config/thingsboard.json');
    _cfg = await res.json();

    await login();
    await fetchAllTelemetry();

    _pollTimer = setInterval(fetchAllTelemetry, _cfg.poll_interval_ms || 4000);
    console.log(`[API] Polling ThingsBoard Cloud cada ${_cfg.poll_interval_ms}ms`);
  }

  /* ─── AUTH ──────────────────────────────────────────────── */
  async function login() {
    const res = await fetch(`${_cfg.host}/api/auth/login`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        username: _cfg.username,
        password: _cfg.password,
      }),
    });
    if (!res.ok) throw new Error(`Login ThingsBoard falló: HTTP ${res.status}`);
    const data = await res.json();
    _token = data.token;
    console.log('[API] Autenticado en ThingsBoard Cloud ✓');
  }

  /* ─── TELEMETRY KEYS ────────────────────────────────────── */
  const KEYS = [
    'level',
    'liquid_level_mm',
    'empty_height_mm',
    'liquid_level_cm',
    'empty_height_cm',
    'range',
    'fade_zone',
    'damp',
    'media_type',
    'vess_type',
    'sensor_unit',
    'bus_address',
    'status',
    'low_adjustment',
    'high_adjustment',
    'output_mode',
    'display_mode',
  ].join(',');

  /* ─── FETCH SINGLE DEVICE ───────────────────────────────── */
  async function fetchTelemetry(device) {
    const url =
      `${_cfg.host}/api/plugins/telemetry/DEVICE/${device.device_id}` +
      `/values/timeseries?keys=${KEYS}`;

    let res = await fetch(url, {
      headers: { 'X-Authorization': `Bearer ${_token}` },
    });

    // Token expirado → relogin automático
    if (res.status === 401) {
      await login();
      res = await fetch(url, {
        headers: { 'X-Authorization': `Bearer ${_token}` },
      });
    }

    if (!res.ok) {
      console.warn(`[API] Silo ${device.silo_id} — HTTP ${res.status}`);
      return null;
    }

    return parse(device, await res.json());
  }

  /* ─── FETCH ALL ─────────────────────────────────────────── */
  async function fetchAllTelemetry() {
    // Paralelo: todas las peticiones a la vez
    const results = await Promise.allSettled(
      _cfg.devices.map(d => fetchTelemetry(d))
    );

    results.forEach((r, i) => {
      if (r.status === 'fulfilled' && r.value) {
        _onUpdate(_cfg.devices[i].silo_id, r.value);
      }
    });
  }

  /* ─── PARSER ────────────────────────────────────────────── */
  function parse(device, raw) {
    const num = (key, fallback = 0) => {
      const e = raw[key];
      return (e && e.length) ? parseFloat(e[0].value) : fallback;
    };
    const str = (key, fallback = 'ok') => {
      const e = raw[key];
      return (e && e.length) ? String(e[0].value) : fallback;
    };

    const level = num('level', 0);

    return {
      silo_id:         device.silo_id,
      block:           device.block,
      label:           device.label,
      level:           level,
      liquid_level_mm: num('liquid_level_mm', Math.round((level / 100) * 120000)),
      liquid_level_cm: num('liquid_level_cm', Math.round((level / 100) * 12000)),
      empty_height_mm: num('empty_height_mm', 1280),
      empty_height_cm: num('empty_height_cm', 128),
      range:           num('range',           120000),
      fade_zone:       num('fade_zone',       300),
      damp:            num('damp',            5),
      media_type:      num('media_type',      1),
      vess_type:       num('vess_type',       0),
      sensor_unit:     num('sensor_unit',     2),
      bus_address:     num('bus_address',     device.silo_id),
      low_adjustment:  num('low_adjustment',  0),
      high_adjustment: num('high_adjustment', 120000),
      output_mode:     num('output_mode',     0),
      display_mode:    num('display_mode',    0),
      tb_status:       str('status'),
      status:          computeStatus(level),
      last_sync:       new Date(),
    };
  }

  /* ─── STATUS ────────────────────────────────────────────── */
  function computeStatus(level) {
    if (!_cfg) return 'normal';
    const t = _cfg.thresholds;
    if (level >= t.alarm_high || level <= t.alarm_low)     return 'alarm';
    if (level >= t.warning_high || level <= t.warning_low) return 'warning';
    return 'normal';
  }

  /* ─── PUBLIC ────────────────────────────────────────────── */
  return {
    init,
    getConfig:   () => _cfg,
    stopPolling: () => clearInterval(_pollTimer),
  };
})();
