/**
 * dashboard.js — Vista principal (resumen de silos)
 */
const Dashboard = (() => {

  function silos() { return Object.values(STATE.silos); }

  function render() {
    const all = silos();
    if (!all.length) return;

    const cfg      = API.getConfig();
    const alarms   = all.filter(s => s.status === 'alarm').length;
    const warnings = all.filter(s => s.status === 'warning').length;
    const avg      = (all.reduce((a, s) => a + s.level, 0) / all.length).toFixed(1);

    document.getElementById('kpi-a').textContent   = alarms;
    document.getElementById('kpi-w').textContent   = warnings;
    document.getElementById('kpi-avg').textContent = avg + '%';

    // ── Tarjetas de bloque ──
    const grid = document.getElementById('blocks-grid');
    if (!grid || !cfg) return;
    grid.innerHTML = '';

    [1, 2, 3].forEach(bid => {
      const bs   = all.filter(s => s.block === bid);
      if (!bs.length) return;
      const info = cfg.blocks[String(bid)];
      const avg  = (bs.reduce((a, s) => a + s.level, 0) / bs.length).toFixed(1);
      const mn   = Math.min(...bs.map(s => s.level));
      const mx   = Math.max(...bs.map(s => s.level));
      const hasA = bs.some(s => s.status === 'alarm');
      const hasW = bs.some(s => s.status === 'warning');
      const st   = hasA ? 'alarm' : hasW ? 'warning' : 'normal';

      const stLabel = hasA ? 'Alarma' : hasW ? 'Advertencia' : 'Normal';
      const stColor = hasA ? '#cc2200' : hasW ? '#c17900' : '#1a7a3f';
      const stBg    = hasA ? '#ffe8e5' : hasW ? '#fff8e1' : '#e8f5ec';

      const minis = bs.map(s => {
        const fillColor = s.status === 'alarm' ? '#cc2200'
          : s.status === 'warning' ? '#e09600' : '#5a8a5a';
        const labelColor = s.status === 'alarm' ? '#cc2200'
          : s.status === 'warning' ? '#c17900' : '#333';
        return `
          <div style="display:flex;flex-direction:column;align-items:center;gap:3px;">
            <div style="font-size:9px;font-weight:700;color:${labelColor};letter-spacing:.3px;">
              S${String(s.silo_id).padStart(2,'0')}
            </div>
            <div style="width:22px;height:38px;border:1.5px solid #999;border-radius:2px;
                        background:#e8e8e8;position:relative;overflow:hidden;">
              <div style="position:absolute;bottom:0;left:0;right:0;height:${s.level}%;
                          background:${fillColor};opacity:.85;"></div>
            </div>
            <div style="font-size:9px;font-weight:700;color:${labelColor};">${s.level.toFixed(0)}%</div>
          </div>`;
      }).join('');

      const warnings_note = bs.filter(s => s.status !== 'normal')
        .map(s => `S${String(s.silo_id).padStart(2,'0')} ${s.level.toFixed(0)}%`)
        .join('  ·  ');

      grid.innerHTML += `
        <div class="block-card ${st}">
          <div class="block-header">
            <div>
              <div class="block-name">${info.name}</div>
              <div class="block-area">${info.area} &nbsp;·&nbsp; Silos ${String(bs[0].silo_id).padStart(2,'0')}–${String(bs[bs.length-1].silo_id).padStart(2,'0')}</div>
            </div>
            <span class="block-badge" style="background:${stBg};color:${stColor};border-color:${stColor}40;">${stLabel}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 8px;">${minis}</div>
          ${warnings_note ? `<div class="block-alert-note">${warnings_note}</div>` : ''}
          <div class="block-stats">
            <div class="bs-item"><div class="bs-lbl">Silos</div><div class="bs-val blue">${bs.length}</div></div>
            <div class="bs-item"><div class="bs-lbl">Promedio</div><div class="bs-val" style="color:${stColor}">${avg}%</div></div>
            <div class="bs-item"><div class="bs-lbl">Mín / Máx</div><div class="bs-val gray">${mn.toFixed(0)}% / ${mx.toFixed(0)}%</div></div>
          </div>
        </div>`;
    });

    // ── Sensor de referencia ──
    const s0 = STATE.silos[1];
    if (s0) {
      const attrs = [
        { k: 'Nivel líquido', v: s0.liquid_level_mm.toLocaleString() + ' mm' },
        { k: 'Altura vacía',  v: s0.empty_height_mm.toLocaleString() + ' mm' },
        { k: 'Rango',         v: s0.range.toLocaleString() + ' mm' },
        { k: 'Fade Zone',     v: s0.fade_zone + ' mm' },
        { k: 'Damp',          v: s0.damp },
        { k: 'Bus Address',   v: s0.bus_address },
        { k: 'Sensor Unit',   v: s0.sensor_unit },
        { k: 'Media Type',    v: s0.media_type },
        { k: 'Vess Type',     v: s0.vess_type },
      ];
      const ra = document.getElementById('ref-attrs');
      if (ra) ra.innerHTML = attrs.map(a =>
        `<div class="ref-attr"><div class="ra-key">${a.k}</div><div class="ra-val">${a.v}</div></div>`
      ).join('');
    }

    // ── Estado del sistema ──
    const na = all.filter(s => s.status === 'normal').length;
    const wa = all.filter(s => s.status === 'warning').length;
    const aa = all.filter(s => s.status === 'alarm').length;
    const ss = document.getElementById('sys-status');
    const lastSync = all.reduce((l, s) => s.last_sync > l ? s.last_sync : l, new Date(0));
    if (ss) ss.innerHTML = `
      <div class="sys-row"><span class="sys-key">Sensores activos</span><span class="sys-val ok">${all.length} / 19</span></div>
      <div class="sys-row"><span class="sys-key">ThingsBoard Cloud</span><span class="sys-val ok">● Conectado</span></div>
      <div class="sys-row"><span class="sys-key">Protocolo</span><span class="sys-val">REST HTTP</span></div>
      <div class="sys-row"><span class="sys-key">Último sync</span><span class="sys-val">${lastSync.toLocaleTimeString('es-DO',{hour12:false})}</span></div>
      <div style="margin-top:8px;font-size:10px;color:#888;text-transform:uppercase;letter-spacing:.5px;margin-bottom:5px;">Distribución</div>
      <div style="display:flex;height:8px;border-radius:3px;overflow:hidden;gap:1px;">
        <div style="flex:${na};background:#3d7a3d;"></div>
        <div style="flex:${wa};background:#d4a017;"></div>
        <div style="flex:${aa};background:#cc2200;"></div>
      </div>
      <div style="display:flex;gap:14px;margin-top:5px;font-size:10px;color:#666;">
        <span>🟢 Normal: ${na}</span>
        <span>🟡 Advertencia: ${wa}</span>
        <span>🔴 Alarma: ${aa}</span>
      </div>`;
  }

  return { render };
})();
