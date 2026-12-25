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
      hormiga: typeof m.hormiga === 'boolean' ? m.hormiga : null, fijo: m.fijo ? texto(m.fijo) : null, fijoMes: /^\d{4}-\d{2}$/.test(m.fijoMes || '') ? m.fijoMes : null, creado: num(m.creado)
    }));
    base.fijos = lista(crudo.fijos).filter((f) => num(f.monto) > 0).map((f) => ({
      id: texto(f.id) || H.id(), tipo: f.tipo === 'entrada' ? 'entrada' : 'salida', nombre: texto(f.nombre, 60) || 'Pago fijo',
      cat: H.cat(f.cat).id, monto: num(f.monto), frecuencia: H.FRECUENCIAS[f.frecuencia] ? f.frecuencia : 'mensual',
      dia: Math.min(31, Math.max(0, num(f.dia))), cuenta: texto(f.cuenta), desde: H.esFechaValida(f.desde) ? f.desde : null,
      ancla: num(f.ancla) >= 1 && num(f.ancla) <= 12 ? Math.round(num(f.ancla)) : Number((H.esFechaValida(f.desde) ? f.desde : base.perfil.desde).slice(5, 7)),
      auto: H.esFechaValida(f.auto) ? f.auto : null, varia: f.varia === true, icono: H.trazos[f.icono] ? f.icono : null,
      omitidos: Object.fromEntries(mapa(f.omitidos).map(([k, v]) => [texto(k, 7), num(v)]))
    }));
    base.metas = lista(crudo.metas).filter((m) => num(m.objetivo) > 0).map((m) => ({
      id: texto(m.id) || H.id(), nombre: texto(m.nombre, 60) || 'Meta', objetivo: num(m.objetivo), ahorrado: Math.max(0, num(m.ahorrado)), fijo: m.fijo ? texto(m.fijo) : null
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
    nota: '', fecha: H.hoy(), hormiga: null, fijo: null, fijoMes: null, creado: Date.now(), ...datos
  });

  H.nuevoFijo = (datos) => ({
    id: H.id(), tipo: 'salida', nombre: '', cat: 'otros', monto: 0, frecuencia: 'mensual', dia: 1, cuenta: datos.cuenta ?? H.cuentaPrincipal(),
    desde: H.hoy(), ancla: Number(H.hoy().slice(5, 7)), auto: null, varia: false, icono: null, omitidos: {}, ...datos
  });
  // La fecha del próximo pago define el día, el mes de arranque y desde cuándo se pide.
  H.ponFecha = (f, fecha) => Object.assign(f, { dia: f.frecuencia === 'semanal' ? H.diaSemana(fecha) : H.diaDe(fecha), ancla: Number(fecha.slice(5, 7)), desde: fecha });
  H.siguienteDia = (dia, hoy = H.hoy()) => { const t = H.enMes(H.mesDe(hoy), dia || 1); return t >= hoy ? t : H.enMes(H.sumaMeses(H.mesDe(hoy), 1), dia || 1); };

  // Pagar (o cobrar) algo fijo: lo anota, recuerda el monto nuevo y usa lo apartado para eso.
  H.pagaFijo = (fijo, fecha, datos = {}, antes = () => {}) => {
    const cuenta = H.estado.cuentas.some((c) => c.id === fijo.cuenta) ? fijo.cuenta : H.cuentaPrincipal();
    const m = H.nuevoMov({ tipo: fijo.tipo, monto: fijo.monto, cat: fijo.cat, cuenta, nota: fijo.nombre, fijo: fijo.id, fijoMes: H.mesDe(fecha), ...datos });
    antes(m.id);
    H.cambia((e) => {
      e.movs.push(m);
      const f = e.fijos.find((x) => x.id === fijo.id);
      if (f?.varia) f.monto = m.monto;
      const meta = e.metas.find((x) => x.fijo === fijo.id);
      if (meta) { meta.ahorrado = Math.max(0, meta.ahorrado - m.monto); meta.objetivo = f?.monto || meta.objetivo; }
    }, fijo.tipo === 'entrada' ? `Entraron ${H.dinero(m.monto)} de ${fijo.nombre}` : `${fijo.nombre}: ${H.dinero(m.monto)}, pagado`);
    return m;
  };
  H.iconoFijo = (f) => f.icono || H.cat(f.cat).icono;

  // Anota los cobros automáticos que ya tocaban desde la última visita.
  H.cobraAutomaticos = () => {
    if (!H.estado.perfil.listo) return;
    const nuevos = H.analisis.automaticos(H.estado).map(H.nuevoMov);
    if (!nuevos.length) return;
    H.cambia((e) => e.movs.push(...nuevos));
    const nombres = [...new Set(nuevos.map((m) => m.nota))];
    H.avisa?.(nombres.length > 3 ? `Anotamos ${nuevos.length} cobros automáticos` : `Anotamos lo que se cobra solo: ${H.enLista(nombres)}`);
  };

  // ---------- Exportar ----------
  H.aCSV = (e) => {
    // El apóstrofo evita que una hoja de cálculo ejecute una nota que empiece con "=".
    const celda = (t) => { let s = String(t ?? ''); if (/^[=+\-@\t]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const nombre = (id) => e.cuentas.find((c) => c.id === id)?.nombre || '';
    const filas = [...e.movs].sort((a, b) => a.fecha.localeCompare(b.fecha)).map((m) => [
      m.fecha, m.tipo, m.monto.toFixed(2), m.cat ? H.cat(m.cat).nombre : '', nombre(m.cuenta), m.destino ? nombre(m.destino) : '',
      H.analisis.esHormiga(e, m) ? 'sí' : 'no', m.fijo ? 'sí' : 'no', m.nota
    ]);
    return '\ufeff' + [['Fecha', 'Tipo', 'Monto', 'Categoría', 'Cuenta', 'Cuenta destino', 'Hormiga', 'Fijo', 'Nota'], ...filas].map((f) => f.map(celda).join(',')).join('\r\n');
  };
})(globalThis.H ??= {});
