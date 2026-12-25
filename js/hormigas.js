/* Las hormigas: el dibujo, la fila que camina y el corte del hormiguero. */
(function (H) {
  'use strict';
  const esc = H.esc;

  // Hormiga de perfil, mirando a la derecha. Las patas se mueven en dos grupos alternados.
  const CUERPO = `<svg class="bicho" viewBox="0 0 66 40" width="66" height="40" aria-hidden="true">
    <g class="patas b"><path d="M33 23 29 30 31 38M39 23 45 29 44 38M36 24 36 31 39 38"/></g>
    <g class="patas a"><path d="M32 23 25 28 22 38M36 24 34 31 30 38M40 23 48 28 52 38"/></g>
    <ellipse cx="15" cy="20" rx="13" ry="9.5"/><circle cx="28.5" cy="22" r="2.6"/>
    <ellipse cx="36" cy="20.5" rx="7.4" ry="5.4"/><circle cx="50" cy="16" r="7.6"/>
    <path class="antenas" d="M52 10C53 5 57 3 60 4M55 11C58 7 62 7 64 9"/>
    <circle class="ojo" cx="52.6" cy="14.4" r="2.1"/><ellipse class="brillo" cx="11" cy="15.6" rx="5" ry="2.2"/>
  </svg>`;
  H.bicho = () => CUERPO;

  // Fila de hormigas. Cada una carga un gasto real y se puede tocar.
  // El desfase se calcula con el reloj para que repintar la pantalla no las regrese al inicio.
  let fase = 0;
  H.fila = (movs, { ancho = 390, nueva = null, decorativa = false } = {}) => {
    const caben = Math.max(3, Math.min(11, Math.floor(ancho / 92)));
    const grupo = movs.slice(0, caben);
    const vuelta = Math.max(14, ancho / 26); // unos 26 px por segundo
    const ahora = Date.now() / 1000;
    if (nueva) fase = vuelta * 0.4 - (ahora % vuelta) + vuelta; // la recién llegada cae a la vista
    const cuerpo = grupo.map((m, i) => {
      const desfase = (ahora + fase + (vuelta * i) / grupo.length) % vuelta;
      const estilo = `--v:${vuelta.toFixed(1)}s;--r:-${desfase.toFixed(2)}s;--x:${((i + 0.5) / grupo.length * 100).toFixed(1)}`;
      const carga = `<span class="carga">${H.icono(H.cat(m.cat).icono, 18)}</span>`;
      if (decorativa) return `<span class="hormiga" style="${estilo}"><span class="cuerpo">${carga}${CUERPO}</span></span>`;
      return `<button type="button" class="hormiga${m.id === nueva ? ' nueva' : ''}" style="${estilo}" data-a="toca-hormiga" data-id="${esc(m.id)}"
        aria-label="${esc(`${H.corto(m.cat)}, ${H.dinero(m.monto)}, ${H.fechaAmable(m.fecha)}`)}"><span class="cuerpo">${carga}${CUERPO}</span></button>`;
    }).join('');
    return `<div class="fila-hormigas" style="--ancho:${ancho}px"${decorativa ? ' aria-hidden="true"' : ''}>${cuerpo}</div>`;
  };

  // Corte del hormiguero: una cámara por tipo de gasto; a más dinero, cámara más grande.
  H.hormiguero = (camaras, ancho, elegida) => {
    const cols = ancho < 560 ? 2 : ancho < 900 ? 3 : 4;
    const paso = ancho / cols;
    const max = Math.max(...camaras.map((c) => c.monto));
    const rMax = Math.min(paso / 2 - 12, 104);
    const rMin = Math.min(58, rMax);
    const puntos = camaras.map((c, i) => {
      const fila = Math.floor(i / cols);
      const col = i % cols;
      const rx = Math.max(rMin, rMax * Math.sqrt(c.monto / max));
      // En zigzag, como un túnel que baja: derecha a izquierda y de regreso.
      const x = paso * ((fila % 2 ? col : cols - 1 - col) + 0.5);
      return { ...c, x, y: 104 + fila * 142 + (col % 2 ? 22 : 0), rx, ry: rx * 0.36 + 28 };
    });
    const alto = Math.max(...puntos.map((p) => p.y + p.ry)) + 34;
    const entrada = { x: puntos[0].x, y: -4 };
    const tunel = [entrada, ...puntos].reduce((d, p, i, l) => {
      if (!i) return `M${p.x} ${p.y}`;
      const a = l[i - 1];
      const mx = (a.x + p.x) / 2;
      return Math.abs(a.x - p.x) < 8 ? `${d}L${p.x} ${p.y}` : `${d}C${mx} ${a.y + 26} ${mx} ${p.y - 26} ${p.x} ${p.y}`;
    }, '');
    return `<svg class="hormiguero" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" role="group" aria-label="Hormiguero: una cámara por cada tipo de gasto hormiga">
      <path class="tunel" d="${tunel}"/>
      ${puntos.map((p) => `<g class="camara${p.cat === elegida ? ' elegida' : ''}" role="button" tabindex="0" data-a="camara" data-cat="${esc(p.cat)}" id="camara-${esc(p.cat)}"
          aria-pressed="${p.cat === elegida}" aria-label="${esc(`${H.corto(p.cat)}: ${H.dinero(p.monto)}, ${H.plural(p.veces, 'vez', 'veces')}`)}">
        <ellipse cx="${p.x}" cy="${p.y}" rx="${p.rx}" ry="${p.ry}"/>
        <g transform="translate(${p.x - 9} ${p.y - 39})"><svg class="ico" width="18" height="18" viewBox="0 0 24 24">${H.trazos[H.cat(p.cat).icono]}</svg></g>
        <text class="nombre" x="${p.x}" y="${p.y - 3}">${esc(H.corto(p.cat))}</text>
        <text class="monto" x="${p.x}" y="${p.y + 20}">${esc(H.dinero(p.monto, { redondo: true }))}</text>
        <text class="veces" x="${p.x}" y="${p.y + 37}">${H.plural(p.veces, 'vez', 'veces')}</text>
      </g>`).join('')}
    </svg>`;
  };
})(globalThis.H ??= {});
