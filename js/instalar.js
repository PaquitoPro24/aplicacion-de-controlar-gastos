/* Instalar Hormiguita en el teléfono y abrirla sin conexión.
   Safari no da un botón para instalar: hay que explicar los pasos con las palabras que la persona ve en su pantalla.
   Dentro de Claude, o abierta como archivo suelto, no se puede instalar y nada de esto aparece. */
(function (H) {
  'use strict';
  const { esc, icono } = H;
  const I = H.instalar = {};

  // ---------- ¿Dónde está abierta? ----------
  const PALABRAS = {
    es: { comparte: 'Compartir', mas: 'Ver más', agrega: 'Agregar a Inicio', modo: 'Abrir como app web', listo: 'Agregar', edita: 'Editar acciones' },
    en: { comparte: 'Share', mas: 'View More', agrega: 'Add to Home Screen', modo: 'Open as Web App', listo: 'Add', edita: 'Edit Actions' }
  };
  PALABRAS['es-es'] = { ...PALABRAS.es, agrega: 'Añadir a pantalla de inicio', listo: 'Añadir' };

  // Función pura, para probarla con lo que dice de sí mismo cada navegador.
  I.reconoce = ({ userAgent = '', maxTouchPoints = 0, language = 'es' }) => {
    const iPad = /iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1); // iPadOS se presenta como Mac
    const ios = iPad || /iPhone|iPod/.test(userAgent);
    const version = Number(/Version\/(\d+)/.exec(userAgent)?.[1] || 0);
    const idioma = String(language).toLowerCase();
    return {
      ios, aparato: iPad ? 'iPad' : 'iPhone',
      // Otros navegadores, y las ventanas que abren otras apps, no dicen "Version/… Safari/…" o agregan su nombre.
      safari: ios && version > 0 && /Safari\//.test(userAgent) && !/EdgiOS|OPT\/|OPiOS|DuckDuckGo|Ddg\/|YaBrowser|GSA\//.test(userAgent),
      menu: !iPad && version >= 26, // desde iOS 26, Compartir vive en el menú junto a la dirección
      palabras: PALABRAS[idioma] || PALABRAS[idioma.slice(0, 2)] || PALABRAS.es
    };
  };
  const aqui = I.aqui = I.reconoce(globalThis.navigator || {});

  const apk = I.apk = globalThis.HormiguitaAndroid || null; // la app para Android: lo pone android/java/…/Principal.java
  I.puesta = () => Boolean(apk) || navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  I.propia = () => !apk && location.protocol.startsWith('http') && self === top && !globalThis.claude?.use; // abierta desde su propia dirección
  let invitacion = null; // Android y las computadoras sí dan un botón: llega en este evento
  I.sePuede = () => I.propia() && !I.puesta() && (aqui.ios || Boolean(invitacion));
  I.nombre = () => (aqui.ios ? `Instalar en mi ${aqui.aparato}` : 'Instalar la app');

  // ---------- Pasos ----------
  const toca = (dentro) => `<i class="toca">${dentro}</i>`;
  const direccion = () => `<i class="dir">${esc(location.host)}</i>`;

  const pasosSafari = () => {
    const { aparato, menu, palabras: p } = aqui;
    const barra = menu ? direccion() + toca(icono('ellipsis', 20))
      : aparato === 'iPad' ? direccion() + toca(icono('share', 20))
        : [icono('chevron-left', 22), icono('chevron-right', 22), toca(icono('share', 20)), icono('book-open', 22), icono('copy', 22)].join('');
    return [
      [menu ? `Toca el botón de menú que está junto a la dirección y luego <b>${p.comparte}</b>.` : `Toca <b>${p.comparte}</b>, ${aparato === 'iPad' ? 'arriba a la derecha' : 'en la barra de Safari'}.`, barra],
      [`Elige <b>${p.agrega}</b>. Si no la ves, ${menu ? `toca “${p.mas}”` : 'baja por la lista'}.`, `<i>${p.agrega}</i>${toca(icono('square-plus', 20))}`],
      [`${menu ? `Deja encendido “${p.modo}” y toca` : 'Toca'} <b>${p.listo}</b>.`, `<img src="iconos/icono-192.png" alt="" width="40" height="40"><i class="nombre-app">Hormiguita</i>${toca(p.listo)}`]
    ].map(([texto, dibujo]) => ({ texto, dibujo }));
  };

  const botonDireccion = () => `<button type="button" class="boton chico" data-a="copia-direccion">${icono('copy', 16)}Copiar dirección</button>`;

  I.abre = () => {
    if (invitacion) { invitacion.prompt(); invitacion = null; return; }
    if (!aqui.safari) {
      return H.abreHoja({
        titulo: 'Ábrela en Safari', guardar: null,
        cuerpo: `<p>Se instala desde Safari, el navegador que ya trae tu ${aqui.aparato}. Copia la dirección, abre Safari y pégala; ahí te mostramos los pasos.</p><p>${botonDireccion()}</p>`
      });
    }
    // Safari y la app instalada guardan por separado: lo que ya se anotó aquí hay que llevarlo.
    const llevar = H.estado.perfil.listo && !H.estado.demo;
    const pasos = [
      ...(llevar ? [{ texto: 'Copia lo que ya anotaste, porque la app instalada empieza en blanco.', boton: `<button type="button" class="boton chico" data-a="copia-datos">${icono('copy', 16)}Copiar mis datos</button>` }] : []),
      ...pasosSafari(),
      ...(llevar ? [{ texto: 'Abre Hormiguita desde tu pantalla de inicio, toca <b>Traer mis datos</b> y luego <b>Pegar</b>.' }] : [])
    ];
    const p = aqui.palabras;
    H.abreHoja({
      titulo: `Instálala en tu ${aqui.aparato}`, guardar: null,
      cuerpo: `<p>Queda con su propio ícono, se abre a pantalla completa y funciona sin internet.</p>
        <ol class="guia">${pasos.map((x) => `<li><p>${x.texto}</p>${x.dibujo ? `<div class="replica" aria-hidden="true">${x.dibujo}</div>` : ''}${x.boton ? `<div>${x.boton}</div>` : ''}</li>`).join('')}</ol>
        <details class="como"><summary>¿No aparece “${p.agrega}”?</summary>
          <p>Al final de esa lista toca “${p.edita}” y agrégala. Si llegaste aquí desde otra app, como WhatsApp o Instagram, copia la dirección y ábrela en Safari.</p><p>${botonDireccion()}</p></details>`
    });
  };

  // ---------- Pantalla de arranque ----------
  // El iPhone pide una imagen con el tamaño exacto de cada modelo; sin ella, abre con un destello en blanco.
  I.PANTALLAS = ['375x667x2', '414x736x3', '375x812x3', '414x896x2', '414x896x3', '390x844x3', '393x852x3', '402x874x3', '420x912x3', '428x926x3', '430x932x3', '440x956x3'];
  const arranque = () => {
    const clave = [Math.min(screen.width, screen.height), Math.max(screen.width, screen.height), devicePixelRatio].join('x');
    if (!aqui.ios || !I.PANTALLAS.includes(clave)) return;
    for (const [modo, medio] of [['claro', 'light'], ['oscuro', 'dark']]) {
      document.head.append(Object.assign(document.createElement('link'), { rel: 'apple-touch-startup-image', media: `(prefers-color-scheme: ${medio})`, href: `iconos/arranque/${clave}-${modo}.png` }));
    }
  };

  // ---------- Sin conexión y versiones nuevas ----------
  // sw.js avisa cuando ya guardó una versión nueva. Se estrena sin interrumpir: de inmediato si la persona
  // todavía no toca nada, o la próxima vez que regrese a la app. Como máximo, una recarga por hora.
  const HORA = 36e5;
  const conexion = () => {
    const sw = navigator.serviceWorker;
    let nueva = false, tocada = false, revisada = Date.now();
    const estrena = () => {
      try {
        if (Date.now() - Number(sessionStorage.getItem('hormiguita:recarga')) < HORA) return;
        sessionStorage.setItem('hormiguita:recarga', Date.now());
      } catch { return; }
      location.reload();
    };
    for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { tocada = true; }, { capture: true, once: true });
    sw.addEventListener('message', (ev) => {
      if (ev.data !== 'version-nueva') return;
      nueva = true;
      if (!tocada) estrena();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      if (nueva && !document.getElementById('hoja').open) return estrena();
      if (Date.now() - revisada > HORA) { revisada = Date.now(); sw.controller?.postMessage('revisa'); }
    });
    sw.register('sw.js').catch(() => { /* la app funciona igual, pero necesita internet para abrir */ });
  };

  // ---------- Dentro de la app para Android ----------
  // Principal.java llama a estas dos.
  I.margenes = () => apk.margenes().split(' ').forEach((n, i) => document.documentElement.style.setProperty(['--arriba', '--abajo', '--lados'][i], `${n}px`));
  I.guardado = (bien) => H.avisa(bien ? 'Listo, archivo guardado' : 'No se guardó el archivo. Inténtalo otra vez.');

  I.inicia = () => {
    if (apk) I.margenes();
    if (!I.propia()) return;
    addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); invitacion = ev; });
    addEventListener('appinstalled', () => { invitacion = null; });
    // Pide que el teléfono no borre los datos cuando le falte espacio.
    if (I.puesta()) navigator.storage?.persist?.().catch(() => { /* se guardan igual */ });
    arranque();
    if ('serviceWorker' in navigator) conexion();
  };
})(globalThis.H ??= {});
