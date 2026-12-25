/* Análisis: cuentas claras a partir de los movimientos. Funciones puras, sin pantalla.
   Todas reciben el estado "e" y, cuando importa, el día de hoy, para poder probarlas. */
(function (H) {
  'use strict';
  const A = H.analisis = {};
  const suma = (lista, f = (x) => x) => lista.reduce((t, x) => t + f(x), 0);
  const pct = (parte, total) => (total > 0 ? parte / total : 0);
  const pct100 = (x) => `${Math.round(x * 100)}%`;
  A.suma = suma;
  A.pct = pct;

  // ---------- Cuentas ----------
  A.saldo = (e, id) => {
    const c = e.cuentas.find((x) => x.id === id);
    if (!c) return 0;
    let s = H.TIPOS_CUENTA[c.tipo]?.deuda ? -c.inicial : c.inicial; // en crédito, "inicial" es lo que se debía
    for (const m of e.movs) {
      if (m.cuenta === id) s += m.tipo === 'entrada' ? m.monto : -m.monto;
      if (m.tipo === 'traspaso' && m.destino === id) s += m.monto;
    }
    return Math.round(s * 100) / 100;
  };

  A.totales = (e) => {
    const t = { tienes: 0, debes: 0, gastable: 0, guardado: 0, apartado: suma(e.metas, (m) => m.ahorrado) };
    for (const c of e.cuentas) {
      const tipo = H.TIPOS_CUENTA[c.tipo] || {};
      const s = A.saldo(e, c.id);
      if (tipo.deuda) { if (s < 0) t.debes -= s; else t.tienes += s; continue; }
      t.tienes += s;
      if (tipo.gastable) t.gastable += s; else t.guardado += s;
    }
    return t;
  };

  // ---------- Movimientos ----------
  A.delMes = (e, mes, hastaDia = 31) =>
    e.movs.filter((m) => H.mesDe(m.fecha) === mes && H.diaDe(m.fecha) <= hastaDia);

  // Una hormiga es un gasto de categoría hormiga, o un gusto por debajo del tope "chiquito".
  // La persona puede contradecir a la regla en cada movimiento.
  A.esHormiga = (e, m) => {
    if (m.tipo !== 'salida' || m.fijo) return false;
    if (typeof m.hormiga === 'boolean') return m.hormiga;
    const grupo = H.cat(m.cat).grupo;
    return grupo === 'hormiga' || (grupo === 'gusto' && m.monto <= e.perfil.umbral);
  };

  A.resumen = (e, mes, hastaDia = 31) => {
    const r = { entradas: 0, salidas: 0, porCat: {}, hormigas: { total: 0, veces: 0, porCat: {} }, grupos: { necesidad: 0, gusto: 0, hormiga: 0 }, veces: 0 };
    for (const m of A.delMes(e, mes, hastaDia)) {
      if (m.tipo === 'entrada') r.entradas += m.monto;
      if (m.tipo !== 'salida') continue;
      r.salidas += m.monto;
      r.veces++;
      const c = r.porCat[m.cat] ??= { total: 0, grande: 0, veces: 0 };
      c.total += m.monto;
      c.veces++;
      if (A.esHormiga(e, m)) {
        const h = r.hormigas.porCat[m.cat] ??= { monto: 0, veces: 0 };
        h.monto += m.monto;
        h.veces++;
        r.hormigas.total += m.monto;
        r.hormigas.veces++;
        r.grupos.hormiga += m.monto;
      } else {
        c.grande += m.monto;
        const g = H.cat(m.cat).grupo;
        r.grupos[g === 'hormiga' ? 'gusto' : g] += m.monto;
      }
    }
    r.queda = r.entradas - r.salidas;
    return r;
  };

  // Últimos meses, sin contar los anteriores al primer registro.
  A.serie = (e, mes, n = 6) => {
    const serie = Array.from({ length: n }, (_, i) => {
      const m = H.sumaMeses(mes, i - n + 1);
      const r = A.resumen(e, m);
      return { mes: m, entradas: r.entradas, salidas: r.salidas, hormigas: r.hormigas.total };
    });
    const primero = serie.findIndex((s) => s.entradas || s.salidas);
    return serie.slice(primero < 0 ? n - 1 : primero);
  };

  // Promedio de los meses anteriores con registros, cortado al mismo día si el mes va en curso.
  A.habitual = (e, mes, hoy = H.hoy()) => {
    const corte = mes === H.mesDe(hoy) ? H.diaDe(hoy) : 31;
    const cortados = [1, 2, 3].map((n) => H.sumaMeses(mes, -n))
      .filter((m) => A.resumen(e, m).veces >= 5)
      .map((m) => A.resumen(e, m, corte));
    const n = cortados.length;
    const porCat = {};
    for (const r of cortados) for (const [id, c] of Object.entries(r.porCat)) porCat[id] = (porCat[id] || 0) + c.grande / n;
    return { meses: n, porCat, hormigas: n ? suma(cortados, (r) => r.hormigas.total) / n : 0, salidas: n ? suma(cortados, (r) => r.salidas) / n : 0 };
  };

  // ---------- Entradas y pagos fijos ----------
  A.ocurrencias = (f, mes) => {
    if (f.frecuencia === 'quincenal') return [H.enMes(mes, 15), H.enMes(mes, 31)];
    if (f.frecuencia === 'semanal') {
      return Array.from({ length: H.diasDelMes(mes) }, (_, i) => H.enMes(mes, i + 1)).filter((t) => H.diaSemana(t) === f.dia);
    }
    const numero = Number(mes.slice(5, 7));
    if (f.frecuencia === 'bimestral' && (numero - f.ancla) % 2) return [];
    if (f.frecuencia === 'anual' && numero !== f.ancla) return [];
    return [H.enMes(mes, f.dia || 1)];
  };

  // Mes al que corresponde un pago: puede hacerse antes o después de que cambie el mes.
  A.periodo = (m) => m.fijoMes || H.mesDe(m.fecha);

  A.idAuto = (f, fecha) => `auto-${f.id}-${fecha}`;

  A.pendientes = (e, mes) => {
    const lista = [];
    for (const f of e.fijos) {
      const fechas = A.ocurrencias(f, mes).filter((t) => t >= (f.desde || e.perfil.desde || '0000'));
      const pagos = e.movs.filter((m) => m.fijo === f.id && A.periodo(m) === mes);
      // Un cobro automático lleva su fecha en el id; los demás pagos cubren lo más antiguo.
      const solos = new Set(pagos.map((m) => m.id));
      const faltan = fechas.filter((t) => !solos.has(A.idAuto(f, t)));
      const hechos = pagos.length - (fechas.length - faltan.length) + (f.omitidos?.[mes] || 0);
      for (const fecha of faltan.slice(hechos)) lista.push({ fijo: f, fecha });
    }
    return lista.sort((a, b) => a.fecha.localeCompare(b.fecha));
  };

  // Lo que está por confirmarse alrededor de hoy: lo vencido del mes pasado en los
  // últimos 10 días, todo lo de este mes y lo del que sigue.
  A.proximos = (e, hoy = H.hoy()) => {
    const mes = H.mesDe(hoy);
    const vencido = A.pendientes(e, H.sumaMeses(mes, -1)).filter((p) => H.diasEntre(p.fecha, hoy) <= 10);
    return [...vencido, ...A.pendientes(e, mes), ...A.pendientes(e, H.sumaMeses(mes, 1))];
  };

  A.proximaFecha = (e, f, hoy = H.hoy()) => {
    for (let n = 0; n <= 12; n++) {
      const p = A.pendientes({ ...e, fijos: [f] }, H.sumaMeses(H.mesDe(hoy), n))[0];
      if (p) return p.fecha;
    }
    return null;
  };

  // Recibos del mes: cada gasto fijo con su estado. Lo que falta va primero.
  A.recibos = (e, hoy = H.hoy()) => {
    const mes = H.mesDe(hoy);
    const gastos = e.fijos.filter((f) => f.tipo === 'salida');
    const faltan = A.proximos(e, hoy).filter((p) => p.fijo.tipo === 'salida' && (H.mesDe(p.fecha) <= mes || H.diasEntre(hoy, p.fecha) <= 10))
      .map((p) => ({ ...p, monto: p.fijo.monto, estado: p.fecha < hoy ? 'tarde' : 'pendiente' }));
    const pagados = gastos.flatMap((f) => e.movs.filter((m) => m.fijo === f.id && (H.mesDe(m.fecha) === mes || A.periodo(m) === mes))
      .map((m) => ({ fijo: f, fecha: m.fecha, monto: m.monto, estado: 'pagado', mov: m.id })))
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
    return [...faltan, ...pagados];
  };

  // Lo que no se paga cada mes agarra de sorpresa: cuánto apartar para que ya esté listo.
  A.sorpresas = (e, hoy = H.hoy()) => e.fijos.filter((f) => f.tipo === 'salida' && ['bimestral', 'anual'].includes(f.frecuencia)).map((f) => {
    const fecha = A.proximaFecha(e, f, hoy);
    const meta = e.metas.find((m) => m.fijo === f.id) || null;
    const meses = fecha ? Math.max(1, Math.round(H.diasEntre(hoy, fecha) / 30.4)) : 1;
    return { fijo: f, fecha, meta, meses, aparta: Math.ceil(Math.max(0, f.monto - (meta?.ahorrado || 0)) / meses) };
  }).filter((s) => s.fecha).sort((a, b) => a.fecha.localeCompare(b.fecha));

  // Costo mensual de lo fijo: lo anual y lo bimestral se reparte entre sus meses.
  A.fijoAlMes = (e, tipo = 'salida') => suma(e.fijos.filter((f) => f.tipo === tipo), (f) => f.monto * A.vecesAlMes(f));

  // Cobros automáticos que ya tocaban. El id fijo evita anotar dos veces el mismo
  // aunque la app se abra en dos dispositivos.
  A.automaticos = (e, hoy = H.hoy()) => {
    const nuevos = [];
    const existe = new Set(e.movs.map((m) => m.id));
    for (const f of e.fijos) {
      if (!f.auto || !e.cuentas.some((c) => c.id === f.cuenta)) continue;
      const meses = Math.min(12, Math.max(0, Math.round(H.diasEntre(`${H.mesDe(f.auto)}-01`, `${H.mesDe(hoy)}-01`) / 30.4)));
      for (let n = -meses; n <= 0; n++) {
        const mes = H.sumaMeses(H.mesDe(hoy), n);
        for (const { fecha } of A.pendientes({ ...e, fijos: [f] }, mes)) {
          const id = A.idAuto(f, fecha);
          if (fecha >= f.auto && fecha <= hoy && !existe.has(id)) nuevos.push({ id, tipo: f.tipo, monto: f.monto, cat: f.cat, cuenta: f.cuenta, nota: f.nombre, fecha, fijo: f.id, fijoMes: mes });
        }
      }
    }
    return nuevos;
  };

  // Cuánto se puede gastar al día sin quedarse corto antes de la próxima entrada.
  A.alDia = (e, hoy = H.hoy()) => {
    const mes = H.mesDe(hoy);
    const proximos = A.proximos(e, hoy);
    const entrada = proximos.find((p) => p.fijo.tipo === 'entrada' && p.fecha > hoy);
    const finDeMes = H.enMes(H.sumaMeses(mes, 1), 1);
    const hasta = entrada ? entrada.fecha : finDeMes;
    const dias = Math.max(1, H.diasEntre(hoy, hasta));
    // Si ya se apartó para un pago, ese dinero se descuenta como meta y no dos veces.
    const listo = (f) => e.metas.find((m) => m.fijo === f.id)?.ahorrado || 0;
    const porPagar = suma(proximos.filter((p) => p.fijo.tipo === 'salida' && p.fecha < hasta), (p) => Math.max(0, p.fijo.monto - listo(p.fijo)));
    const t = A.totales(e);
    const metas = Math.max(0, t.apartado - t.guardado); // lo apartado que vive en cuentas de diario
    // La tarjeta se descuenta completa si alcanza para liquidarla; si no, se avisa aparte.
    const sinTarjeta = t.gastable - porPagar - metas;
    const tarjeta = t.debes > 0 && t.debes < sinTarjeta ? t.debes : 0;
    const libre = sinTarjeta - tarjeta;
    return {
      monto: Math.max(0, Math.floor(libre / dias)), libre, dias, hasta, entrada: entrada?.fijo.nombre || null,
      porPagar, metas, tarjeta, deudaFuera: t.debes - tarjeta
    };
  };

  // ---------- Hormigas ----------
  // Ritmo mensual: completa el mes en curso con lo habitual (o con el promedio
  // diario que se lleva) para no comparar 10 días contra 30.
  A.ritmo = (e, mes, hoy = H.hoy()) => {
    const total = A.resumen(e, mes).hormigas.total;
    let mensual = total;
    if (mes === H.mesDe(hoy)) {
      const primera = e.movs.reduce((min, m) => (m.fecha < min ? m.fecha : min), hoy);
      const inicio = primera > `${mes}-01` ? primera : `${mes}-01`;
      const dias = Math.max(7, H.diasEntre(inicio, hoy) + 1);
      const previos = [1, 2, 3].map((n) => A.resumen(e, H.sumaMeses(mes, -n))).filter((r) => r.veces >= 5);
      const diario = previos.length ? suma(previos, (r) => r.hormigas.total) / previos.length / 30.4 : total / dias;
      const faltan = H.diasDelMes(mes) - (previos.length ? H.diaDe(hoy) : dias);
      mensual = total + diario * Math.max(0, faltan);
    }
    return { mensual, anual: mensual * 12, factor: total ? mensual / total : 1 };
  };

  A.porDia = (e, mes) => {
    const dias = Array.from({ length: H.diasDelMes(mes) }, (_, i) => ({ fecha: H.enMes(mes, i + 1), monto: 0, veces: 0 }));
    for (const m of A.delMes(e, mes)) if (A.esHormiga(e, m)) { const d = dias[H.diaDe(m.fecha) - 1]; d.monto += m.monto; d.veces++; }
    return dias;
  };

  A.diaMasHormiga = (e, mes) => {
    const t = Array(7).fill(0);
    for (const d of A.porDia(e, mes)) t[H.diaSemana(d.fecha)] += d.monto;
    const max = Math.max(...t);
    return max > 0 ? { dia: H.DIAS[t.indexOf(max)], monto: max } : null;
  };

  // ---------- Panorama: a dónde va cada peso que entra ----------
  // Si aún hay pocos registros usa lo que la persona contó al empezar.
  A.panorama = (e, mes, hoy = H.hoy()) => {
    const r = A.resumen(e, mes);
    const est = e.perfil.estimado;
    const p = { fuente: 'real', entradas: 0, porVenir: 0, fugas: [], necesario: [], grupos: {} };
    const grande = {};
    let hormigas;

    if (r.veces < 4 && est && mes === H.mesDe(hoy) && (est.entradas || Object.keys(est.porCat).length)) {
      p.fuente = 'estimado';
      p.entradas = est.entradas;
      Object.assign(grande, est.porCat);
      hormigas = suma(Object.values(est.hormigas), (h) => h.monto);
    } else {
      p.entradas = r.entradas;
      for (const [id, c] of Object.entries(r.porCat)) if (c.grande) grande[id] = c.grande;
      hormigas = r.hormigas.total;
      if (mes === H.mesDe(hoy)) {
        for (const { fijo } of A.pendientes(e, mes)) {
          p.porVenir += fijo.monto;
          if (fijo.tipo === 'entrada') p.entradas += fijo.monto;
          else grande[fijo.cat] = (grande[fijo.cat] || 0) + fijo.monto;
        }
      }
    }

    const gustos = [];
    for (const [id, monto] of Object.entries(grande)) {
      const c = H.cat(id);
      (c.grupo === 'necesidad' ? p.necesario : gustos).push({ clave: id, nombre: c.nombre, icono: c.icono, monto });
    }
    const mayor = (a, b) => b.monto - a.monto;
    p.necesario.sort(mayor);
    p.grupos = { necesidad: suma(p.necesario, (x) => x.monto), gusto: suma(gustos, (x) => x.monto), hormiga: hormigas };
    p.fugas = gustos;
    if (hormigas > 0) p.fugas.push({ clave: 'hormigas', nombre: 'Gastos hormiga', icono: 'hormiga', monto: hormigas });
    p.fugas.sort(mayor);
    if (p.fugas.length > 7) {
      const resto = p.fugas.splice(6);
      p.fugas.push({ clave: 'resto', nombre: `${resto.length} gustos más`, icono: 'ellipsis', monto: suma(resto, (x) => x.monto) });
    }
    p.salidas = p.grupos.necesidad + p.grupos.gusto + p.grupos.hormiga;
    p.queda = p.entradas - p.salidas;
    return p;
  };

  // ---------- Límites ----------
  A.limites = (e, mes, hoy = H.hoy()) => {
    const r = A.resumen(e, mes);
    return Object.entries(e.limites).map(([clave, limite]) => {
      const gastado = clave === 'hormigas' ? r.hormigas.total : r.porCat[clave]?.total || 0;
      const uso = pct(gastado, limite);
      return {
        clave, limite, gastado, uso,
        nombre: clave === 'hormigas' ? 'Gastos hormiga' : H.cat(clave).nombre,
        icono: clave === 'hormigas' ? 'hormiga' : H.cat(clave).icono,
        estado: uso > 1 ? 'pasado' : uso >= 0.8 ? 'cerca' : 'bien'
      };
    }).sort((a, b) => b.uso - a.uso);
  };

  // ---------- Diagnóstico: qué está pasando, del problema más serio al más leve ----------
  const ORDEN = { critica: 0, alerta: 1, aviso: 2, bien: 3 };

  A.diagnostico = (e, mes, hoy = H.hoy()) => {
    const D = [];
    const p = A.panorama(e, mes, hoy);
    if (p.fuente === 'real' && !p.salidas) return D;
    const $ = (n) => H.dinero(n, { redondo: true });
    const base = p.entradas || p.salidas;
    const agrega = (id, nivel, titulo, detalle, monto, accion) => D.push({ id, nivel, titulo, detalle, monto, accion });
    const r = A.resumen(e, mes);
    const real = p.fuente === 'real';

    if (p.entradas > 0 && p.queda < 0) {
      agrega('deficit', 'critica', 'Sale más de lo que entra',
        `Entran ${$(p.entradas)} y salen ${$(p.salidas)}. Los ${$(-p.queda)} de diferencia salen de tus ahorros o de tu tarjeta.`, -p.queda);
    }

    const h = p.grupos.hormiga;
    if (h > 0) {
      const parte = pct(h, base);
      const ritmo = real ? A.ritmo(e, mes, hoy) : { anual: h * 12 };
      const porCat = real ? r.hormigas.porCat : e.perfil.estimado.hormigas;
      const [glotona, dato] = Object.entries(porCat).sort((a, b) => b[1].monto - a[1].monto)[0];
      const conteo = real ? `Fueron ${H.plural(r.hormigas.veces, 'compra', 'compras')} de ${$(h / r.hormigas.veces)} en promedio. ` : '';
      agrega('hormigas', parte >= 0.12 ? 'critica' : parte >= 0.05 ? 'alerta' : 'aviso',
        real ? `Las hormigas se llevaron ${$(h)} este mes` : `Las hormigas se llevan ${$(h)} al mes`,
        `${conteo}A este ritmo son ${$(ritmo.anual)} al año. La más glotona: ${H.corto(glotona).toLowerCase()}, con ${$(dato.monto)}.`,
        h, { texto: 'Ver el hormiguero', ir: 'hormigas' });
    }

    if (real) {
      const antes = A.habitual(e, mes, hoy);
      if (antes.meses) {
        for (const [id, c] of Object.entries(r.porCat)) {
          const usual = antes.porCat[id] || 0;
          const dif = c.grande - usual;
          if (H.cat(id).fijo || !usual || dif < usual * 0.25 || dif < base * 0.02) continue;
          const fuerte = dif > usual * 0.5 && dif >= base * 0.05;
          agrega(`sube-${id}`, fuerte ? 'critica' : 'alerta', `${H.cat(id).nombre}: se disparó ${pct100(dif / usual)}`,
            `Llevas ${$(c.grande)}. Lo normal para ti a estas alturas del mes son ${$(usual)}.`, dif, { texto: 'Ponerle un límite', limite: id });
        }
      }

      for (const l of A.limites(e, mes, hoy)) {
        if (l.estado === 'pasado') agrega(`limite-${l.clave}`, 'alerta', `Te pasaste del límite en ${l.nombre.toLowerCase()}`, `Tu límite es ${$(l.limite)} y vas en ${$(l.gastado)}.`, l.gastado - l.limite);
        else if (l.estado === 'cerca') agrega(`limite-${l.clave}`, 'aviso', `Casi llegas al límite en ${l.nombre.toLowerCase()}`, `Te quedan ${$(l.limite - l.gastado)} de ${$(l.limite)}.`, 0);
      }

      // Patrones de los últimos dos meses: fines de semana y días de pago.
      const recientes = [...A.delMes(e, mes), ...A.delMes(e, H.sumaMeses(mes, -1))];
      const gustos = recientes.filter((m) => m.tipo === 'salida' && !m.fijo && H.cat(m.cat).grupo !== 'necesidad');
      const totalGustos = suma(gustos, (m) => m.monto);
      if (gustos.length >= 10) {
        const finde = suma(gustos.filter((m) => [0, 6].includes(H.diaSemana(m.fecha))), (m) => m.monto);
        if (pct(finde, totalGustos) >= 0.42) {
          agrega('finde', 'aviso', 'Los fines de semana se abre la llave', `${pct100(pct(finde, totalGustos))} de tus gustos y hormigas cae en sábado o domingo. Llevar una cantidad fija en efectivo ayuda a ponerle tope.`, finde);
        }
        const entradas = recientes.filter((m) => m.tipo === 'entrada');
        const grandes = [...new Set(entradas.filter((m) => m.monto >= suma(entradas, (x) => x.monto) * 0.1).map((m) => m.fecha))];
        const ventana = new Set(grandes.flatMap((f) => [0, 1, 2, 3].map((n) => H.sumaDias(f, n))).filter((f) => f <= hoy));
        const recien = suma(gustos.filter((m) => ventana.has(m.fecha)), (m) => m.monto);
        const diasTotales = H.diasDelMes(H.sumaMeses(mes, -1)) + (mes === H.mesDe(hoy) ? H.diaDe(hoy) : H.diasDelMes(mes));
        const parte = pct(recien, totalGustos);
        if (ventana.size && parte >= 0.4 && parte >= 1.4 * (ventana.size / diasTotales)) {
          agrega('quincena', 'aviso', 'Se te va recién cobrado', `${pct100(parte)} de tus gustos sale en los 4 días después de que te pagan. Aparta lo de tus pagos y metas ese mismo día.`, recien);
        }
      }
    }

    const suscripciones = e.fijos.filter((f) => f.tipo === 'salida' && f.cat === 'suscripciones');
    if (suscripciones.length >= 3) {
      const total = suma(suscripciones, (f) => f.monto * A.vecesAlMes(f));
      agrega('suscripciones', 'aviso', `Pagas ${suscripciones.length} suscripciones`,
        `${H.enLista(suscripciones.map((f) => f.nombre))}: ${$(total)} al mes, ${$(total * 12)} al año. ¿Las usas todas?`, total, { texto: 'Revisarlas', ir: 'fijos' });
    }

    const fijo = A.fijoAlMes(e);
    if (p.entradas && fijo > p.entradas * 0.5) {
      agrega('fijos', 'aviso', `Tus gastos fijos ocupan ${pct100(fijo / p.entradas)} de lo que entra`,
        `Son ${$(fijo)} al mes que ya están comprometidos. Bajar uno solo, como el internet o un seguro, te ayuda todos los meses.`, fijo - p.entradas * 0.5, { texto: 'Ver gastos fijos', ir: 'fijos' });
    }

    for (const c of e.cuentas) {
      const debe = -A.saldo(e, c.id);
      if (c.tipo !== 'credito' || !c.limite || debe <= c.limite * 0.3) continue;
      const uso = debe / c.limite;
      agrega(`credito-${c.id}`, uso > 0.7 ? 'critica' : 'alerta', `${c.nombre} va al ${pct100(uso)} de su límite`,
        `Debes ${$(debe)} de ${$(c.limite)}. Lo que se recomienda es no pasar del 30%, y pagar el total cada mes para no generar intereses.`, debe - c.limite * 0.3, { texto: 'Ver cuentas', ir: 'cuentas' });
    }

    const casa = p.necesario.find((x) => x.clave === 'vivienda')?.monto || 0;
    if (p.entradas && casa > p.entradas * 0.35) {
      agrega('casa', 'aviso', `Tu casa se lleva ${pct100(casa / p.entradas)} de lo que entra`, 'La referencia común es no pasar de 30 a 35%. No se arregla en un día, pero explica por qué lo demás queda apretado.', casa - p.entradas * 0.35);
    }

    if (p.entradas > 0 && p.queda >= 0) {
      const parte = p.queda / p.entradas;
      if (parte >= 0.2) agrega('ahorro', 'bien', `Te queda ${pct100(parte)} de lo que entra`, `Son ${$(p.queda)}. Apártalos en una meta antes de que se vayan solos.`, p.queda, { texto: 'Ver metas', ir: 'cuentas' });
      else if (parte < 0.1) agrega('margen', 'aviso', `Solo te queda ${pct100(parte)} de lo que entra`, `Son ${$(p.queda)}. Cualquier imprevisto te dejaría en números rojos.`, p.entradas * 0.1 - p.queda);
    }

    return D.sort((a, b) => ORDEN[a.nivel] - ORDEN[b.nivel] || b.monto - a.monto);
  };

  A.vecesAlMes = (f) => ({ quincenal: 2, semanal: 52 / 12, bimestral: 1 / 2, anual: 1 / 12 })[f.frecuencia] || 1;
})(globalThis.H ??= {});
