/* Las seis pantallas. Cada vista devuelve su HTML y, si hace falta, dibuja lo que depende del ancho. */
(function (H) {
  'use strict';
  const { esc, icono, dinero } = H;
  const A = H.analisis;
  const V = H.vistas = {};
  const r0 = (n) => dinero(n, { redondo: true });

  // Lo que recuerda la pantalla mientras la aplicación está abierta.
  H.ui = { mes: H.mesDe(H.hoy()), tipo: 'todo', texto: '', cuenta: '', llaves: {}, camara: null, veces: null, nueva: null, tocada: null, sellado: null };

  // ---------- Piezas ----------
  const selectorMes = () => {
    const actual = H.ui.mes === H.mesDe(H.hoy());
    return `<div class="elige-mes" role="group" aria-label="Mes">
      <button type="button" id="mes-antes" data-a="mes" data-n="-1" aria-label="Mes anterior">${icono('chevron-left')}</button>
      <span aria-live="polite">${H.nombreMes(H.ui.mes)}</span>
      <button type="button" id="mes-despues" data-a="mes" data-n="1" aria-label="Mes siguiente" ${actual ? 'disabled' : ''}>${icono('chevron-right')}</button></div>`;
  };

  const avisoDemo = () => (H.estado.demo ? `<p class="demo">Estás viendo datos inventados. <button type="button" class="liga" data-a="empezar">Empezar con los míos</button></p>` : '');

  H.filaMov = (m) => {
    const e = H.estado;
    const cat = m.cat ? H.cat(m.cat) : null;
    const hormiga = A.esHormiga(e, m);
    const titulo = m.nota || (cat ? cat.nombre : 'Traspaso');
    const detalle = m.tipo === 'traspaso' ? `De ${H.nombreCuenta(m.cuenta)} a ${H.nombreCuenta(m.destino)}`
      : m.nota ? `${cat.nombre}, ${H.nombreCuenta(m.cuenta)}` : H.nombreCuenta(m.cuenta);
    const signo = { entrada: '+', salida: '−', traspaso: '' }[m.tipo];
    return `<button type="button" class="mov ${m.tipo}" data-a="edita" data-id="${esc(m.id)}" id="mov-${esc(m.id)}">
      <span class="bola ${hormiga ? 'hormiga-b' : m.tipo}">${icono(cat ? cat.icono : 'arrow-left-right')}</span>
      <span class="que"><b>${esc(titulo)}</b><small>${hormiga ? `<span class="marca">${icono('hormiga', 14)}hormiga</span> ` : ''}${esc(detalle)}</small></span>
      <span class="cuanto">${signo}${dinero(m.monto)}</span></button>`;
  };

  const ordena = (movs) => [...movs].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado);

  const NIVELES = { critica: ['circle-alert', 'Urgente'], alerta: ['triangle-alert', 'Ojo aquí'], aviso: ['info', 'Para saber'], bien: ['circle-check', 'Va bien'] };
  const accionDe = (d) => {
    if (!d.accion) return '';
    return d.accion.ir ? `<a class="boton chico" href="#${d.accion.ir}">${esc(d.accion.texto)}</a>`
      : `<button type="button" class="boton chico" data-a="pon-limite" data-clave="${esc(d.accion.limite)}">${esc(d.accion.texto)}</button>`;
  };

  // ---------- Inicio ----------
  const cuentaDelDia = (d) => {
    const lineas = [['Tienes a la mano', d.libre + d.porPagar + d.metas + d.tarjeta], ['Pagos que vienen', -d.porPagar], ['Apartado para metas', -d.metas], ['Lo que debes en tarjeta', -d.tarjeta]].filter(([, n], i) => !i || n);
    return `<details class="como"><summary>¿Cómo sale la cuenta?</summary><dl>
      ${lineas.map(([t, n]) => `<div><dt>${t}</dt><dd>${n < 0 ? '−' : ''}${r0(Math.abs(n))}</dd></div>`).join('')}
      <div class="total"><dt>Entre ${H.plural(d.dias, 'día', 'días')}</dt><dd>${r0(d.monto)} al día</dd></div></dl>
      ${d.deudaFuera > 0 ? `<p>No incluye los ${r0(d.deudaFuera)} que debes en tarjeta, porque hoy no alcanza para liquidarlos.</p>` : ''}</details>`;
  };

  const cuandoToca = ({ fijo, fecha }) => {
    const dif = H.diasEntre(H.hoy(), fecha);
    if (fijo.tipo === 'entrada') return dif < 0 ? `Tocaba el ${H.fechaCorta(fecha)}` : dif === 0 ? 'Te toca hoy' : `Te toca el ${H.fechaCorta(fecha)}`;
    return dif < 0 ? `Venció el ${H.fechaCorta(fecha)}` : dif === 0 ? 'Vence hoy' : `Vence el ${H.fechaCorta(fecha)}`;
  };
  const seAnotaSolo = ({ fijo, fecha }) => Boolean(fijo.auto) && fecha >= fijo.auto && fecha >= H.hoy();

  const pendiente = ({ fijo, fecha }) => {
    return `<li class="pendiente"><span class="bola ${fijo.tipo}">${icono(H.iconoFijo(fijo))}</span>
      <span class="que"><b>${esc(fijo.nombre)}</b><small class="${fecha < H.hoy() ? 'tarde' : ''}">${cuandoToca({ fijo, fecha })}, ${fijo.varia ? 'unos ' : ''}${dinero(fijo.monto)}</small></span>
      <button type="button" class="boton chico" data-a="confirma" data-id="${esc(fijo.id)}" data-fecha="${fecha}" aria-label="${fijo.tipo === 'entrada' ? 'Ya me cayó' : 'Ya lo pagué'}: ${esc(fijo.nombre)}">${fijo.tipo === 'entrada' ? 'Ya me cayó' : 'Ya lo pagué'}</button></li>`;
  };

  V.inicio = {
    html() {
      const e = H.estado, hoy = H.hoy(), mes = H.mesDe(hoy);
      const t = A.totales(e), d = A.alDia(e, hoy), r = A.resumen(e, mes);
      const p = A.panorama(e, mes, hoy);
      const diag = A.diagnostico(e, mes, hoy);
      const fuga = diag.find((x) => x.nivel !== 'bien') || diag[0];
      const rapidas = e.perfil.favoritas.length ? e.perfil.favoritas : H.SALIDAS.filter((c) => c.sugerido).slice(0, 4).map((c) => ({ cat: c.id, precio: H.sugerido(c.sugerido) }));
      const pend = A.proximos(e, hoy).filter((x) => H.diasEntre(hoy, x.fecha) <= 10 && !seAnotaSolo(x)).slice(0, 5);
      const ultimos = ordena(e.movs).slice(0, 6);
      const tope = Math.max(p.entradas, p.salidas, 1);
      const est = p.fuente === 'estimado';
      const limites = A.limites(e, mes, hoy).slice(0, 3);

      const hallazgo = (clase) => (fuga ? `<section class="hallazgo ${clase}"><h2>${esc(fuga.titulo)}</h2><p>${esc(fuga.detalle)}</p><a class="boton claro" href="#fugas">Ver por dónde se va</a></section>` : '');

      return `<section class="campo sol heroe"><div class="dentro">
          <div class="arriba"><p class="hola">${e.perfil.nombre ? `Hola, ${esc(e.perfil.nombre)}` : 'Hola'}</p>
            <button type="button" class="redondo" data-a="ajustes" aria-label="Ajustes">${icono('settings', 22)}</button></div>
          ${avisoDemo()}
          <div class="frente"><div>
          <h1 class="tienes" style="--n:${r0(t.tienes).length}"><span>Tienes</span> ${r0(t.tienes)}</h1>
          ${t.debes ? `<p class="debes">y debes ${r0(t.debes)} en tarjeta</p>` : ''}
          <p class="al-dia">${d.monto > 0
            ? `Puedes gastar <b>${r0(d.monto)} al día</b> ${d.entrada ? `hasta que te caiga ${esc(d.entrada.toLowerCase())}, el ${H.fechaCorta(d.hasta)}.` : 'hasta fin de mes.'}`
            : e.cuentas.length ? 'Lo que tienes ya está comprometido en pagos y metas. Intenta no gastar en extras por ahora.' : 'Agrega una cuenta para saber cuánto puedes gastar al día.'}</p>
          ${e.cuentas.length ? cuentaDelDia(d) : ''}
          <div class="acciones">
            <button type="button" class="boton grande rosa" data-a="gaste">${icono('arrow-up-right', 22)}Gasté</button>
            <button type="button" class="boton grande agua" data-a="recibi">${icono('arrow-down-left', 22)}Recibí</button>
            <button type="button" class="boton grande linea" data-a="movi">${icono('arrow-left-right', 22)}Moví</button>
          </div></div>${hallazgo('en-ancho')}</div></div>
        <div id="fila"></div></section>
      <section class="campo tierra"><div class="dentro suelo">
        <p id="dicho" class="dicho" aria-live="polite">${V.inicio.dicho(r, est, p)}</p>
        <div class="rapidas" role="group" aria-label="Registrar una hormiga con un toque">
          ${rapidas.map((f) => `<button type="button" class="ficha" data-a="rapida" data-cat="${esc(f.cat)}" data-precio="${f.precio}">${icono(H.cat(f.cat).icono, 18)}${esc(H.corto(f.cat))} <b>${dinero(f.precio)}</b></button>`).join('')}
          <button type="button" class="ficha hueca" data-a="favoritas">${icono('pencil', 16)}Cambiar</button></div>
      </div></section>

      <div class="dentro dos">
        <div>
          ${hallazgo('en-cel')}
          <section><h2>${est ? 'Tu mes, según lo que nos contaste' : `Lo que va de ${H.nombreMes(mes, false)}`}</h2>
            <div class="duelo">
              <div><span>${est ? 'Entra' : 'Entró'}</span><b>${r0(est ? p.entradas : r.entradas)}</b><i class="m-entrada" style="width:${((est ? p.entradas : r.entradas) / tope * 100).toFixed(1)}%"></i></div>
              <div><span>${est ? 'Sale' : 'Salió'}</span><b>${r0(est ? p.salidas : r.salidas)}</b><i class="m-salida" style="width:${((est ? p.salidas : r.salidas) / tope * 100).toFixed(1)}%"></i></div>
            </div>
            ${!est && p.porVenir ? `<p class="nota">Contando lo que falta por cobrar y pagar, este mes ${p.queda >= 0 ? `te quedarían ${r0(p.queda)}` : `te faltarían ${r0(-p.queda)}`}.</p>` : ''}</section>
          <section><div class="titulo"><h2>Últimos movimientos</h2>${ultimos.length ? '<a class="liga" href="#movimientos">Ver todos</a>' : ''}</div>
            ${ultimos.length ? `<div class="movs">${ultimos.map(H.filaMov).join('')}</div>`
              : `<div class="vacio"><p>Todavía no registras nada. Empieza con lo último que gastaste, aunque sea un café.</p><button type="button" class="boton rosa" data-a="gaste">Registrar mi primer gasto</button></div>`}</section>
        </div>
        <div>
          <section><div class="titulo"><h2>Por confirmar</h2>${e.fijos.length ? '<a class="liga" href="#fijos">Ver fijos</a>' : ''}</div>
            ${pend.length ? `<ul class="limpia">${pend.map(pendiente).join('')}</ul>`
              : `<p class="nota">${e.fijos.length ? 'Nada por confirmar en los próximos 10 días.' : 'Agrega tu sueldo, tu renta o tus suscripciones y aquí te avisamos cuando toquen.'}</p>`}
            <button type="button" class="boton chico" data-a="nuevo-fijo">${icono('plus', 16)}Agregar un gasto fijo</button></section>
          ${limites.length ? `<section><div class="titulo"><h2>Tus límites</h2><a class="liga" href="#fugas">Ver todos</a></div><ul class="limpia">${limites.map(H.filaLimite).join('')}</ul></section>` : ''}
        </div>
      </div>`;
    },
    dicho(r, est, p) {
      if (r.hormigas.veces) return `<b>${H.plural(r.hormigas.veces, 'hormiga se ha llevado', 'hormigas se han llevado')} ${r0(r.hormigas.total)}</b> este mes. ¿Se te fue otra? Tócala y queda anotada.`;
      if (est && p.grupos.hormiga) return `Según lo que nos contaste, las hormigas se llevan <b>${r0(p.grupos.hormiga)} al mes</b>. Cada vez que compres una, tócala aquí.`;
      return 'Aún no hay hormigas este mes. Cuando compres algo chiquito, tócalo aquí y queda anotado.';
    },
    dibuja(raiz) {
      const e = H.estado, fila = raiz.querySelector('#fila');
      const reales = ordena(A.delMes(e, H.mesDe(H.hoy())).filter((m) => A.esHormiga(e, m)));
      const deMentira = e.perfil.favoritas.map((f, i) => ({ id: `x${i}`, cat: f.cat, monto: f.precio, fecha: H.hoy() }));
      fila.innerHTML = H.fila(reales.length ? reales : deMentira, { ancho: fila.clientWidth, nueva: H.ui.nueva, decorativa: !reales.length });
      H.ui.nueva = null;
    }
  };

  // ---------- Movimientos ----------
  const TIPOS = { todo: 'Todo', salida: 'Salidas', entrada: 'Entradas', hormiga: 'Hormigas', traspaso: 'Traspasos' };

  V.movimientos = {
    html() {
      const e = H.estado, r = A.resumen(e, H.ui.mes);
      return `<div class="dentro solo"><header class="cabeza"><h1>Movimientos</h1>${selectorMes()}</header>${avisoDemo()}
        <dl class="cifras"><div><dt>Entró</dt><dd>${r0(r.entradas)}</dd></div><div><dt>Salió</dt><dd>${r0(r.salidas)}</dd></div><div><dt>${r.queda >= 0 ? 'Quedó' : 'Faltó'}</dt><dd>${r0(Math.abs(r.queda))}</dd></div></dl>
        <div class="filtros">
          <label class="busca">${icono('search', 18)}<input type="search" id="busca" data-i="busca" placeholder="Buscar café, renta, cine…" value="${esc(H.ui.texto)}" aria-label="Buscar movimientos"></label>
          ${e.cuentas.length > 1 ? `<select id="filtra-cuenta" data-c="filtra-cuenta" aria-label="Cuenta"><option value="">Todas las cuentas</option>${e.cuentas.map((c) => `<option value="${esc(c.id)}" ${c.id === H.ui.cuenta ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select>` : ''}
          <div class="fichas" role="group" aria-label="Tipo de movimiento">${Object.entries(TIPOS).map(([k, t]) => `<button type="button" class="ficha" id="tipo-${k}" data-a="filtra-tipo" data-tipo="${k}" aria-pressed="${H.ui.tipo === k}">${t}</button>`).join('')}</div>
        </div><div id="lista">${V.movimientos.lista()}</div></div>`;
    },
    lista() {
      const e = H.estado, u = H.ui, q = H.sinAcentos(u.texto.trim());
      const movs = ordena(A.delMes(e, u.mes)).filter((m) =>
        (u.tipo === 'todo' || (u.tipo === 'hormiga' ? A.esHormiga(e, m) : m.tipo === u.tipo))
        && (!u.cuenta || m.cuenta === u.cuenta || m.destino === u.cuenta)
        && (!q || H.sinAcentos(`${m.nota} ${m.cat ? H.cat(m.cat).nombre : 'traspaso'} ${H.nombreCuenta(m.cuenta)} ${m.monto}`).includes(q)));
      if (!movs.length) {
        const filtrado = q || u.tipo !== 'todo' || u.cuenta;
        return filtrado ? `<div class="vacio"><p>Nada coincide con lo que buscas en ${H.nombreMes(u.mes)}.</p><button type="button" class="boton" data-a="limpia-filtros">Quitar filtros</button></div>`
          : `<div class="vacio"><p>No hay movimientos en ${H.nombreMes(u.mes)}.</p><button type="button" class="boton rosa" data-a="gaste">Registrar un gasto</button></div>`;
      }
      const dias = new Map();
      for (const m of movs) dias.set(m.fecha, [...(dias.get(m.fecha) || []), m]);
      return [...dias].map(([fecha, lista]) => {
        const salio = A.suma(lista.filter((m) => m.tipo === 'salida'), (m) => m.monto);
        return `<section class="dia-movs"><h2><span>${H.fechaAmable(fecha)}</span>${salio ? `<span>−${dinero(salio)}</span>` : ''}</h2><div class="movs">${lista.map(H.filaMov).join('')}</div></section>`;
      }).join('');
    }
  };

  // ---------- Hormigas ----------
  const camarasDe = (e, mes) => Object.entries(A.resumen(e, mes).hormigas.porCat).map(([cat, h]) => ({ cat, ...h })).sort((a, b) => b.monto - a.monto);

  V.hormigas = {
    html() {
      const e = H.estado, mes = H.ui.mes, hoy = H.hoy();
      const r = A.resumen(e, mes);
      const est = !r.hormigas.veces && mes === H.mesDe(hoy) ? Object.values(e.perfil.estimado?.hormigas || {}) : [];
      const camaras = camarasDe(e, mes);
      const ritmo = A.ritmo(e, mes, hoy);
      const estTotal = A.suma(est, (h) => h.monto);
      const titulo = r.hormigas.veces ? `${H.plural(r.hormigas.veces, 'hormiga se llevó', 'hormigas se llevaron')} ${r0(r.hormigas.total)}`
        : estTotal ? `Tus hormigas se llevan unos ${r0(estTotal)} al mes` : `Ninguna hormiga en ${H.nombreMes(mes, false)}`;
      const sub = r.hormigas.veces ? `Son compras tan chiquitas que no se sienten. A este ritmo suman ${r0(ritmo.anual)} al año.`
        : estTotal ? `Es un cálculo con lo que nos contaste: ${r0(estTotal * 12)} al año. Registra tus compras chiquitas y este hormiguero se llenará con datos reales.`
          : 'Un gasto hormiga es esa compra chiquita que se repite: el café, las papitas, el viaje por app. Cuando registres una, aparecerá aquí.';
      return `<section class="campo sol"><div class="dentro">
          <header class="cabeza"><h1>${titulo}</h1>${selectorMes()}</header>${avisoDemo()}<p class="entrada-t">${sub}</p>
          ${!camaras.length ? '<button type="button" class="boton rosa" data-a="gaste">Registrar una hormiga</button>' : ''}</div>
        <div id="fila"></div></section>
      ${camaras.length || est.length ? '<section class="campo tierra nido"><div class="dentro"><div id="nido"></div></div></section>' : '<section class="campo tierra"><div class="dentro suelo"></div></section>'}
      <div class="dentro dos">
        ${camaras.length ? `<div><section id="simulador">${V.hormigas.simulador()}</section></div>
        <div><section><h2>¿Qué días salen más?</h2>${diaFuerte(e, mes)}${H.graficas.calendario(A.porDia(e, mes), hoy)}</section></div>` : ''}
        <section><h2>Qué cuenta como hormiga</h2><p>Las categorías de compra chiquita (café, antojos, viajes por app…) y cualquier gusto de ${dinero(e.perfil.umbral)} o menos. Puedes cambiarlo en cada movimiento.</p>
          <button type="button" class="boton chico" data-a="ajustes">Cambiar el tope de ${dinero(e.perfil.umbral)}</button></section>
      </div>`;
    },
    elegida() {
      const c = camarasDe(H.estado, H.ui.mes);
      return c.find((x) => x.cat === H.ui.camara) || c[0];
    },
    calculo() {
      const c = V.hormigas.elegida();
      if (!c) return null;
      const alMes = Math.max(1, Math.round(c.veces * A.ritmo(H.estado, H.ui.mes).factor));
      const precio = c.monto / c.veces;
      const quiere = Math.min(H.ui.veces ?? Math.floor(alMes / 2), alMes);
      return { c, alMes, precio, quiere, ahorro: (alMes - quiere) * precio, limite: Math.max(1, Math.round(quiere * precio)) };
    },
    premio({ ahorro }) {
      if (ahorro <= 0) return 'Así te quedas igual. Mueve el control a la izquierda para ver cuánto ganas.';
      const falta = (m) => m.objetivo - m.ahorrado;
      const meta = H.estado.metas.filter((m) => falta(m) > 0).sort((a, b) => falta(a) - falta(b))[0];
      const meses = meta ? Math.ceil(falta(meta) / ahorro) : 0;
      return `Te quedas con <b>${r0(ahorro)} al mes</b>, ${r0(ahorro * 12)} al año.${meses && meses <= 60 ? ` Solo con eso completas “${esc(meta.nombre)}” en ${H.plural(meses, 'mes', 'meses')}.` : ''}`;
    },
    simulador() {
      const s = V.hormigas.calculo();
      if (!s) return '';
      const { c, alMes, precio, quiere } = s;
      return `<h2>¿Y si le bajas?</h2>
        <p>${esc(H.corto(c.cat))}: vas a unas <b>${H.plural(alMes, 'vez', 'veces')} al mes</b>, de ${dinero(precio, { redondo: precio >= 10 })} cada una.</p>
        <label class="desliza" for="veces"><span>Quiero que sean <b id="veces-t">${H.plural(quiere, 'vez', 'veces')}</b></span>
          <input type="range" id="veces" data-i="veces" min="0" max="${alMes}" value="${quiere}" style="--p:${(quiere / alMes) * 100}%"></label>
        <p class="premio" id="premio">${V.hormigas.premio(s)}</p>
        <button type="button" class="boton rosa" id="limite-sim" data-a="limite-hormiga" data-cat="${esc(c.cat)}" data-monto="${s.limite}">Ponerme ese límite</button>`;
    },
    dibuja(raiz) {
      const e = H.estado, fila = raiz.querySelector('#fila'), nido = raiz.querySelector('#nido');
      const movs = ordena(A.delMes(e, H.ui.mes).filter((m) => A.esHormiga(e, m)));
      const falsas = Object.entries(e.perfil.estimado?.hormigas || {});
      fila.innerHTML = H.fila(movs.length ? movs : falsas.map(([cat, h], i) => ({ id: `x${i}`, cat, monto: h.monto, fecha: H.hoy() })), { ancho: fila.clientWidth, decorativa: !movs.length });
      if (nido) {
        const c = camarasDe(e, H.ui.mes);
        const lista = c.length ? c : falsas.map(([cat, h]) => ({ cat, ...h })).sort((a, b) => b.monto - a.monto);
        nido.innerHTML = H.hormiguero(lista, nido.clientWidth, c.length ? V.hormigas.elegida()?.cat : null);
      }
    }
  };
  const diaFuerte = (e, mes) => {
    const d = A.diaMasHormiga(e, mes);
    return d ? `<p>Tu día más hormiga es el <b>${d.dia}</b>: ${r0(d.monto)} en ${H.nombreMes(mes, false)}.</p>` : '';
  };

  // ---------- Fugas ----------
  // El tinaco: el agua es lo que te entra, cada llave abierta es un gusto por donde se va.
  V.fugas = {
    panorama: () => A.panorama(H.estado, H.ui.mes),
    simula(p) {
      let recupera = 0;
      for (const f of p.fugas) recupera += f.monto * (1 - (H.ui.llaves[f.clave] ?? 100) / 100);
      const queda = p.queda + recupera;
      return { recupera, queda, nivel: p.entradas > 0 ? Math.max(0, Math.min(1, queda / p.entradas)) : 0 };
    },
    textoNivel: (s) => (s.queda >= 0 ? `<b>${Math.round(s.nivel * 100)}%</b><span>te ${H.ui.mes === H.mesDe(H.hoy()) ? 'queda' : 'quedó'}</span><span>${r0(s.queda)}</span>` : `<b>0%</b><span>te faltan</span><span>${r0(-s.queda)}</span>`),
    textoAhorro: (s) => (s.recupera > 0 ? `Cerrando así las llaves recuperas <b>${r0(s.recupera)} al mes</b>, ${r0(s.recupera * 12)} al año.` : 'Cierra una llave: arrastra la manija a la izquierda y mira cómo sube el agua.'),
    html() {
      const e = H.estado, mes = H.ui.mes, hoy = H.hoy();
      const p = V.fugas.panorama();
      const diag = A.diagnostico(e, mes, hoy);
      const [primera, ...resto] = diag;
      const s = V.fugas.simula(p);
      const max = Math.max(...p.fugas.map((f) => f.monto), 1);
      const limites = A.limites(e, mes, hoy);
      const est = p.fuente === 'estimado';
      const tinaco = p.fugas.length && p.entradas > 0 ? `<div class="escena" id="escena" style="--nivel:${(s.nivel * 100).toFixed(1)}%">
          <div class="tinaco"><i class="tapa"></i><div class="tanque"><div class="agua-t"><svg viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8Q15 0 30 8T60 8T90 8T120 8T150 8T180 8T210 8T240 8V13H0Z"/></svg></div><p id="nivel" class="${s.nivel > 0.6 ? 'dentro-agua' : ''}">${V.fugas.textoNivel(s)}</p></div></div>
          <ul class="llaves">${p.fugas.map((f) => {
            const v = H.ui.llaves[f.clave] ?? 100;
            return `<li><label for="llave-${esc(f.clave)}">${icono(f.icono, 18)}<span>${esc(f.nombre)}</span></label><output id="sale-${esc(f.clave)}">${r0(f.monto * v / 100)}</output>
              <input type="range" class="llave" id="llave-${esc(f.clave)}" data-i="llave" data-clave="${esc(f.clave)}" min="0" max="100" step="5" value="${v}" style="--largo:max(64px, ${(f.monto / max * 100).toFixed(1)}%);--p:${v}%" aria-valuetext="${r0(f.monto * v / 100)} de ${r0(f.monto)}"></li>`;
          }).join('')}</ul></div>
        <p class="recupera" id="ahorro" aria-live="polite">${V.fugas.textoAhorro(s)}</p>
        <div class="acciones" id="acciones-llaves" ${s.recupera ? '' : 'hidden'}><button type="button" class="boton sol-b" data-a="llaves-limites">Ponerlos como límites</button><button type="button" class="boton claro" data-a="abre-llaves">Abrir todas</button></div>` : '';

      return `<section class="campo agua-c"><div class="dentro">
          <header class="cabeza"><h1>${primera ? esc(primera.titulo) : `Sin gastos en ${H.nombreMes(mes, false)}`}</h1>${selectorMes()}</header>${avisoDemo()}
          <p class="entrada-t">${primera ? esc(primera.detalle) : 'Cuando registres tus gastos, aquí verás por dónde se va el dinero y qué puedes cerrar.'}</p>
          ${primera ? accionDe(primera).replace('boton chico', 'boton claro') : '<button type="button" class="boton claro" data-a="gaste">Registrar un gasto</button>'}
          ${est ? '<p class="nota">Este cálculo usa lo que nos contaste al empezar. Se vuelve exacto conforme registras.</p>' : p.porVenir ? '<p class="nota">Ya incluye lo que falta por cobrar y pagar este mes.</p>' : ''}
          ${tinaco}</div></section>
      <div class="dentro dos">
        <div>
        ${resto.length ? `<section><h2>Qué más está pasando</h2><ul class="limpia diag">${resto.map((d) => `<li class="${d.nivel}"><span class="sello">${icono(NIVELES[d.nivel][0], 18)}${NIVELES[d.nivel][1]}</span><h3>${esc(d.titulo)}</h3><p>${esc(d.detalle)}</p>${accionDe(d)}</li>`).join('')}</ul></section>` : ''}
        </div><div>
        ${p.salidas ? `<section><h2>De cada ${H.simbolo()}100 ${p.entradas >= p.salidas ? 'que te entran' : 'que gastas'}</h2>${H.graficas.reparto(p)}</section>` : ''}
        ${p.necesario.length ? `<section><h2>Lo necesario</h2><ul class="limpia barras">${p.necesario.map((n) => `<li><span>${esc(n.nombre)}</span><b>${r0(n.monto)}</b><i class="m-necesidad" style="width:${(n.monto / p.necesario[0].monto * 100).toFixed(1)}%"></i></li>`).join('')}</ul></section>` : ''}
        <section><h2>Lo que entró y salió</h2><ul class="leyenda"><li><i class="m-entrada"></i>Entró</li><li><i class="m-salida"></i>Salió</li></ul><div id="meses"></div>${H.graficas.tablaMeses(A.serie(e, mes))}</section>
        <section><h2>Tus límites del mes</h2>${limites.length ? `<ul class="limpia">${limites.map(H.filaLimite).join('')}</ul>` : '<p class="nota">Pon un tope a lo que más se te va y te avisamos antes de que lo pases.</p>'}
          <button type="button" class="boton chico" data-a="pon-limite">${icono('plus', 16)}Agregar un límite</button></section>
        </div>
      </div>`;
    },
    dibuja(raiz) {
      const m = raiz.querySelector('#meses');
      if (m) m.innerHTML = H.graficas.meses(A.serie(H.estado, H.ui.mes), m.clientWidth);
    }
  };

  H.filaLimite = (l) => `<li><button type="button" class="limite ${l.estado}" data-a="pon-limite" data-clave="${esc(l.clave)}">
    <span>${icono(l.icono, 18)}${esc(l.nombre)}</span><b>${r0(l.gastado)} de ${r0(l.limite)}</b>${H.graficas.medidor(l.uso, l.estado)}
    ${l.estado === 'pasado' ? `<small>${icono('circle-alert', 15)}Te pasaste por ${r0(l.gastado - l.limite)}</small>` : l.estado === 'cerca' ? `<small>${icono('triangle-alert', 15)}Te quedan ${r0(l.limite - l.gastado)}</small>` : ''}</button></li>`;

  // ---------- Cuentas ----------
  V.cuentas = {
    html() {
      const e = H.estado, t = A.totales(e), hoy = H.hoy(), mes = H.mesDe(hoy);
      const ritmo = A.ritmo(e, mes, hoy).mensual;
      const fijo = A.fijoAlMes(e);
      return `<section class="campo rosa-c"><div class="dentro"><header class="cabeza fija"><h1>Tus cuentas</h1><button type="button" class="redondo" data-a="ajustes" aria-label="Ajustes">${icono('settings', 22)}</button></header>${avisoDemo()}
        <dl class="cifras"><div><dt>Tienes</dt><dd>${r0(t.tienes)}</dd></div>${t.debes ? `<div><dt>Debes</dt><dd>${r0(t.debes)}</dd></div><div><dt>Si pagaras todo</dt><dd>${t.tienes < t.debes ? '−' : ''}${r0(Math.abs(t.tienes - t.debes))}</dd></div>` : ''}</dl>
        <div class="tarjetas">${e.cuentas.map((c) => {
          const s = A.saldo(e, c.id), tipo = H.TIPOS_CUENTA[c.tipo], uso = c.limite ? Math.max(0, -s) / c.limite : 0;
          return `<button type="button" class="tarjeta ${c.tipo}" data-a="edita-cuenta" data-id="${esc(c.id)}"><span class="t-tipo">${icono(tipo.icono, 22)}${tipo.nombre}</span><span class="t-nombre">${esc(c.nombre)}</span><b>${s < 0 && !tipo.deuda ? '−' : ''}${dinero(Math.abs(s), { redondo: true })}</b>${tipo.deuda ? `<small>${s < 0 ? (c.limite ? `debes, ${Math.round(uso * 100)}% de tu límite` : 'debes') : s > 0 ? 'a tu favor' : 'sin deuda'}</small>${c.limite ? H.graficas.medidor(uso) : ''}` : ''}</button>`;
        }).join('')}<button type="button" class="tarjeta nueva-t" data-a="edita-cuenta">${icono('plus', 26)}Agregar cuenta</button></div>
        ${e.cuentas.length > 1 ? `<button type="button" class="boton claro" data-a="movi">${icono('arrow-left-right', 18)}Mover dinero entre cuentas</button>` : ''}
      </div></section>
      <div class="dentro dos">
        <section><h2>Metas</h2>
          ${e.metas.length ? `<ul class="limpia metas">${e.metas.map((m) => {
            const uso = m.ahorrado / m.objetivo, falta = m.objetivo - m.ahorrado, meses = ritmo > 0 ? Math.ceil(falta / ritmo) : 0;
            return `<li><div class="titulo"><h3>${esc(m.nombre)}</h3><b>${Math.min(100, Math.round(uso * 100))}%</b></div>${H.graficas.medidor(uso, 'meta')}
              <p>${falta > 0 ? `Llevas ${r0(m.ahorrado)} de ${r0(m.objetivo)}.${meses && meses <= 60 ? ` Con lo que se llevan tus hormigas la completarías en ${H.plural(meses, 'mes', 'meses')}.` : ''}` : `Completa: ya tienes los ${r0(m.objetivo)}.`}</p>
              <div class="acciones">${falta > 0 ? `<button type="button" class="boton chico rosa" data-a="abona" data-id="${esc(m.id)}">Apartar dinero</button>` : ''}<button type="button" class="boton chico" data-a="edita-meta" data-id="${esc(m.id)}">Editar</button></div></li>`;
          }).join('')}</ul>` : '<p class="nota">Un viaje, un fondo de emergencia, un celular. Ponle nombre y monto, y ve apartando para llegar.</p>'}
          <button type="button" class="boton chico" data-a="edita-meta">${icono('plus', 16)}Agregar una meta</button></section>
        <section><h2>Gastos fijos</h2>
          <p>${fijo ? `Cada mes salen de estas cuentas <b>${r0(fijo)}</b> en ${H.plural(e.fijos.filter((f) => f.tipo === 'salida').length, 'gasto fijo', 'gastos fijos')}.` : 'Renta, luz, internet, suscripciones: lo que pagas siempre va en su propia sección.'}</p>
          <a class="boton chico" href="#fijos">${icono('calendar-check', 16)}${fijo ? 'Ver mis gastos fijos' : 'Agregar mis gastos fijos'}</a></section>
      </div>`;
    }
  };

  // ---------- Fijos ----------
  // El refrigerador: cada recibo del mes pegado con su imán. Al pagarlo se le pone el sello.
  const cadaCuando = (f) => ({
    mensual: `El ${f.dia > 30 ? 'último día' : f.dia || 1} de cada mes`, quincenal: 'Cada 15 y fin de mes', semanal: `Cada ${H.DIAS[f.dia % 7]}`,
    bimestral: 'Cada dos meses', anual: 'Una vez al año'
  })[f.frecuencia];

  const recibo = (r) => {
    const { fijo: f, estado, fecha } = r;
    const pagado = estado === 'pagado', solo = !pagado && seAnotaSolo(r);
    const detalle = pagado ? `El ${H.fechaCorta(fecha)}` : solo ? `El ${H.fechaCorta(fecha)}` : cuandoToca(r);
    return `<li class="recibo ${estado}${pagado && r.mov === H.ui.sellado?.mov ? ' recien' : ''}"><span class="iman">${icono(H.iconoFijo(f), 20)}</span>
      <button type="button" class="papel" ${pagado ? `id="r-${esc(r.mov)}" data-a="edita" data-id="${esc(r.mov)}"` : `data-a="paga" data-id="${esc(f.id)}" data-fecha="${fecha}"`}>
        <span class="r-nombre">${esc(f.nombre)}</span><b>${!pagado && f.varia ? '<small>unos</small> ' : ''}${dinero(r.monto, { redondo: true })}</b><span class="r-fecha">${detalle}</span></button>
      ${pagado ? '<span class="sello-p">Pagado</span>' : solo ? `<span class="r-solo">${icono('repeat', 15)}Se anota solo</span>`
        : `<button type="button" class="boton chico rosa" data-a="confirma" data-id="${esc(f.id)}" data-fecha="${fecha}" aria-label="Ya lo pagué: ${esc(f.nombre)}">Ya lo pagué</button>`}</li>`;
  };

  // Opciones comunes que todavía no están en la lista.
  const porAgregar = () => {
    const ya = new Set(H.estado.fijos.map((f) => H.sinAcentos(f.nombre)));
    return H.FIJOS_COMUNES.filter((c) => !ya.has(H.sinAcentos(c.nombre)));
  };
  const deUnToque = () => `<div class="fichas">${porAgregar().map((c) => `<button type="button" class="ficha" data-a="nuevo-fijo" data-comun="${c.id}">${icono(c.icono, 18)}${esc(c.nombre)}</button>`).join('')}
    <button type="button" class="ficha" data-a="nuevo-fijo">${icono('plus', 18)}Otro</button></div>`;

  V.fijos = {
    html() {
      const e = H.estado, hoy = H.hoy(), mes = H.mesDe(hoy);
      const gastos = e.fijos.filter((f) => f.tipo === 'salida'), entradas = e.fijos.filter((f) => f.tipo === 'entrada');
      const recibos = A.recibos(e, hoy);
      // El que se acaba de pagar se queda en su lugar para que se vea el sello.
      const s = H.ui.sellado, i = s ? recibos.findIndex((r) => r.mov === s.mov) : -1;
      if (i >= 0 && s.lugar >= 0) recibos.splice(s.lugar, 0, ...recibos.splice(i, 1));
      const delMes = recibos.filter((r) => r.estado === 'pagado' || H.mesDe(r.fecha) <= mes);
      const total = A.suma(delMes, (r) => r.monto), pagado = A.suma(delMes.filter((r) => r.estado === 'pagado'), (r) => r.monto);
      const falta = total - pagado, sigue = recibos.find((r) => r.estado !== 'pagado');
      const alMes = A.fijoAlMes(e), entra = A.panorama(e, mes, hoy).entradas;
      const tarde = delMes.filter((r) => r.estado === 'tarde').length;
      const titulo = !gastos.length ? '¿Qué pagas siempre?' : falta ? `Te faltan ${r0(falta)} por pagar este mes` : total ? `Ya pagaste todo lo fijo de ${H.nombreMes(mes, false)}` : 'Este mes no te toca pagar nada fijo';
      const parte = entra ? Math.round((alMes / entra) * 100) : 0;
      const sub = !gastos.length ? 'La renta, la luz, el internet, el gimnasio. Elígelos una vez y cada mes te avisamos cuáles tocan y cuáles ya pagaste.'
        : `Tus gastos fijos suman <b>${r0(alMes)} al mes</b>${parte ? (parte <= 100 ? `: de cada ${H.simbolo()}100 que te entran, ${H.simbolo()}${parte} ya tienen dueño.` : ', más de lo que te entra.') : '.'}`;
      const sorpresas = A.sorpresas(e, hoy);
      const orden = [...gastos].sort((a, b) => b.monto * A.vecesAlMes(b) - a.monto * A.vecesAlMes(a));
      const mayor = orden[0] ? orden[0].monto * A.vecesAlMes(orden[0]) : 1;

      return `<section class="campo morado-c"><div class="dentro"><header class="cabeza"><h1>${titulo}</h1>
          ${gastos.length ? `<button type="button" class="boton sol-b" data-a="nuevo-fijo">${icono('plus', 18)}Agregar</button>` : ''}</header>${avisoDemo()}
          <p class="entrada-t">${sub}</p>
          ${total ? `<div class="avance-p"><p><b>${r0(pagado)}</b> de ${r0(total)} pagados${tarde ? `, <b>${H.plural(tarde, 'vencido', 'vencidos')}</b>` : ''}</p>${H.graficas.medidor(pagado / total)}</div>` : ''}
          ${!falta && total && sigue ? `<p class="nota">Lo siguiente es ${esc(sigue.fijo.nombre)}, el ${H.fechaCorta(sigue.fecha)}.</p>` : ''}
          ${gastos.length ? (recibos.length ? `<div class="refri"><ul class="recibos">${recibos.map(recibo).join('')}</ul></div>` : '') : deUnToque()}
        </div></section>
      <div class="dentro dos">
        <div>
          ${gastos.length ? `<section><h2>¿Cuál pesa más al mes?</h2><ul class="limpia fijos">${orden.map((f) => {
            const m = f.monto * A.vecesAlMes(f), prox = A.proximaFecha(e, f, hoy);
            const marcas = [f.auto ? 'se anota solo' : '', f.varia ? 'el monto cambia' : ''].filter(Boolean).join(', ');
            return `<li><button type="button" class="fijo-f" data-a="edita-fijo" data-id="${esc(f.id)}"><span class="bola salida">${icono(H.iconoFijo(f))}</span>
              <span class="que"><b>${esc(f.nombre)}</b><small>${cadaCuando(f)}${marcas ? `, ${marcas}` : ''}</small>${prox ? `<small>Próximo: ${H.fechaCorta(prox)}</small>` : ''}</span>
              <span class="cuanto">${r0(m)}${f.frecuencia === 'mensual' ? '' : `<small>${dinero(f.monto)} cada vez</small>`}</span><i style="width:${(m / mayor * 100).toFixed(1)}%"></i></button></li>`;
          }).join('')}</ul></section>` : ''}
        </div><div>
          ${sorpresas.length ? `<section><h2>Que no te agarren de sorpresa</h2><p class="nota">No se pagan cada mes, por eso se olvidan. Si apartas un poco, el dinero ya va a estar listo.</p>
            <ul class="limpia diag">${sorpresas.map((x) => `<li><h3>${esc(x.fijo.nombre)}: ${r0(x.fijo.monto)} el ${H.fechaCorta(x.fecha)}</h3>
              <p>${x.meta ? `Llevas ${r0(x.meta.ahorrado)} apartados. ` : ''}${x.aparta ? (x.meses > 1 ? `Aparta <b>${r0(x.aparta)} al mes</b> y llegas completo.` : `Ya casi toca: ten listos <b>${r0(x.aparta)}</b>.`) : 'Ya lo tienes listo.'}</p>
              ${x.aparta ? `<button type="button" class="boton chico" data-a="aparta-fijo" data-id="${esc(x.fijo.id)}">${icono('piggy-bank', 16)}Apartar dinero</button>` : ''}</li>`).join('')}</ul></section>` : ''}
          ${gastos.length ? `<section><h2>¿Te falta alguno?</h2><p class="nota">Tócalo, pon cuánto pagas y listo.</p>${deUnToque()}</section>` : ''}
          <section><h2>Entradas fijas</h2>${entradas.length ? `<div class="movs">${entradas.map((f) => `<button type="button" class="mov entrada" data-a="edita-fijo" data-id="${esc(f.id)}"><span class="bola entrada">${icono(H.iconoFijo(f))}</span><span class="que"><b>${esc(f.nombre)}</b><small>${cadaCuando(f)}</small></span><span class="cuanto">+${dinero(f.monto)}</span></button>`).join('')}</div>`
            : '<p class="nota">Tu sueldo, una beca, una renta que cobras. Sirven para saber cuánto puedes gastar hasta que te caiga lo siguiente.</p>'}
            <button type="button" class="boton chico" data-a="nuevo-fijo" data-tipo="entrada">${icono('plus', 16)}Agregar una entrada fija</button></section>
        </div>
      </div>`;
    },
    dibuja() { H.ui.sellado = null; }
  };
})(globalThis.H ??= {});
