/* Arranque: navegación, eventos y avisos. */
(function (H) {
  'use strict';
  const { esc, icono, dinero } = H;
  const F = H.formularios;
  const vista = document.getElementById('vista');
  const nav = document.getElementById('nav');
  const mas = document.getElementById('mas');

  const SECCIONES = [['inicio', 'Inicio', 'house'], ['movimientos', 'Movimientos', 'list'], ['hormigas', 'Hormigas', 'hormiga'], ['fijos', 'Fijos', 'calendar-check'], ['fugas', 'Fugas', 'droplets'], ['cuentas', 'Cuentas', 'wallet']];
  const ruta = () => { const r = location.hash.slice(1); return H.vistas[r] ? r : 'inicio'; };

  // El botón "+" flota donde se registra; en el inicio aparece al dejar atrás los botones grandes.
  const muestraMas = () => { mas.hidden = !H.estado.perfil.listo || !(ruta() === 'inicio' ? scrollY > 420 : ['movimientos', 'hormigas'].includes(ruta())); };
  document.addEventListener('scroll', muestraMas, { passive: true });

  // ---------- Color de la barra de estado ----------
  // La parte de arriba del teléfono sigue el color de la sección.
  const hoja = document.getElementById('hoja');
  const metas = document.querySelectorAll('meta[name=theme-color]');
  const SOMBRA = [28, 13, 25]; // lo que oscurece la pantalla con una hoja abierta, al 70%
  const esClaro = (rgb) => { const [r, g, b] = rgb.match(/\d+/g); return r * 0.3 + g * 0.59 + b * 0.11 > 150; };
  const colorAbajo = () => {
    const fondo = hoja.open ? hoja : document.elementsFromPoint(innerWidth / 2, innerHeight - 2).find((e) => e.matches('#nav, .pie-paso, .campo'));
    return getComputedStyle(fondo || document.body).backgroundColor;
  };
  H.tinte = () => {
    const campo = vista.firstElementChild;
    const color = getComputedStyle(campo?.classList.contains('campo') ? campo : document.body).backgroundColor;
    // Android y iOS 15 a 18 leen theme-color.
    const visto = hoja.open ? `rgb(${color.match(/\d+/g).slice(0, 3).map((n, i) => Math.round(n * 0.3 + SOMBRA[i] * 0.7)).join(', ')})` : color;
    metas.forEach((m) => { m.content = visto; });
    H.instalar.apk?.barras(esClaro(visto), esClaro(colorAbajo()));
    // Desde iOS 26 el color sale de lo que esté fijo hasta arriba, y solo se vuelve a leer si ese elemento es nuevo.
    const antes = document.getElementById('franja');
    if (!H.instalar.aqui.ios || !H.instalar.propia() || antes?.style.backgroundColor === color) return;
    const franja = Object.assign(document.createElement('div'), { id: 'franja' });
    franja.style.backgroundColor = color;
    antes?.remove();
    document.body.prepend(franja);
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', H.tinte);

  // ---------- Pintar ----------
  let pintada = null;
  H.pinta = ({ arriba = false } = {}) => {
    const listo = H.estado.perfil.listo;
    const r = listo ? ruta() : 'bienvenida';
    const cambio = pintada !== r;
    const foco = !cambio && vista.contains(document.activeElement) ? document.activeElement.id : null;
    const y = scrollY;
    const v = listo ? H.vistas[r] : H.bienvenida;
    vista.innerHTML = v.html();
    vista.className = `v-${r}`;
    v.dibuja?.(vista);
    document.body.classList.toggle('sin-nav', !listo);
    muestraMas();
    nav.hidden = !listo;
    if (listo) {
      nav.innerHTML = `<a class="logo" href="#inicio">${H.bicho()}<span>Hormiguita</span></a>
        ${SECCIONES.map(([id, t, ic]) => `<a href="#${id}" ${id === r ? 'aria-current="page"' : ''}>${icono(ic, 22)}<span>${t}</span></a>`).join('')}
        <button type="button" class="nav-ajustes" data-a="ajustes">${icono('settings', 22)}<span>Ajustes</span></button>`;
      document.title = r === 'inicio' ? 'Hormiguita' : `${SECCIONES.find(([id]) => id === r)[1]}, Hormiguita`;
    }
    ocultaDato();
    H.tinte();
    if (cambio || arriba) { scrollTo(0, 0); if (pintada) vista.focus({ preventScroll: true }); }
    else { scrollTo(0, y); if (foco) document.getElementById(foco)?.focus({ preventScroll: true }); }
    pintada = r;
  };
  H.ve = (r) => { if (ruta() === r && location.hash) H.pinta({ arriba: true }); else location.hash = r; };
  addEventListener('hashchange', () => { H.cierraHoja(); H.pinta(); });

  // El botón Atrás de la app para Android. Si devuelve falso, ya no hay a dónde volver y se sale.
  H.regresa = () => {
    const paso = vista.querySelector('.pie-paso [data-n="-1"]');
    if (hoja.open) H.cierraHoja();
    else if (paso) paso.click();
    else if (H.estado.perfil.listo && ruta() !== 'inicio') H.ve('inicio');
    else return false;
    return true;
  };

  // ---------- Avisos ----------
  const avisos = document.getElementById('avisos');
  let reloj;
  H.avisa = (texto, { deshacer = false } = {}) => {
    clearTimeout(reloj);
    const lugar = hoja.open ? hoja : document.body; // con una hoja abierta, lo de afuera queda tapado
    if (avisos.parentElement !== lugar) lugar.append(avisos);
    avisos.innerHTML = `<p>${esc(texto)}${deshacer ? `<button type="button" data-a="deshaz">${icono('undo-2', 16)}Deshacer</button>` : ''}</p>`;
    reloj = setTimeout(() => { avisos.innerHTML = ''; }, deshacer ? 6500 : 4500);
  };
  hoja.addEventListener('close', () => { document.body.append(avisos); H.tinte(); });

  // ---------- Detalle al señalar una gráfica ----------
  const dato = document.getElementById('dato');
  const ocultaDato = () => { dato.className = ''; };
  const muestraDato = (el) => {
    const [titulo, ...filas] = JSON.parse(el.dataset.dato);
    dato.replaceChildren(Object.assign(document.createElement('b'), { textContent: titulo }), ...filas.map(([clase, nombre, valor]) => {
      const p = document.createElement('p');
      p.append(Object.assign(document.createElement('i'), { className: `m-${clase}` }), Object.assign(document.createElement('strong'), { textContent: valor }), nombre);
      return p;
    }));
    const c = el.getBoundingClientRect();
    dato.className = 'ver';
    const x = Math.max(8, Math.min(innerWidth - dato.offsetWidth - 8, c.left + c.width / 2 - dato.offsetWidth / 2));
    const y = c.top - dato.offsetHeight - 8;
    dato.style.transform = `translate(${x}px, ${y > 8 ? y : c.bottom + 8}px)`;
  };
  const conDato = (ev) => { const el = ev.target.closest?.('[data-dato]'); if (el) muestraDato(el); else ocultaDato(); };
  document.addEventListener('pointerover', conDato);
  document.addEventListener('focusin', conDato);
  document.addEventListener('scroll', ocultaDato, { passive: true });

  // ---------- Acciones ----------
  const mov = (id) => H.estado.movs.find((m) => m.id === id);
  const fijo = (id) => H.estado.fijos.find((f) => f.id === id);
  const paga = (f, el, datos) => {
    const papel = el.closest('.recibo');
    const m = H.pagaFijo(f, el.dataset.fecha, datos, (id) => { if (papel) H.ui.sellado = { mov: id, lugar: [...papel.parentElement.children].indexOf(papel) }; });
    if (papel) document.getElementById(`r-${m.id}`)?.focus({ preventScroll: true });
  };
  const acciones = {
    ...H.bienvenida.acciones,
    gaste: () => F.movimiento({ tipo: 'salida' }),
    recibi: () => F.movimiento({ tipo: 'entrada' }),
    movi: () => F.movimiento({ tipo: 'traspaso' }),
    edita: (el) => F.movimiento(mov(el.dataset.id)),
    ajustes: () => F.ajustes(),
    favoritas: () => F.favoritas(),
    cierra: () => H.cierraHoja(),
    deshaz: () => H.deshaz(),

    rapida: (el) => {
      if (!H.estado.cuentas.length) return F.cuenta(null, 'Primero dinos dónde guardas tu dinero');
      const { cat, precio } = el.dataset;
      const m = H.nuevoMov({ cat, monto: Number(precio) });
      if (!H.analisis.esHormiga(H.estado, m)) m.hormiga = true;
      H.ui.nueva = m.id;
      H.ui.mes = H.mesDe(H.hoy());
      H.cambia((e) => e.movs.push(m), `${H.corto(cat)} de ${dinero(m.monto)}, en ${H.nombreCuenta(m.cuenta)}`);
    },
    'toca-hormiga': (el) => {
      const m = mov(el.dataset.id);
      if (!m) return;
      const dicho = document.getElementById('dicho');
      if (!dicho || H.ui.tocada === m.id) { H.ui.tocada = null; return F.movimiento(m); }
      H.ui.tocada = m.id;
      vista.querySelectorAll('.hormiga.quieta').forEach((x) => x.classList.remove('quieta'));
      el.classList.add('quieta');
      dicho.innerHTML = `Esta lleva <b>${dinero(m.monto)}</b> de ${esc((m.nota || H.corto(m.cat)).toLowerCase())}, ${esc(H.fechaAmable(m.fecha).toLowerCase())}. <button type="button" class="liga" data-a="edita" data-id="${esc(m.id)}">Editar</button>`;
    },

    // Un toque basta si el monto es siempre el mismo; si cambia, se pregunta cuánto fue.
    confirma: (el) => {
      const f = fijo(el.dataset.id);
      if (f.varia) acciones.paga(el); else paga(f, el);
    },
    paga: (el) => { const f = fijo(el.dataset.id); F.paga(f, (datos) => paga(f, el, datos)); },
    'nuevo-fijo': (el) => F.fijo(null, { tipo: el.dataset.tipo, comun: H.FIJOS_COMUNES.find((c) => c.id === el.dataset.comun) }),
    'aparta-fijo': (el) => {
      const f = fijo(el.dataset.id);
      F.abona(H.estado.metas.find((m) => m.fijo === f.id) || { id: H.id(), nombre: f.nombre, objetivo: f.monto, ahorrado: 0, fijo: f.id });
    },
    'edita-fijo': (el) => F.fijo(fijo(el.dataset.id)),
    'edita-cuenta': (el) => F.cuenta(H.estado.cuentas.find((c) => c.id === el.dataset.id) || null),
    'edita-meta': (el) => F.meta(H.estado.metas.find((m) => m.id === el.dataset.id) || null),
    abona: (el) => F.abona(H.estado.metas.find((m) => m.id === el.dataset.id)),
    'pon-limite': (el) => F.limite(el.dataset.clave || null),

    mes: (el) => { H.ui.mes = H.sumaMeses(H.ui.mes, Number(el.dataset.n)); H.ui.llaves = {}; H.ui.camara = null; H.ui.veces = null; H.pinta(); },
    'filtra-tipo': (el) => { H.ui.tipo = el.dataset.tipo; H.pinta(); },
    'limpia-filtros': () => { Object.assign(H.ui, { tipo: 'todo', texto: '', cuenta: '' }); H.pinta(); },

    camara: (el) => {
      H.ui.camara = el.dataset.cat;
      H.ui.veces = null;
      vista.querySelectorAll('.camara').forEach((c) => { const si = c === el; c.classList.toggle('elegida', si); c.setAttribute('aria-pressed', si); });
      const s = document.getElementById('simulador');
      if (!s) return;
      s.innerHTML = H.vistas.hormigas.simulador();
      const { top } = s.getBoundingClientRect();
      if (top > innerHeight - 260) s.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    },
    'limite-hormiga': (el) => H.cambia((e) => { e.limites[el.dataset.cat] = Number(el.dataset.monto); }, `Límite de ${H.corto(el.dataset.cat).toLowerCase()}: ${dinero(Number(el.dataset.monto))} al mes`),

    'abre-llaves': () => { H.ui.llaves = {}; H.pinta(); },
    'llaves-limites': () => {
      const p = H.vistas.fugas.panorama();
      const cerradas = p.fugas.filter((f) => f.clave !== 'resto' && (H.ui.llaves[f.clave] ?? 100) < 100);
      if (!cerradas.length) return H.avisa('Cierra al menos una llave con nombre para volverla límite.');
      const nuevos = cerradas.map((f) => [f.clave, Math.max(1, Math.round(f.monto * H.ui.llaves[f.clave] / 100))]);
      H.ui.llaves = {};
      H.cambia((e) => Object.assign(e.limites, Object.fromEntries(nuevos)), `${H.plural(nuevos.length, 'límite guardado', 'límites guardados')}. Cada mes se empieza de cero`);
    },

    instala: () => H.instalar.abre(),
    trae: () => F.trae(),
    'copia-datos': async () => H.avisa(await H.alPortapapeles(JSON.stringify(H.estado)) ? 'Datos copiados. Ya puedes pegarlos en la otra Hormiguita' : 'No se pudo copiar. Usa “Guardar copia” en Ajustes'),
    'copia-direccion': async () => H.avisa(await H.alPortapapeles(location.origin + location.pathname) ? 'Dirección copiada' : `Escríbela en Safari: ${location.host}${location.pathname}`),
    respalda: () => H.descarga(`hormiguita-${H.hoy()}.json`, JSON.stringify(H.estado, null, 2), 'application/json'),
    csv: () => H.descarga(`hormiguita-${H.hoy()}.csv`, H.aCSV(H.estado), 'text/csv'),
    'borra-todo': () => F.confirma({
      titulo: '¿Borrar todo?', texto: 'Se borran tus cuentas, movimientos, límites y metas. No se puede recuperar, a menos que antes guardes una copia.', boton: 'Borrar todo',
      hacer: () => { H.bienvenida.reinicia(); H.reemplaza(null); H.ve('inicio'); }
    }),
    empezar: () => { H.bienvenida.reinicia(); H.reemplaza(null); H.ve('inicio'); }
  };

  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-a]');
    if (el) acciones[el.dataset.a]?.(el);
  });
  document.addEventListener('keydown', (ev) => {
    // Las cámaras del hormiguero son SVG: se activan con el teclado como un botón.
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches?.('g[data-a]')) { ev.preventDefault(); acciones[ev.target.dataset.a](ev.target); }
  });

  const alEscribir = {
    busca: (el) => { H.ui.texto = el.value; document.getElementById('lista').innerHTML = H.vistas.movimientos.lista(); },
    veces: (el) => {
      H.ui.veces = Number(el.value);
      const s = H.vistas.hormigas.calculo();
      el.style.setProperty('--p', `${(s.quiere / s.alMes) * 100}%`);
      document.getElementById('veces-t').textContent = H.plural(s.quiere, 'vez', 'veces');
      document.getElementById('premio').innerHTML = H.vistas.hormigas.premio(s);
      document.getElementById('limite-sim').dataset.monto = s.limite;
    },
    llave: (el) => {
      const V = H.vistas.fugas, p = V.panorama();
      H.ui.llaves[el.dataset.clave] = Number(el.value);
      const f = p.fugas.find((x) => x.clave === el.dataset.clave);
      const s = V.simula(p);
      const sale = dinero(f.monto * el.value / 100, { redondo: true });
      el.style.setProperty('--p', `${el.value}%`);
      el.setAttribute('aria-valuetext', `${sale} de ${dinero(f.monto, { redondo: true })}`);
      document.getElementById(`sale-${f.clave}`).textContent = sale;
      document.getElementById('escena').style.setProperty('--nivel', `${(s.nivel * 100).toFixed(1)}%`);
      const n = document.getElementById('nivel');
      n.innerHTML = V.textoNivel(s);
      n.classList.toggle('dentro-agua', s.nivel > 0.6);
      document.getElementById('ahorro').innerHTML = V.textoAhorro(s);
      document.getElementById('acciones-llaves').hidden = !s.recupera;
    },
    inicio: H.bienvenida.escribe,
    'inicio-datos': H.bienvenida.datos
  };
  document.addEventListener('input', (ev) => { const k = ev.target.dataset?.i; if (k) alEscribir[k]?.(ev.target); });
  document.addEventListener('change', (ev) => {
    const k = ev.target.dataset?.c;
    if (k === 'filtra-cuenta') { H.ui.cuenta = ev.target.value; document.getElementById('lista').innerHTML = H.vistas.movimientos.lista(); }
    else if (k) alEscribir[k]?.(ev.target);
  });

  document.addEventListener('touchstart', () => {}, { passive: true }); // sin esto, iOS no muestra que un botón se hunde
  // Tocar fuera de la hoja la cierra.
  hoja.addEventListener('mousedown', (ev) => { if (ev.target === ev.currentTarget) H.cierraHoja(); });

  // ---------- Cambios de tamaño y de día ----------
  let ancho = innerWidth, dia = H.hoy(), medida;
  addEventListener('resize', () => {
    if (innerWidth === ancho) return;
    clearTimeout(medida);
    medida = setTimeout(() => { ancho = innerWidth; (H.estado.perfil.listo ? H.vistas[ruta()] : H.bienvenida).dibuja?.(vista); }, 150);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || dia === H.hoy()) return;
    if (H.ui.mes === H.mesDe(dia)) H.ui.mes = H.mesDe(H.hoy());
    dia = H.hoy();
    if (H.estado.perfil.listo) H.pinta();
    if (!H.nube.espera) H.cobraAutomaticos();
  });

  // ---------- Arranque ----------
  mas.innerHTML = icono('plus', 28);
  H.carga();
  H.nube.inicia();
  H.pinta();
  if (!H.nube.espera) H.cobraAutomaticos();
  H.instalar.inicia();
})(globalThis.H ??= {});
