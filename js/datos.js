/* Estado de la aplicación: cargar, guardar, cambiar y deshacer. */
(function (H) {
  'use strict';
  const CLAVE = 'hormiguita:v1';

  H.estadoVacio = () => ({
    version: 1,
    demo: false,
    perfil: { nombre: '', moneda: 'MXN', umbral: 150, desde: H.hoy(), listo: false, favoritas: [], estimado: null },
    cuentas: [], movs: [], fijos: [], metas: [], limites: {}
  });

  // Acepta datos guardados o un respaldo ajeno: se queda solo con lo que tiene forma correcta.
  H.sanea = (crudo) => {
    const base = H.estadoVacio();
    if (!crudo || typeof crudo !== 'object') return base;
    const texto = (t, max = 80) => String(t ?? '').slice(0, max);
    const num = (n) => (Number.isFinite(Number(n)) ? Number(n) : 0);
    const lista = (l) => (Array.isArray(l) ? l.filter((x) => x && typeof x === 'object') : []);
    const mapa = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o) : []);
    const p = crudo.perfil || {};
    const est = p.estimado;

    base.demo = crudo.demo === true;
    base.perfil = {
      nombre: texto(p.nombre, 40),
      moneda: H.MONEDAS[p.moneda] ? p.moneda : 'MXN',
      umbral: Math.max(0, num(p.umbral ?? 150)),
      desde: H.esFechaValida(p.desde) ? p.desde : H.hoy(),
      listo: p.listo === true,
      favoritas: lista(p.favoritas).map((f) => ({ cat: H.cat(f.cat).id, precio: num(f.precio) })).filter((f) => f.precio > 0),
      estimado: est && typeof est === 'object' ? {
        entradas: num(est.entradas),
        porCat: Object.fromEntries(mapa(est.porCat).map(([k, v]) => [H.cat(k).id, num(v)])),
        hormigas: Object.fromEntries(mapa(est.hormigas).map(([k, v]) => [H.cat(k).id, { monto: num(v?.monto), veces: num(v?.veces) }]))
      } : null
    };
    base.cuentas = lista(crudo.cuentas).map((c) => ({
      id: texto(c.id), nombre: texto(c.nombre, 40) || 'Cuenta', tipo: H.TIPOS_CUENTA[c.tipo] ? c.tipo : 'efectivo',
      inicial: num(c.inicial), limite: num(c.limite)
    }));
    base.movs = lista(crudo.movs).filter((m) => ['entrada', 'salida', 'traspaso'].includes(m.tipo) && num(m.monto) > 0 && H.esFechaValida(m.fecha)).map((m) => ({
      id: texto(m.id) || H.id(), tipo: m.tipo, monto: num(m.monto), cat: m.tipo === 'traspaso' ? null : H.cat(m.cat).id,
      cuenta: texto(m.cuenta), destino: m.destino ? texto(m.destino) : null, nota: texto(m.nota, 120), fecha: m.fecha,
      hormiga: typeof m.hormiga === 'boolean' ? m.hormiga : null, fijo: m.fijo ? texto(m.fijo) : null, creado: num(m.creado)
    }));
    base.fijos = lista(crudo.fijos).filter((f) => num(f.monto) > 0).map((f) => ({
      id: texto(f.id) || H.id(), tipo: f.tipo === 'entrada' ? 'entrada' : 'salida', nombre: texto(f.nombre, 60) || 'Pago fijo',
      cat: H.cat(f.cat).id, monto: num(f.monto), frecuencia: H.FRECUENCIAS[f.frecuencia] ? f.frecuencia : 'mensual',
      dia: Math.min(31, Math.max(0, num(f.dia))), cuenta: texto(f.cuenta), desde: H.esFechaValida(f.desde) ? f.desde : null,
      omitidos: Object.fromEntries(mapa(f.omitidos).map(([k, v]) => [texto(k, 7), num(v)]))
    }));
    base.metas = lista(crudo.metas).filter((m) => num(m.objetivo) > 0).map((m) => ({
      id: texto(m.id) || H.id(), nombre: texto(m.nombre, 60) || 'Meta', objetivo: num(m.objetivo), ahorrado: Math.max(0, num(m.ahorrado))
    }));
    base.limites = Object.fromEntries(mapa(crudo.limites).filter(([k, v]) => num(v) > 0 && (k === 'hormigas' || H.cat(k).id === k)).map(([k, v]) => [k, num(v)]));
    return base;
  };

  // ---------- Guardar en este dispositivo ----------
  H.almacenRoto = false;
  H.carga = () => {
    try {
      const t = localStorage.getItem(CLAVE);
      H.estado = H.sanea(t ? JSON.parse(t) : null);
    } catch {
      H.almacenRoto = true;
      H.estado = H.estadoVacio();
    }
    H.usaMoneda(H.estado.perfil.moneda);
  };
  H.guardaAqui = () => {
    try { localStorage.setItem(CLAVE, JSON.stringify(H.estado)); H.almacenRoto = false; } catch { H.almacenRoto = true; }
  };
  H.guarda = () => { H.guardaAqui(); H.nube?.avisa(); };
  H.reemplaza = (nuevo) => {
    H.estado = H.sanea(nuevo);
    H.usaMoneda(H.estado.perfil.moneda);
    H.guarda();
  };

  // Un solo punto para modificar datos: guarda, repinta y ofrece deshacer.
  let anterior = null;
  H.cambia = (fn, aviso) => {
    anterior = JSON.stringify(H.estado);
    fn(H.estado);
    H.guarda();
    H.pinta?.();
    if (aviso) H.avisa?.(aviso, { deshacer: true });
  };
  H.deshaz = () => {
    if (!anterior) return;
    H.reemplaza(JSON.parse(anterior));
    anterior = null;
    H.pinta?.();
    H.avisa?.('Listo, quedó como estaba');
  };

  // ---------- Consultas de uso común ----------
  H.cuentaPrincipal = () => {
    const uso = {};
    for (const m of H.estado.movs.slice(-40)) uso[m.cuenta] = (uso[m.cuenta] || 0) + 1;
    const gastables = H.estado.cuentas.filter((c) => H.TIPOS_CUENTA[c.tipo].gastable);
    const lista = gastables.length ? gastables : H.estado.cuentas;
    return [...lista].sort((a, b) => (uso[b.id] || 0) - (uso[a.id] || 0))[0]?.id || '';
  };
  H.nombreCuenta = (id) => H.estado.cuentas.find((c) => c.id === id)?.nombre || 'Cuenta borrada';

  H.nuevoMov = (datos) => ({
    id: H.id(), tipo: 'salida', monto: 0, cat: 'otros', cuenta: datos.cuenta ?? H.cuentaPrincipal(), destino: null,
    nota: '', fecha: H.hoy(), hormiga: null, fijo: null, creado: Date.now(), ...datos
  });

  // ---------- Exportar ----------
  H.aCSV = (e) => {
    // El apóstrofo evita que una hoja de cálculo ejecute una nota que empiece con "=".
    const celda = (t) => { let s = String(t ?? ''); if (/^[=+\-@\t]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const nombre = (id) => e.cuentas.find((c) => c.id === id)?.nombre || '';
    const filas = [...e.movs].sort((a, b) => a.fecha.localeCompare(b.fecha)).map((m) => [
      m.fecha, m.tipo, m.monto.toFixed(2), m.cat ? H.cat(m.cat).nombre : '', nombre(m.cuenta), m.destino ? nombre(m.destino) : '',
      H.analisis.esHormiga(e, m) ? 'sí' : 'no', m.nota
    ]);
    return '\ufeff' + [['Fecha', 'Tipo', 'Monto', 'Categoría', 'Cuenta', 'Cuenta destino', 'Hormiga', 'Nota'], ...filas].map((f) => f.map(celda).join(',')).join('\r\n');
  };
})(globalThis.H ??= {});
