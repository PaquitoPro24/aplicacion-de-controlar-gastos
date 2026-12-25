/* Utilidades: fechas, dinero, texto e iconos. No toca la pantalla. */
(function (H) {
  'use strict';

  // ---------- Texto ----------
  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  H.esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);
  H.plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  H.sinAcentos = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  H.enLista = (textos) => textos.length < 2 ? (textos[0] || '')
    : `${textos.slice(0, -1).join(', ')} y ${textos[textos.length - 1]}`;
  H.id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  H.icono = (nombre, tam = 20) =>
    `<svg class="ico" width="${tam}" height="${tam}" viewBox="0 0 24 24" aria-hidden="true">${H.trazos[nombre] || H.trazos.ellipsis}</svg>`;

  // ---------- Fechas: siempre 'AAAA-MM-DD' en hora local ----------
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  H.DIAS = DIAS;
  const dos = (n) => String(n).padStart(2, '0');

  H.aTexto = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  H.aFecha = (t) => { const [a, m, d] = t.split('-').map(Number); return new Date(a, m - 1, d || 1); };
  H.hoy = () => H.aTexto(new Date());
  H.sumaDias = (t, n) => { const d = H.aFecha(t); d.setDate(d.getDate() + n); return H.aTexto(d); };
  H.diasEntre = (a, b) => Math.round((H.aFecha(b) - H.aFecha(a)) / 864e5);
  H.mesDe = (t) => t.slice(0, 7);
  H.diaDe = (t) => Number(t.slice(8, 10));
  H.sumaMeses = (mes, n) => { const [a, m] = mes.split('-').map(Number); return H.mesDe(H.aTexto(new Date(a, m - 1 + n, 1))); };
  H.diasDelMes = (mes) => { const [a, m] = mes.split('-').map(Number); return new Date(a, m, 0).getDate(); };
  H.enMes = (mes, dia) => `${mes}-${dos(Math.min(dia, H.diasDelMes(mes)))}`;
  H.diaSemana = (t) => H.aFecha(t).getDay();
  H.esFechaValida = (t) => /^\d{4}-\d{2}-\d{2}$/.test(t || '') && H.aTexto(H.aFecha(t)) === t;

  H.nombreMes = (mes, conAnio = true) => {
    const [a, m] = mes.split('-').map(Number);
    return conAnio ? `${MESES[m - 1]} de ${a}` : MESES[m - 1];
  };
  H.mesCorto = (mes) => MESES[Number(mes.slice(5, 7)) - 1].slice(0, 3);
  H.fechaCorta = (t) => `${H.diaDe(t)} de ${MESES[Number(t.slice(5, 7)) - 1].slice(0, 3)}`;
  H.fechaAmable = (t, hoy = H.hoy()) => {
    const dif = H.diasEntre(t, hoy);
    if (dif === 0) return 'Hoy';
    if (dif === 1) return 'Ayer';
    if (dif === -1) return 'Mañana';
    const anio = t.slice(0, 4) === hoy.slice(0, 4) ? '' : ` de ${t.slice(0, 4)}`;
    return `${DIAS[H.diaSemana(t)]} ${H.fechaCorta(t)}${anio}`;
  };

  // ---------- Dinero ----------
  // "escala" adapta los precios sugeridos (pensados en pesos mexicanos) a cada moneda.
  H.MONEDAS = {
    MXN: { nombre: 'Peso mexicano', region: 'es-MX', escala: 1 },
    USD: { nombre: 'Dólar', region: 'es-US', escala: 0.06 },
    EUR: { nombre: 'Euro', region: 'es-ES', escala: 0.05 },
    COP: { nombre: 'Peso colombiano', region: 'es-CO', escala: 220 },
    ARS: { nombre: 'Peso argentino', region: 'es-AR', escala: 70 },
    CLP: { nombre: 'Peso chileno', region: 'es-CL', escala: 50 },
    PEN: { nombre: 'Sol peruano', region: 'es-PE', escala: 0.2 },
    GTQ: { nombre: 'Quetzal', region: 'es-GT', escala: 0.4 },
    DOP: { nombre: 'Peso dominicano', region: 'es-DO', escala: 3.3 },
    CRC: { nombre: 'Colón', region: 'es-CR', escala: 28 },
    BOB: { nombre: 'Boliviano', region: 'es-BO', escala: 0.4 },
    UYU: { nombre: 'Peso uruguayo', region: 'es-UY', escala: 2.2 }
  };
  let moneda = 'MXN';
  let formatos = {};
  H.usaMoneda = (codigo) => { moneda = H.MONEDAS[codigo] ? codigo : 'MXN'; formatos = {}; };
  H.moneda = () => moneda;

  const formato = (decimales, compacto) => {
    const clave = `${decimales}${compacto}`;
    return formatos[clave] ??= new Intl.NumberFormat(H.MONEDAS[moneda].region, {
      style: 'currency', currency: moneda, currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: decimales, maximumFractionDigits: compacto ? 1 : decimales,
      ...(compacto ? { notation: 'compact' } : {})
    });
  };
  H.dinero = (n, { redondo = false, compacto = false } = {}) => {
    let v = Number(n) || 0;
    if (redondo || compacto) v = Math.round(v);
    v = Math.round(v * 100) / 100 || 0; // evita "-0"
    if (compacto && Math.abs(v) >= 10000) return formato(0, true).format(v);
    return formato(Number.isInteger(v) ? 0 : 2, false).format(v);
  };
  H.simbolo = () => formato(0, false).formatToParts(0).find((p) => p.type === 'currency')?.value || '$';

  // Redondea un precio sugerido a una cifra "de tienda" en la moneda elegida.
  H.sugerido = (enPesos) => {
    const v = enPesos * H.MONEDAS[moneda].escala;
    if (v < 1) return Math.round(v * 10) / 10 || 0.5;
    if (v < 20) return Math.round(v * 2) / 2;
    const paso = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1) * (v < 100 ? 5 : 1);
    return Math.round(v / paso) * paso;
  };

  // Entiende "1,234.50", "1.234,50", "$ 80" y "80,5".
  H.leeMonto = (texto) => {
    let t = String(texto ?? '').replace(/[^\d.,]/g, '');
    if (!t) return 0;
    const coma = t.lastIndexOf(','), punto = t.lastIndexOf('.');
    if (coma >= 0 && punto >= 0) {
      const decimal = coma > punto ? ',' : '.';
      t = t.split(decimal === ',' ? '.' : ',').join('').replace(decimal, '.');
    } else if (coma >= 0 || punto >= 0) {
      const sep = coma >= 0 ? ',' : '.';
      const partes = t.split(sep);
      const ultimo = partes[partes.length - 1];
      t = partes.length === 2 && ultimo.length !== 3 ? partes.join('.') : partes.join('');
    }
    const n = Number(t);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
  };
})(globalThis.H ??= {});
