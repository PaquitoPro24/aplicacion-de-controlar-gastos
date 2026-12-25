/* Gráficas: barras por mes, barra de reparto, calendario y medidores. */
(function (H) {
  'use strict';
  const esc = H.esc;
  const G = H.graficas = {};

  // Escala con números redondos: 0, 5 mil, 10 mil...
  const pasos = (max) => {
    const crudo = max / 3 || 1;
    const p = 10 ** Math.floor(Math.log10(crudo));
    const paso = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= crudo);
    return Array.from({ length: Math.ceil(max / paso) + 1 }, (_, i) => i * paso);
  };

  const columna = (x, y, w, h, clase) => {
    if (h <= 0) return '';
    const r = Math.min(4, h, w / 2);
    return `<path class="${clase}" d="M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z"/>`;
  };

  // Entradas contra salidas, seis meses. Cada mes completo es zona de contacto.
  G.meses = (serie, ancho) => {
    const alto = 220, izq = 52, abajo = 26, arriba = 12;
    const marcas = pasos(Math.max(1, ...serie.flatMap((s) => [s.entradas, s.salidas])));
    const tope = marcas[marcas.length - 1];
    const y = (v) => arriba + (alto - arriba - abajo) * (1 - v / tope);
    const banda = (ancho - izq) / serie.length;
    const w = Math.min(22, (banda - 14) / 2);
    const grande = tope >= 10000;
    return `<svg width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" role="group" aria-label="Entradas y salidas de los últimos ${serie.length} meses">
      ${marcas.map((m) => `<line class="reja" x1="${izq}" x2="${ancho}" y1="${y(m)}" y2="${y(m)}"/><text class="eje" x="${izq - 8}" y="${y(m) + 4}" text-anchor="end">${esc(grande ? (m ? `${H.simbolo()}${m / 1000}k` : '0') : m.toLocaleString('es-MX'))}</text>`).join('')}
      ${serie.map((s, i) => {
        const x = izq + banda * i;
        const cx = x + banda / 2;
        const base = y(0);
        return `<g class="mes" tabindex="0" role="img" data-dato="${esc(JSON.stringify([H.nombreMes(s.mes), ['entrada', 'Entró', H.dinero(s.entradas, { redondo: true })], ['salida', 'Salió', H.dinero(s.salidas, { redondo: true })]]))}"
          aria-label="${esc(`${H.nombreMes(s.mes)}: entró ${H.dinero(s.entradas, { redondo: true })}, salió ${H.dinero(s.salidas, { redondo: true })}`)}">
          <rect class="zona" x="${x}" y="${arriba}" width="${banda}" height="${alto - arriba}"/>
          ${columna(cx - w - 1, y(s.entradas), w, base - y(s.entradas), 'm-entrada')}${columna(cx + 1, y(s.salidas), w, base - y(s.salidas), 'm-salida')}
          <text class="eje" x="${cx}" y="${alto - 7}" text-anchor="middle">${H.mesCorto(s.mes)}</text></g>`;
      }).join('')}
    </svg>`;
  };
  G.tablaMeses = (serie) => `<details class="tabla"><summary>Ver en tabla</summary><table><thead><tr><th scope="col">Mes</th><th scope="col">Entró</th><th scope="col">Salió</th><th scope="col">Quedó</th></tr></thead><tbody>
    ${serie.map((s) => `<tr><th scope="row">${H.nombreMes(s.mes)}</th><td>${H.dinero(s.entradas, { redondo: true })}</td><td>${H.dinero(s.salidas, { redondo: true })}</td><td>${H.dinero(s.entradas - s.salidas, { redondo: true })}</td></tr>`).join('')}</tbody></table></details>`;

  // De cada $100 que entran: un solo total partido en necesidades, gustos, hormigas y lo que queda.
  G.reparto = (p) => {
    const total = Math.max(p.entradas, p.salidas);
    if (total <= 0) return '';
    const partes = [
      ['necesidad', 'Necesario', p.grupos.necesidad], ['gusto', 'Gustos', p.grupos.gusto],
      ['hormiga', 'Hormigas', p.grupos.hormiga], ['queda', 'Te queda', Math.max(0, p.queda)]
    ].map(([clave, nombre, monto]) => ({ clave, nombre, monto, cien: Math.round((monto / total) * 100) }));
    // Que los redondeos sumen 100 exactos: la diferencia va a la parte más grande.
    const resto = 100 - partes.reduce((t, x) => t + x.cien, 0);
    partes.reduce((a, b) => (b.monto > a.monto ? b : a)).cien += resto;
    return `<div class="reparto" role="img" aria-label="${esc(partes.map((x) => `${x.nombre}: ${x.cien} de cada 100`).join('; '))}">
      ${partes.filter((x) => x.monto > 0).map((x) => `<span class="m-${x.clave}" style="flex-grow:${x.monto / total}" data-dato="${esc(JSON.stringify([x.nombre, [x.clave, `${x.cien} de cada 100`, H.dinero(x.monto, { redondo: true })]]))}">${x.monto / total > 0.08 ? H.simbolo() + x.cien : ''}</span>`).join('')}
    </div>
    <ul class="leyenda">${partes.map((x) => `<li><i class="m-${x.clave}"></i>${x.nombre}<b>${H.dinero(x.monto, { redondo: true })}</b></li>`).join('')}</ul>`;
  };

  // Calendario del mes: entre más fuerte el amarillo, más se llevaron las hormigas ese día.
  G.calendario = (dias, hoy) => {
    const max = Math.max(...dias.map((d) => d.monto));
    const hueco = (H.diaSemana(dias[0].fecha) + 6) % 7; // la semana empieza en lunes
    const nivel = (m) => (m <= 0 ? 0 : Math.min(4, Math.ceil((m / max) * 4)));
    return `<div class="calendario">
      ${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => `<span class="sem">${d}</span>`).join('')}
      ${hueco ? `<span style="grid-column:span ${hueco}"></span>` : ''}
      ${dias.map((d) => {
        const texto = d.veces ? `${H.plural(d.veces, 'hormiga', 'hormigas')}, ${H.dinero(d.monto, { redondo: true })}` : 'Sin hormigas';
        return `<span class="dia n${nivel(d.monto)}${d.fecha === hoy ? ' hoy' : ''}${d.fecha > hoy ? ' futuro' : ''}" tabindex="${d.veces ? 0 : -1}" ${d.fecha <= hoy ? `data-dato="${esc(JSON.stringify([H.fechaAmable(d.fecha, hoy), ['hormiga', H.plural(d.veces, 'hormiga', 'hormigas'), H.dinero(d.monto, { redondo: true })]]))}"` : ''} aria-label="${esc(`${H.fechaAmable(d.fecha, hoy)}: ${texto}`)}">${H.diaDe(d.fecha)}</span>`;
      }).join('')}
    </div>`;
  };

  G.medidor = (uso, clase = '') => `<span class="medidor ${clase}"><i style="width:${Math.min(100, Math.max(uso > 0 ? 2 : 0, uso * 100)).toFixed(1)}%"></i></span>`;
})(globalThis.H ??= {});
