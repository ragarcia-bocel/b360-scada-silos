/**
 * devices.js — Vista de dispositivos / sensores
 */
const Devices = (() => {

  function render() {
    const silos = Object.values(STATE.silos);
    const tbody = document.getElementById('dev-tbody');
    if (!tbody) return;

    tbody.innerHTML = silos.map(s => {
      const cfg = API.getConfig();
      const blockName = cfg?.blocks[String(s.block)]?.name || `Bloque ${s.block}`;
      const stLabel = s.status === 'alarm' ? 'ALARMA' : s.status === 'warning' ? 'ADVERTENCIA' : 'ACTIVO';
      const stColor = s.status === 'alarm' ? '#cc2200' : s.status === 'warning' ? '#c17900' : '#1a7a3f';
      const stBg    = s.status === 'alarm' ? '#ffe8e5' : s.status === 'warning' ? '#fff8e1' : '#e8f5ec';
      const ago     = Math.round((Date.now() - (s.last_sync || Date.now())) / 1000);
      const agoStr  = ago < 60 ? `${ago}s` : `${Math.round(ago/60)}min`;

      return `<tr>
        <td><strong>${s.label}</strong></td>
        <td>${blockName}</td>
        <td>
          <span style="padding:2px 8px;border-radius:3px;font-size:10px;font-weight:700;
                       background:${stBg};color:${stColor};border:1px solid ${stColor}50;">
            ${stLabel}
          </span>
        </td>
        <td>
          <div style="display:flex;align-items:center;gap:6px;">
            <div style="width:60px;height:6px;background:#e0e0e0;border-radius:2px;overflow:hidden;">
              <div style="height:100%;width:${s.level}%;background:${stColor};"></div>
            </div>
            <span style="font-weight:700;color:${stColor};">${s.level.toFixed(1)}%</span>
          </div>
        </td>
        <td class="mono">${s.liquid_level_mm.toLocaleString()}</td>
        <td class="mono">${s.empty_height_mm.toLocaleString()}</td>
        <td class="mono">${s.range.toLocaleString()}</td>
        <td class="mono">${s.bus_address}</td>
        <td class="mono">${s.sensor_unit}</td>
        <td class="mono">${s.media_type}</td>
        <td class="mono">${s.damp}</td>
        <td class="mono">${s.fade_zone}</td>
        <td style="font-size:10px;color:#999;">hace ${agoStr}</td>
      </tr>`;
    }).join('');
  }

  return { render };
})();
