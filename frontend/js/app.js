/**
 * app.js — Estado global, navegación y arranque
 */

/* ─── ESTADO GLOBAL ─────────────────────────────────────── */
const STATE = {
  silos:  {},  // { silo_id: telemetryObject }
  alerts: [],  // alertas activas
  config: null,
};

/* ─── NAVEGACIÓN ────────────────────────────────────────── */
function navigate(viewId, navEl) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  document.getElementById('view-' + viewId)?.classList.add('active');
  navEl?.classList.add('active');

  const titles = {
    dashboard: 'Dashboard — Resumen General',
    alerts:    'Alertas — Sistema de Notificaciones',
    devices:   'Dispositivos — Registro de Sensores',
  };
  document.getElementById('header-title').textContent = titles[viewId] || viewId;

  if (viewId === 'dashboard') Dashboard.render();
  if (viewId === 'alerts')    Alerts.render();
  if (viewId === 'devices')   Devices.render();
}

/* ─── SCADA ─────────────────────────────────────────────── */
function openSCADA() {
  document.getElementById('scada-overlay').style.display = 'flex';
  SCADA.render();
  document.documentElement.requestFullscreen?.().catch(() => {});
}
function closeSCADA() {
  document.getElementById('scada-overlay').style.display = 'none';
  if (document.fullscreenElement) document.exitFullscreen();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSCADA(); });

/* ─── RELOJ ─────────────────────────────────────────────── */
function startClock() {
  const tick = () => {
    const now  = new Date();
    const time = now.toLocaleTimeString('es-DO', { hour12: false });
    const date = now.toLocaleDateString('es-DO', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const el   = document.getElementById('clock');
    const sc   = document.getElementById('scada-clock');
    const sd   = document.getElementById('scada-date');
    if (el) el.textContent = time;
    if (sc) sc.textContent = time;
    if (sd) sd.textContent = date;
  };
  tick();
  setInterval(tick, 1000);
}

/* ─── CALLBACK — llamado por api.js en cada poll ────────── */
function onTelemetryUpdate(siloId, tel) {
  STATE.silos[siloId] = tel;
  Alerts.evaluate(tel);
  refreshBadge();

  // Refrescar vista activa sin re-renderizar todo
  const activeView = document.querySelector('.view.active')?.id?.replace('view-', '');
  if (activeView === 'dashboard') Dashboard.render();
  if (activeView === 'alerts')    Alerts.render();
  if (activeView === 'devices')   Devices.render();
  if (document.getElementById('scada-overlay').style.display === 'flex') SCADA.render();
}

function refreshBadge() {
  const el = document.getElementById('alerts-badge');
  if (el) el.textContent = STATE.alerts.length || '';
  el.style.display = STATE.alerts.length ? 'inline-flex' : 'none';
}

/* ─── ARRANQUE ──────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', async () => {
  startClock();

  const banner = document.getElementById('error-banner');

  try {
    await API.init(onTelemetryUpdate);
    STATE.config = API.getConfig();
    Dashboard.render();
    console.log('[APP] SiloMonitor iniciado ✓');
  } catch (err) {
    console.error('[APP] Error de conexión:', err);
    if (banner) {
      banner.textContent = `⚠ No se pudo conectar a ThingsBoard Cloud: ${err.message}`;
      banner.style.display = 'flex';
    }
  }
});
