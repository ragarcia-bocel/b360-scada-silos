/**
 * alerts.js — Evaluación y renderizado de alertas
 */
const Alerts = (() => {
  let _filter = 'all';

  function evaluate(tel) {
    const cfg = API.getConfig();
    if (!cfg) return;
    const t = cfg.thresholds;
    const lv = tel.level;
    const id = tel.silo_id;
    const now = new Date();
    const newAlerts = [];

    if (lv >= t.alarm_high)
      newAlerts.push({ id: `${id}-hi-a`, type:'alarm',   silo:id, title:'Nivel crítico — riesgo de desbordamiento',
        desc:`${tel.label} supera el ${t.alarm_high}%. Acción inmediata requerida.`, ts:now });
    else if (lv >= t.warning_high)
      newAlerts.push({ id: `${id}-hi-w`, type:'warning', silo:id, title:'Nivel de llenado elevado',
        desc:`${tel.label} está al ${lv.toFixed(1)}%. Cerca del umbral de alarma (${t.alarm_high}%).`, ts:now });

    if (lv <= t.alarm_low)
      newAlerts.push({ id: `${id}-lo-a`, type:'alarm',   silo:id, title:'Nivel crítico bajo — riesgo de vaciado',
        desc:`${tel.label} está al ${lv.toFixed(1)}%. Recargar de inmediato.`, ts:now });
    else if (lv <= t.warning_low)
      newAlerts.push({ id: `${id}-lo-w`, type:'warning', silo:id, title:'Nivel bajo — programar recarga',
        desc:`${tel.label} está al ${lv.toFixed(1)}%. Por debajo del mínimo recomendado (${t.warning_low}%).`, ts:now });

    const secsSinceSync = (now - (tel.last_sync || now)) / 1000;
    if (secsSinceSync > 90)
      newAlerts.push({ id: `${id}-sync`, type:'warning', silo:id, title:'Sensor sin respuesta',
        desc:`${tel.label} no reporta datos hace ${Math.round(secsSinceSync)}s. Verificar sensor.`, ts:now });

    STATE.alerts = STATE.alerts
      .filter(a => a.silo !== id)
      .concat(newAlerts)
      .sort((a, b) => (a.type==='alarm'?0:1) - (b.type==='alarm'?0:1) || b.ts - a.ts);
  }

  function render() {
    const all      = STATE.alerts;
    const alarms   = all.filter(a => a.type === 'alarm').length;
    const warnings = all.filter(a => a.type === 'warning').length;
    const filtered = _filter === 'all' ? all : all.filter(a => a.type === _filter);

    const fb = document.getElementById('filter-bar');
    if (fb) fb.innerHTML = `
      <button class="fbtn ${_filter==='all'?'active':''}"     onclick="Alerts.setFilter('all',this)">Todas (${all.length})</button>
      <button class="fbtn alarm ${_filter==='alarm'?'active':''}"  onclick="Alerts.setFilter('alarm',this)">🚨 Alarmas (${alarms})</button>
      <button class="fbtn warning ${_filter==='warning'?'active':''}" onclick="Alerts.setFilter('warning',this)">⚠️ Advertencias (${warnings})</button>`;

    const list = document.getElementById('alerts-list');
    if (!list) return;

    if (!filtered.length) {
      list.innerHTML = `<div class="empty-state">✅ Sin alertas en esta categoría</div>`;
      return;
    }

    list.innerHTML = filtered.map(a => {
      const s  = Math.round((Date.now() - a.ts) / 1000);
      const ago = s < 60 ? `hace ${s}s` : s < 3600 ? `hace ${Math.round(s/60)}min` : `hace ${(s/3600).toFixed(1)}h`;
      return `
        <div class="alert-item ${a.type}">
          <div class="alert-ico ${a.type}">${a.type==='alarm'?'🚨':'⚠️'}</div>
          <div class="alert-body">
            <div class="alert-title">${a.title}</div>
            <div class="alert-desc">${a.desc}</div>
          </div>
          <div class="alert-meta">
            <div class="alert-silo ${a.type}">SILO ${String(a.silo).padStart(2,'0')}</div>
            <div class="alert-time">${ago}</div>
            <div class="alert-badge ${a.type}">${a.type==='alarm'?'ALARMA':'ADVERTENCIA'}</div>
          </div>
        </div>`;
    }).join('');
  }

  function setFilter(f, btn) {
    _filter = f;
    document.querySelectorAll('.fbtn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    render();
  }

  return { evaluate, render, setFilter };
})();
