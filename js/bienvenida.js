/* Primera vez: la persona elige sus entradas, salidas, hormigas y cuentas. */
(function (H) {
  'use strict';
  const { esc, icono, dinero } = H;
  const B = H.bienvenida = {};
  const CLAVE = 'hormiguita:inicio';
  const nuevo = () => ({ paso: 0, nombre: '', moneda: 'MXN', entradas: {}, salidas: {}, hormigas: {}, cuentas: { efectivo: { saldo: '' }, debito: { saldo: '' } } });
  let b = null;

  const recuerda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(b)); } catch { /* sin almacenamiento: sigue en memoria */ } };
  const lee = () => {
    if (b) return;
    b = nuevo();
    try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g && typeof g === 'object' && g.paso >= 0 && g.paso <= 4 && H.MONEDAS[g.moneda]) b = { ...b, ...g }; } catch { /* empieza en blanco */ }
    H.usaMoneda(b.moneda);
  };
  B.reinicia = () => { b = nuevo(); try { localStorage.removeItem(CLAVE); } catch { /* nada que borrar */ } };

  const VECES = { mensual: 1, quincenal: 2, semanal: 52 / 12, varia: 1 };
  const $ = (n) => dinero(n, { redondo: true });
  const suma = (o, f) => Object.entries(o).reduce((t, [k, v]) => t + f(v, k), 0);
  const entraAlMes = () => suma(b.entradas, (v) => H.leeMonto(v.monto) * VECES[v.frecuencia]);
  const saleAlMes = () => suma(b.salidas, (v) => H.leeMonto(v.monto));
  const hormigasAlMes = () => suma(b.hormigas, (v) => H.leeMonto(v.precio) * v.veces * 52 / 12);

  const campoMonto = (grupo, id, clave, valor, etiqueta) => `<label class="mini"><span>${etiqueta}</span><span class="con-signo"><i>${esc(H.simbolo())}</i><input id="i-${grupo}-${id}" inputmode="decimal" autocomplete="off" placeholder="0" data-i="inicio" data-grupo="${grupo}" data-id="${id}" data-k="${clave}" value="${esc(valor)}"></span></label>`;

  const opcion = (grupo, c, detalle) => {
    const si = Boolean(b[grupo][c.id]);
    return `<div class="opcion${si ? ' si' : ''}"><button type="button" id="o-${grupo}-${c.id}" data-a="opcion" data-grupo="${grupo}" data-id="${c.id}" aria-pressed="${si}">${icono(c.icono, 24)}<span>${esc(c.nombre)}</span>${icono('check', 18)}</button>${si ? `<div class="detalle">${detalle(b[grupo][c.id])}</div>` : ''}</div>`;
  };

  const PASOS = [
    null,
    {
      campo: 'agua-c', titulo: '¿De dónde te entra dinero?', texto: 'Elige todas las que apliquen y pon cuánto recibes cada vez. Un aproximado está bien.',
      cuerpo: () => `<div class="opciones">${H.ENTRADAS.map((c) => opcion('entradas', c, (v) => `${campoMonto('entradas', c.id, 'monto', v.monto, 'Recibo')}
        <label class="mini"><span>¿Cada cuánto?</span><select data-c="inicio" data-grupo="entradas" data-id="${c.id}" data-k="frecuencia" id="s-${c.id}">${[...Object.entries(H.FRECUENCIAS), ['varia', 'Varía, al mes']].map(([k, t]) => `<option value="${k}" ${v.frecuencia === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`)).join('')}</div>`,
      pie: () => (entraAlMes() ? `Te entran unos <b>${$(entraAlMes())}</b> al mes` : 'Elige al menos una para seguir, o sáltate este paso')
    },
    {
      campo: 'rosa-c', titulo: '¿En qué se te va?', texto: 'Marca tus gastos de siempre y cuánto pagas al mes. Lo chiquito viene en el siguiente paso.',
      cuerpo: () => ['necesidad', 'gusto'].map((g) => `<h2>${g === 'necesidad' ? 'Lo necesario' : 'Tus gustos'}</h2><div class="opciones">${H.SALIDAS.filter((c) => c.grupo === g && c.id !== 'otros').map((c) => opcion('salidas', c, (v) => campoMonto('salidas', c.id, 'monto', v.monto, 'Al mes'))).join('')}</div>`).join(''),
      pie: () => {
        const sale = saleAlMes(), entra = entraAlMes();
        if (!sale) return 'Marca lo que pagas cada mes';
        return entra ? `Salen <b>${$(sale)}</b> al mes. ${entra >= sale ? `Hasta aquí te quedarían ${$(entra - sale)}` : `Ya son ${$(sale - entra)} más de lo que entra`}` : `Salen <b>${$(sale)}</b> al mes`;
      }
    },
    {
      campo: 'tierra', titulo: '¿Cuáles son tus hormigas?', texto: 'Son las compras chiquitas que no se sienten, pero se repiten. Elige las tuyas y mira cuánto suman.',
      cuerpo: () => `<div class="opciones">${H.SALIDAS.filter((c) => c.grupo === 'hormiga').map((c) => opcion('hormigas', c, (v) => `${campoMonto('hormigas', c.id, 'precio', v.precio, 'Cada una cuesta')}
        <div class="mini"><span id="vt-${c.id}">Veces por semana</span><span class="pasos" role="group" aria-labelledby="vt-${c.id}"><button type="button" data-a="menos" data-id="${c.id}" aria-label="Una menos">−</button><output id="n-${c.id}">${v.veces}</output><button type="button" data-a="mas-uno" data-id="${c.id}" aria-label="Una más">+</button></span></div>`)).join('')}</div>`,
      pie: () => (hormigasAlMes() ? `Son <b>${$(hormigasAlMes())}</b> al mes, <b>${$(hormigasAlMes() * 12)}</b> al año` : 'Toca las que compras sin pensarlo mucho')
    },
    {
      campo: 'sol', titulo: '¿Dónde está tu dinero hoy?', texto: 'Con esto sabremos cuánto puedes gastar al día sin quedarte corto. Puedes agregar más cuentas después.',
      cuerpo: () => `<div class="opciones">${Object.entries(H.TIPOS_CUENTA).map(([id, t]) => opcion('cuentas', { id, ...t }, (v) => campoMonto('cuentas', id, 'saldo', v.saldo, t.deuda ? 'Hoy debo' : 'Hoy tengo'))).join('')}</div>`,
      pie: () => { const t = suma(b.cuentas, (v, k) => (H.TIPOS_CUENTA[k].deuda ? 0 : H.leeMonto(v.saldo))); return t ? `Tienes <b>${$(t)}</b>` : 'Si no sabes el monto exacto, déjalo en cero'; }
    }
  ];

  B.html = () => {
    lee();
    if (b.paso === 0) {
      return `<section class="campo sol portada"><div class="dentro">
        <p class="marca-g">${H.bicho()}<span>Hormiguita</span></p>
        <h1>¿A dónde se te va el dinero?</h1>
        <p class="entrada-t">Dinos qué te entra, qué te sale y qué compras sin darte cuenta. En un par de minutos ves por dónde se va y qué puedes cerrar.</p>
        <div class="datos-inicio"><label class="texto" for="i-nombre"><span>¿Cómo te llamas? (opcional)</span><input id="i-nombre" data-i="inicio-datos" data-k="nombre" maxlength="40" autocomplete="given-name" value="${esc(b.nombre)}"></label>
          <label class="texto" for="i-moneda"><span>Tu moneda</span><select id="i-moneda" data-c="inicio-datos" data-k="moneda">${Object.entries(H.MONEDAS).map(([k, m]) => `<option value="${k}" ${k === b.moneda ? 'selected' : ''}>${m.nombre} (${k})</option>`).join('')}</select></label></div>
        <div class="acciones"><button type="button" class="boton grande rosa" data-a="paso" data-n="1">Elegir mis entradas y salidas</button><button type="button" class="boton grande linea" data-a="ejemplo">Ver con datos de ejemplo</button></div>
        ${H.nube?.buscando ? '<p class="nota" id="buscando">Buscando si ya tienes datos guardados…</p>' : ''}
      </div><div id="fila"></div></section><section class="campo tierra piso"><div class="dentro"><p>${icono('lock', 18)}No pedimos claves ni datos de tu banco. Tú anotas, y tu información es solo tuya.</p></div></section>`;
    }
    const p = PASOS[b.paso];
    return `<section class="campo ${p.campo} paso"><div class="dentro">
      <div class="avance" role="img" aria-label="Paso ${b.paso} de 4">${[1, 2, 3, 4].map((n) => `<i class="${n <= b.paso ? 'ya' : ''}"></i>`).join('')}</div>
      <h1>${p.titulo}</h1><p class="entrada-t">${p.texto}</p>${p.cuerpo()}</div></section>
      <footer class="pie-paso"><p id="pie" aria-live="polite">${p.pie()}</p><div><button type="button" class="boton" data-a="paso" data-n="-1">Atrás</button><button type="button" class="boton rosa" data-a="${b.paso === 4 ? 'termina' : 'paso'}" data-n="1">${b.paso === 4 ? 'Ver mi resultado' : 'Seguir'}</button></div></footer>`;
  };

  B.dibuja = (raiz) => {
    const fila = raiz.querySelector('#fila');
    if (fila) fila.innerHTML = H.fila(['cafe', 'antojos', 'taxis', 'refrescos', 'juegos', 'cafe', 'propinas', 'cigarros', 'antojos', 'comisiones', 'cafe'].map((cat, i) => ({ id: `d${i}`, cat, monto: 1, fecha: H.hoy() })), { ancho: fila.clientWidth, decorativa: true });
  };

  const pie = () => { const p = document.getElementById('pie'); if (p) p.innerHTML = PASOS[b.paso].pie(); recuerda(); };

  B.acciones = {
    paso: (el) => { b.paso = Math.max(0, Math.min(4, b.paso + Number(el.dataset.n))); recuerda(); H.pinta({ arriba: true }); },
    opcion: (el) => {
      const { grupo, id } = el.dataset;
      if (b[grupo][id]) delete b[grupo][id];
      else b[grupo][id] = { entradas: () => ({ monto: '', frecuencia: H.cat(id).frecuencia }), salidas: () => ({ monto: '' }), hormigas: () => ({ precio: String(H.sugerido(H.cat(id).sugerido)), veces: 3 }), cuentas: () => ({ saldo: '' }) }[grupo]();
      const si = Boolean(b[grupo][id]);
      H.pinta();
      recuerda();
      document.getElementById(si && grupo !== 'hormigas' ? `i-${grupo}-${id}` : `o-${grupo}-${id}`)?.focus({ preventScroll: true });
    },
    menos: (el) => B.veces(el.dataset.id, -1),
    'mas-uno': (el) => B.veces(el.dataset.id, 1),
    ejemplo: () => { H.reemplaza(H.creaEjemplo()); H.ve('inicio'); },
    termina: () => B.termina()
  };
  B.veces = (id, n) => { const h = b.hormigas[id]; h.veces = Math.max(1, Math.min(30, h.veces + n)); document.getElementById(`n-${id}`).textContent = h.veces; pie(); };
  B.escribe = (el) => { b[el.dataset.grupo][el.dataset.id][el.dataset.k] = el.value; pie(); };
  B.datos = (el) => { b[el.dataset.k] = el.value; if (el.dataset.k === 'moneda') H.usaMoneda(b.moneda); recuerda(); };

  // Convierte las respuestas en cuentas, fijos, hormigas de un toque y un primer cálculo.
  B.termina = () => {
    const hoy = H.hoy();
    const e = H.estadoVacio();
    const elegidas = Object.keys(b.cuentas).length ? b.cuentas : { efectivo: { saldo: '' } };
    e.cuentas = Object.entries(elegidas).map(([tipo, v]) => ({ id: H.id(), nombre: { efectivo: 'Cartera', debito: 'Débito', digital: 'Cartera digital', credito: 'Tarjeta de crédito', ahorro: 'Ahorro', inversion: 'Inversión' }[tipo], tipo, inicial: H.leeMonto(v.saldo), limite: 0 }));
    const diario = e.cuentas.find((c) => c.tipo === 'debito') || e.cuentas.find((c) => H.TIPOS_CUENTA[c.tipo].gastable) || e.cuentas[0];
    const fijo = (tipo, c, monto, frecuencia, dia) => ({ id: H.id(), tipo, nombre: c.nombre, cat: c.id, monto, frecuencia, dia, cuenta: diario.id, desde: hoy, omitidos: {} });
    for (const [id, v] of Object.entries(b.entradas)) {
      const monto = H.leeMonto(v.monto);
      if (monto && v.frecuencia !== 'varia') e.fijos.push(fijo('entrada', H.cat(id), monto, v.frecuencia, v.frecuencia === 'semanal' ? 5 : 1));
    }
    const porCat = {};
    for (const [id, v] of Object.entries(b.salidas)) {
      const monto = H.leeMonto(v.monto);
      if (!monto) continue;
      porCat[id] = monto;
      if (H.cat(id).fijo) e.fijos.push(fijo('salida', H.cat(id), monto, 'mensual', H.cat(id).dia));
    }
    const hormigas = {};
    for (const [id, v] of Object.entries(b.hormigas)) {
      const precio = H.leeMonto(v.precio);
      if (!precio) continue;
      e.perfil.favoritas.push({ cat: id, precio });
      hormigas[id] = { monto: Math.round(precio * v.veces * 52 / 12), veces: Math.round(v.veces * 52 / 12) };
    }
    Object.assign(e.perfil, { nombre: b.nombre.trim(), moneda: b.moneda, umbral: H.sugerido(150), desde: hoy, listo: true, estimado: { entradas: Math.round(entraAlMes()), porCat, hormigas } });
    B.reinicia();
    H.reemplaza(e);
    H.ve('inicio');
    H.avisa('Listo. Este es tu punto de partida.');
  };
})(globalThis.H ??= {});
