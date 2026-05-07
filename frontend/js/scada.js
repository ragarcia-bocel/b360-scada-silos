/**
 * scada.js — Vista SCADA · Estándar ISA-101 High Performance HMI
 *
 * Paleta ISA-101:
 *   Fondo:         #C8C8C8  (gris medio)
 *   Equipos OK:    #A0A0A0  (gris, sin colores vivos)
 *   Advertencia:   #E8B800  (amarillo ámbar)
 *   Alarma:        #CC2200  (rojo)
 *   Tuberías:      #CC0000  (rojo, como en imagen de referencia)
 *   Texto:         #000000  negro
 */
const SCADA = (() => {

  /* ── Dimensiones del silo SVG ── */
  //  Anatomía real de un silo:
  //    [tubo sensor]   ← pequeño tubo vertical en la punta
  //    [cono/techo]    ← triángulo, como el techo cónico de un silo
  //    [cuerpo]        ← cilindro rectangular con nivel de llenado
  //    [patas]         ← soporte inferior
  const SW       = 72;   // ancho total
  const SH       = 128;  // alto total
  const CX       = SW / 2;

  // Tubo sensor encima del cono
  const PIPE_TOP  = 0;
  const PIPE_H    = 10;
  const PIPE_W    = 5;

  // Cono (techo triangular)
  const CONE_TIP  = PIPE_H;          // punta del triángulo (y)
  const CONE_BOT  = PIPE_H + 22;     // base del triángulo (y) — donde empieza el cuerpo
  const CONE_L    = 4;               // x izquierda de la base del cono
  const CONE_R    = SW - 4;          // x derecha de la base del cono

  // Cuerpo rectangular
  const BODY_TOP  = CONE_BOT;
  const BODY_H    = 78;
  const BODY_L    = 4;
  const BODY_R    = SW - 4;
  const BODY_W    = BODY_R - BODY_L;

  // Patas
  const LEG_TOP   = BODY_TOP + BODY_H;
  const LEG_H     = 10;

  /* ── Colores ISA-101 ── */
  const C = {
    bg:          '#C8C8C8',
    blockBg:     '#D4D4D4',
    blockBorder: '#888888',
    siloBg:      '#B8B8B8',
    siloStroke:  '#606060',
    siloFill:    '#909090',
    coneFill:    '#C0C0C0',
    coneStroke:  '#606060',
    warning:     '#E8B800',
    alarm:       '#CC2200',
    pipe:        '#CC0000',
    textNormal:  '#000000',
    textWarn:    '#7A5800',
    textAlarm:   '#CC0000',
  };

  /* ── Genera SVG de un silo industrial ── */
  function siloSVG(silo) {
    const lv     = Math.min(100, Math.max(0, silo.level));
    const fillH  = Math.round(BODY_H * lv / 100);
    const fillY  = BODY_TOP + BODY_H - fillH;

    const fillColor = silo.status === 'alarm'   ? C.alarm
                    : silo.status === 'warning' ? C.warning
                    : C.siloFill;

    // 1. Tubo sensor en la punta del cono
    const sensorPipe = `
      <rect x="${CX - PIPE_W/2}" y="${PIPE_TOP}" width="${PIPE_W}" height="${PIPE_H}"
            fill="#707070" stroke="#505050" stroke-width=".8"/>
      <rect x="${CX - PIPE_W/2 - 2}" y="${PIPE_TOP}" width="${PIPE_W + 4}" height="3"
            fill="#505050"/>`;

    // 2. Cono triangular (techo del silo)
    //    Triángulo: punta arriba en CX, base en CONE_BOT
    const cone = `
      <polygon points="${CX},${CONE_TIP} ${CONE_L},${CONE_BOT} ${CONE_R},${CONE_BOT}"
               fill="${C.coneFill}" stroke="${C.coneStroke}" stroke-width="1.5"
               stroke-linejoin="round"/>
      <!-- línea de caballete central del cono — detalle realista -->
      <line x1="${CX}" y1="${CONE_TIP + 1}" x2="${CX}" y2="${CONE_BOT}"
            stroke="#909090" stroke-width=".6" stroke-dasharray="2,3"/>`;

    // 3. Cuerpo rectangular
    const body = `
      <rect x="${BODY_L}" y="${BODY_TOP}" width="${BODY_W}" height="${BODY_H}"
            fill="${C.siloBg}" stroke="${C.siloStroke}" stroke-width="1.5"/>`;

    // 4. Relleno del nivel (clippeado al cuerpo)
    const clipPath = `
      <clipPath id="clip-${silo.silo_id}">
        <rect x="${BODY_L + 1}" y="${BODY_TOP}" width="${BODY_W - 2}" height="${BODY_H}"/>
      </clipPath>`;

    const fill = fillH > 0 ? `
      <rect x="${BODY_L + 1}" y="${fillY}" width="${BODY_W - 2}" height="${fillH}"
            fill="${fillColor}" opacity="0.88"
            clip-path="url(#clip-${silo.silo_id})"/>` : '';

    // 5. Lineas de escala (25 / 50 / 75 %) sutiles
    const gridLine = (pct) => {
      const y = BODY_TOP + BODY_H - Math.round(BODY_H * pct / 100);
      return `<line x1="${BODY_L}" y1="${y}" x2="${BODY_R}" y2="${y}" stroke="#888" stroke-width=".5" stroke-dasharray="2,2"/>`;
    };
    const grid = [25, 50, 75].map(gridLine).join('');

    // 6. Patas
    const legs = `
      <rect x="${BODY_L + 6}"  y="${LEG_TOP}" width="5" height="${LEG_H}" fill="#777"/>
      <rect x="${BODY_R - 11}" y="${LEG_TOP}" width="5" height="${LEG_H}" fill="#777"/>
      <rect x="${BODY_L + 2}"  y="${LEG_TOP + LEG_H - 2}" width="${BODY_W - 4}" height="2" fill="#666"/>`;

    return `<svg width="${SW}" height="${SH}" viewBox="0 0 ${SW} ${SH}" xmlns="http://www.w3.org/2000/svg">
      <defs>${clipPath}</defs>
      ${body}
      ${fill}
      ${grid}
      ${cone}
      ${sensorPipe}
      ${legs}
    </svg>`;
  }

  /* ── Construye una celda de silo completa (label + svg + nivel) ── */
  function siloCell(silo) {
    const labelColor = silo.status === 'alarm'   ? C.textAlarm
                     : silo.status === 'warning' ? C.textWarn
                     : C.textNormal;
    const levelColor = silo.status === 'alarm'   ? C.alarm
                     : silo.status === 'warning' ? '#8A6400'
                     : '#222';

    const statusLine = silo.status === 'alarm'
      ? `<div style="font-size:9px;font-weight:900;color:${C.alarm};letter-spacing:.5px;margin-top:1px;">Alarma</div>`
      : silo.status === 'warning'
      ? `<div style="font-size:9px;font-weight:900;color:#8A6400;letter-spacing:.5px;margin-top:1px;">Advertencia</div>`
      : '';

    return `
      <div class="scada-silo-cell" data-id="${silo.silo_id}"
           title="Silo ${silo.silo_id} · ${silo.level.toFixed(1)}% · ${silo.status}">
        <div class="scada-silo-label" style="color:${labelColor};">${silo.label}</div>
        <div class="scada-silo-svg">${siloSVG(silo)}</div>
        <div style="font-size:10px;font-weight:700;color:${levelColor};margin-top:2px;">
          Nivel ${silo.level.toFixed(1)}%
        </div>
        ${statusLine}
      </div>`;
  }

  /* ── Tuberías rojas SVG para un bloque ── */
  /* Bloque 1: 9 silos en grilla 3×3, con 2 filas de tubería horizontal */
  function pipesBloque1() {
    // La tubería une todas las columnas en 2 niveles: fila superior y fila media
    // Medidas aproximadas en px según el layout CSS (3 col × 3 row)
    // Se dibuja como overlay encima del grid
    const colW = 100, rowH = 170;
    const x1 = 16, x2 = 16 + colW, x3 = 16 + colW * 2;
    const yTop = 20, yMid = 20 + rowH;

    return `<svg class="scada-pipes" viewBox="0 0 330 360" xmlns="http://www.w3.org/2000/svg"
                 style="position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;">
      <!-- Fila 1: horizontal top -->
      <line x1="${x1}" y1="${yTop}" x2="${x3+68}" y2="${yTop}" stroke="${C.pipe}" stroke-width="3"/>
      <!-- Bajadas fila 1 -->
      <line x1="${x1}"        y1="${yTop}" x2="${x1}"        y2="${yTop+30}" stroke="${C.pipe}" stroke-width="3"/>
      <line x1="${x2}"        y1="${yTop}" x2="${x2}"        y2="${yTop+30}" stroke="${C.pipe}" stroke-width="3"/>
      <line x1="${x3+68}"     y1="${yTop}" x2="${x3+68}"     y2="${yTop+30}" stroke="${C.pipe}" stroke-width="3"/>
      <!-- Fila 2: horizontal mid -->
      <line x1="${x1}" y1="${yMid}" x2="${x3+68}" y2="${yMid}" stroke="${C.pipe}" stroke-width="3"/>
      <!-- Bajadas fila 2 -->
      <line x1="${x1}"        y1="${yMid}" x2="${x1}"        y2="${yMid+30}" stroke="${C.pipe}" stroke-width="3"/>
      <line x1="${x2}"        y1="${yMid}" x2="${x2}"        y2="${yMid+30}" stroke="${C.pipe}" stroke-width="3"/>
      <line x1="${x3+68}"     y1="${yMid}" x2="${x3+68}"     y2="${yMid+30}" stroke="${C.pipe}" stroke-width="3"/>
      <!-- Conector vertical izquierdo -->
      <line x1="${x1}" y1="${yTop}" x2="${x1}" y2="${yMid}" stroke="${C.pipe}" stroke-width="3"/>
    </svg>`;
  }

  function pipesBloque2() {
    const colW = 110;
    const x1 = 16, x2 = 16 + colW, x3 = 16 + colW * 2;
    const yTop = 20, yMid = 20 + 165;

    return `<svg class="scada-pipes" viewBox="0 0 380 340" xmlns="http://www.w3.org/2000/svg"
                 style="position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;">
      <!-- Horizontal fila 1 -->
      <line x1="${x1}" y1="${yTop}" x2="${x3+70}" y2="${yTop}" stroke="${C.pipe}" stroke-width="3"/>
      <line x1="${x1}"     y1="${yTop}" x2="${x1}"     y2="${yTop+35}" stroke="${C.pipe}" stroke-width="3"/>
      <line x1="${x2}"     y1="${yTop}" x2="${x2}"     y2="${yTop+35}" stroke="${C.pipe}" stroke-width="3"/>
      <line x1="${x3+70}"  y1="${yTop}" x2="${x3+70}"  y2="${yTop+35}" stroke="${C.pipe}" stroke-width="3"/>
      <!-- Horizontal fila 2 -->
      <line x1="${x1}" y1="${yMid}" x2="${x3+70}" y2="${yMid}" stroke="${C.pipe}" stroke-width="3"/>
      <line x1="${x1}"     y1="${yMid}" x2="${x1}"     y2="${yMid+35}" stroke="${C.pipe}" stroke-width="3"/>
      <line x1="${x2}"     y1="${yMid}" x2="${x2}"     y2="${yMid+35}" stroke="${C.pipe}" stroke-width="3"/>
      <line x1="${x3+70}"  y1="${yMid}" x2="${x3+70}"  y2="${yMid+35}" stroke="${C.pipe}" stroke-width="3"/>
      <!-- Conector vertical izquierdo -->
      <line x1="${x1}" y1="${yTop}" x2="${x1}" y2="${yMid}" stroke="${C.pipe}" stroke-width="3"/>
    </svg>`;
  }

  function pipesBloque3() {
    const colW = 130;
    const x1 = 16, x2 = 16 + colW;
    const yTop = 20, yMid = 20 + 165;

    return `<svg class="scada-pipes" viewBox="0 0 320 340" xmlns="http://www.w3.org/2000/svg"
                 style="position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;">
      <!-- Horizontal fila 1 -->
      <line x1="${x1}" y1="${yTop}" x2="${x2+72}" y2="${yTop}" stroke="${C.pipe}" stroke-width="3"/>
      <line x1="${x1}"    y1="${yTop}" x2="${x1}"    y2="${yTop+35}" stroke="${C.pipe}" stroke-width="3"/>
      <line x1="${x2+72}" y1="${yTop}" x2="${x2+72}" y2="${yTop+35}" stroke="${C.pipe}" stroke-width="3"/>
      <!-- Horizontal fila 2 -->
      <line x1="${x1}" y1="${yMid}" x2="${x2+72}" y2="${yMid}" stroke="${C.pipe}" stroke-width="3"/>
      <line x1="${x1}"    y1="${yMid}" x2="${x1}"    y2="${yMid+35}" stroke="${C.pipe}" stroke-width="3"/>
      <line x1="${x2+72}" y1="${yMid}" x2="${x2+72}" y2="${yMid+35}" stroke="${C.pipe}" stroke-width="3"/>
      <!-- Conector vertical izquierdo -->
      <line x1="${x1}" y1="${yTop}" x2="${x1}" y2="${yMid}" stroke="${C.pipe}" stroke-width="3"/>
    </svg>`;
  }

  /* ── RENDER ── */
  function render() {
    const silos = Object.values(STATE.silos);
    if (!silos.length) return;

    const b1 = silos.filter(s => s.block === 1);
    const b2 = silos.filter(s => s.block === 2);
    const b3 = silos.filter(s => s.block === 3);

    const alarms   = silos.filter(s => s.status === 'alarm').length;
    const warnings = silos.filter(s => s.status === 'warning').length;

    // Actualizar badges del header SCADA
    const sbA = document.getElementById('sb-alarm');
    const sbW = document.getElementById('sb-warn');
    if (sbA) sbA.textContent  = `${alarms} ALARMA${alarms!==1?'S':''}`;
    if (sbW) sbW.textContent  = `${warnings} ADVERTENCIA${warnings!==1?'S':''}`;
    if (sbA) sbA.style.display = alarms   ? 'inline' : 'none';
    if (sbW) sbW.style.display = warnings ? 'inline' : 'none';

    const body = document.getElementById('scada-body');
    if (!body) return;

    // Filas de silos por bloque
    const row1_b1 = b1.slice(0, 3);  // Silos 01-03
    const row2_b1 = b1.slice(3, 6);  // Silos 04-06
    const row3_b1 = b1.slice(6, 9);  // Silos 07-09

    const row1_b2 = b2.slice(0, 3);  // Silos 10-12
    const row2_b2 = b2.slice(3, 6);  // Silos 13-15

    const row1_b3 = b3.slice(0, 2);  // Silos 16-17
    const row2_b3 = b3.slice(2, 4);  // Silos 18-19

    body.innerHTML = `
      <div class="scada-layout">

        <!-- ═══ BLOQUE 1 (izquierda) ═══ -->
        <div class="scada-block" style="grid-area:b1;">
          <div class="scada-block-title">BLOQUE 1 – ÁREA SUPERIOR IZQUIERDA</div>
          <div class="scada-silo-grid g3" style="position:relative;">
            ${pipesBloque1()}
            ${row1_b1.map(siloCell).join('')}
            ${row2_b1.map(siloCell).join('')}
            ${row3_b1.map(siloCell).join('')}
          </div>
        </div>

        <!-- ═══ BLOQUE 2 (derecha arriba) ═══ -->
        <div class="scada-block" style="grid-area:b2;">
          <div class="scada-block-title">BLOQUE 2 – ÁREA CENTRAL DERECHA</div>
          <div class="scada-silo-grid g3" style="position:relative;">
            ${pipesBloque2()}
            ${row1_b2.map(siloCell).join('')}
            ${row2_b2.map(siloCell).join('')}
          </div>
        </div>

        <!-- ═══ BLOQUE 3 (derecha abajo) ═══ -->
        <div class="scada-block" style="grid-area:b3;">
          <div class="scada-block-title">BLOQUE 3 – ÁREA INFERIOR DERECHA</div>
          <div class="scada-silo-grid g2" style="position:relative;">
            ${pipesBloque3()}
            ${row1_b3.map(siloCell).join('')}
            ${row2_b3.map(siloCell).join('')}
          </div>
        </div>

      </div>`;

    // Tooltip en celdas
    body.querySelectorAll('.scada-silo-cell').forEach(cell => {
      cell.addEventListener('mouseenter', e => {
        const id  = parseInt(cell.dataset.id);
        const s   = STATE.silos[id];
        if (!s) return;
        const tt = document.getElementById('scada-tooltip');
        tt.innerHTML = `
          <div style="font-weight:900;margin-bottom:6px;border-bottom:1px solid #999;padding-bottom:4px;">
            ${s.label} — ${s.status.toUpperCase()}
          </div>
          <div class="tt-row"><span>Nivel</span><span><strong>${s.level.toFixed(1)}%</strong></span></div>
          <div class="tt-row"><span>Nivel mm</span><span>${s.liquid_level_mm.toLocaleString()}</span></div>
          <div class="tt-row"><span>H. Vacía</span><span>${s.empty_height_mm.toLocaleString()} mm</span></div>
          <div class="tt-row"><span>Rango</span><span>${s.range.toLocaleString()} mm</span></div>
          <div class="tt-row"><span>Bus Addr</span><span>${s.bus_address}</span></div>
          <div class="tt-row"><span>Damp</span><span>${s.damp}</span></div>
          <div class="tt-row"><span>Estado TB</span><span>${s.tb_status}</span></div>`;
        tt.style.display = 'block';
      });
      cell.addEventListener('mousemove', e => {
        const tt = document.getElementById('scada-tooltip');
        tt.style.left = (e.clientX + 14) + 'px';
        tt.style.top  = (e.clientY - 10) + 'px';
      });
      cell.addEventListener('mouseleave', () => {
        document.getElementById('scada-tooltip').style.display = 'none';
      });
    });
  }

  return { render };
})();