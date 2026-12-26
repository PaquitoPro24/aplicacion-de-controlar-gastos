/* Hojas: todo lo que se captura o edita aparece en un diálogo desde abajo. */
(function (H) {
  'use strict';
  const { esc, icono, dinero } = H;
  const A = H.analisis;
  const F = H.formularios = {};
  const hoja = () => document.getElementById('hoja');
  const campo = (id) => document.getElementById(id);

  // ---------- Diálogo ----------
  H.abreHoja = ({ titulo, cuerpo, guardar = 'Guardar', borrar = null, alGuardar, listo, foco }) => {
    const d = hoja();
    const avisos = d.querySelector('#avisos'); // si hay un aviso a la vista, sigue en la hoja nueva
    d.innerHTML = `<form novalidate><header><h2 id="hoja-titulo">${esc(titulo)}</h2><button type="button" class="redondo" data-a="cierra" aria-label="Cerrar">${icono('x', 22)}</button></header>
      <div class="cuerpo-hoja">${cuerpo}</div><p class="error" id="error" role="alert" hidden></p>
      ${guardar || borrar ? `<footer>${borrar ? `<button type="button" class="boton peligro" id="hoja-borrar">${icono(borrar.icono || 'trash-2', 18)}${esc(borrar.texto)}</button>` : ''}${guardar ? `<button type="submit" class="boton rosa">${esc(guardar)}</button>` : ''}</footer>` : ''}</form>`;
    d.querySelector('form').onsubmit = (ev) => {
      ev.preventDefault();
      const error = alGuardar?.();
      if (error) H.error(error); else d.close();
    };
    if (borrar) campo('hoja-borrar').onclick = () => { d.close(); borrar.hacer(); };
    if (avisos) d.append(avisos);
    listo?.(d);
    if (!d.open) d.showModal();
    H.tinte();
    d.scrollTop = 0;
    const primero = foco && campo(foco);
    if (primero) primero.focus(); else d.querySelector('[data-a=cierra]').focus({ focusVisible: false });
  };
  H.cierraHoja = () => hoja().close();
  H.error = (texto) => { const p = campo('error'); if (p) { p.textContent = texto; p.hidden = false; p.scrollIntoView({ block: 'nearest' }); } };

  // iOS no encoge la página al salir el teclado: lo pone encima y tapa el botón de guardar.
  // Mientras se escribe, la hoja se acomoda en la parte que queda a la vista.
  const vista = globalThis.visualViewport;
  const escribe = (el) => Boolean(el?.matches('input:not([type=radio], [type=checkbox], [type=range], [type=file], [type=date]), textarea'));
  const acomoda = (ev) => {
    const d = hoja(), el = document.activeElement;
    let abajo = '', alto = '';
    if (d.open && d.contains(el) && escribe(el) && vista.scale < 1.01) {
      d.style.marginBottom = '0px'; // pegada al fondo, para medir hasta dónde llega la página
      const tapado = d.getBoundingClientRect().bottom - vista.height;
      if (tapado > 120) { abajo = `${Math.max(0, tapado - vista.offsetTop)}px`; alto = `calc(${vista.height - 8}px - var(--arriba))`; }
    }
    d.style.marginBottom = abajo;
    d.style.maxHeight = alto;
    if (alto && ev?.type === 'resize') el.scrollIntoView({ block: 'nearest' });
  };
  if (vista) {
    vista.addEventListener('resize', acomoda);
    vista.addEventListener('scroll', acomoda);
    hoja().addEventListener('animationend', acomoda);
    hoja().addEventListener('close', acomoda);
    // Con una pausa: si la hoja se moviera en pleno toque, el toque caería en otro lado.
    hoja().addEventListener('focusout', () => setTimeout(acomoda, 120));
  }

  const entradaMonto = (id, valor, etiqueta, grande = false) => `<label class="${grande ? 'monto-g' : 'texto'}" for="${id}"><span>${esc(etiqueta)}</span>
    <span class="con-signo"><i>${esc(H.simbolo())}</i><input id="${id}" inputmode="decimal" autocomplete="off" placeholder="0" value="${valor ? esc(String(valor)) : ''}"></span></label>`;
  const entradaTexto = (id, valor, etiqueta, mas = '') => `<label class="texto" for="${id}"><span>${esc(etiqueta)}</span><input id="${id}" autocomplete="off" value="${esc(valor)}" ${mas}></label>`;
  const selector = (id, valor, etiqueta, opciones) => `<label class="texto" for="${id}"><span>${esc(etiqueta)}</span><select id="${id}">${opciones.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(valor) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const chips = (nombre, valor, opciones, etiqueta) => `<fieldset class="chips"><legend>${esc(etiqueta)}</legend>${opciones.map(([v, t, ic]) => `<label><input type="radio" name="${nombre}" value="${esc(v)}" ${v === valor ? 'checked' : ''}><span>${ic ? icono(ic, 16) : ''}${esc(t)}</span></label>`).join('')}</fieldset>`;
  const elegido = (nombre) => hoja().querySelector(`input[name="${nombre}"]:checked`)?.value;
  const opcionesCuenta = () => H.estado.cuentas.map((c) => [c.id, c.nombre, H.TIPOS_CUENTA[c.tipo].icono]);

  const rejillaCategorias = (tipo, actual) => {
    const uso = {};
    for (const m of H.estado.movs) if (m.cat) uso[m.cat] = (uso[m.cat] || 0) + 1;
    for (const f of H.estado.perfil.favoritas) uso[f.cat] = (uso[f.cat] || 0) + 2;
    const lista = (tipo === 'entrada' ? H.ENTRADAS : H.SALIDAS).map((c, i) => ({ c, i })).sort((a, b) => (uso[b.c.id] || 0) - (uso[a.c.id] || 0) || a.i - b.i).map((x) => x.c);
    const pos = lista.findIndex((c) => c.id === actual);
    if (pos > 7) lista.unshift(...lista.splice(pos, 1));
    return `<fieldset class="categorias" id="categorias"><legend>${tipo === 'entrada' ? '¿De dónde llegó?' : '¿En qué se fue?'}</legend><div class="rejilla">
      ${lista.map((c, i) => `<label ${i > 7 ? 'class="extra"' : ''}><input type="radio" name="cat" value="${c.id}" ${c.id === actual ? 'checked' : ''}><span>${icono(c.icono, 22)}${esc(c.corto || c.nombre)}</span></label>`).join('')}</div>
      ${lista.length > 8 ? '<button type="button" class="liga" id="ver-todas">Ver todas las categorías</button>' : ''}</fieldset>`;
  };

  // ---------- Movimiento ----------
  F.movimiento = (inicial = {}) => {
    if (!H.estado.cuentas.length) return F.cuenta(null, 'Primero dinos dónde guardas tu dinero');
    const editando = Boolean(inicial.id);
    const b = editando ? { ...inicial } : H.nuevoMov({ cat: null, ...inicial, id: null });
    let marcada = editando && b.hormiga !== null ? b.hormiga : null; // null: decide la regla
    let atada = null; // si la persona ya dijo que es (o no es) un pago fijo: { clave, si }

    const lee = () => {
      b.monto = H.leeMonto(campo('f-monto').value);
      b.nota = campo('f-nota').value.trim();
      b.fecha = campo('f-fecha').value || H.hoy();
      b.cat = elegido('cat') || (b.tipo === 'traspaso' ? null : b.cat);
      b.cuenta = elegido('cuenta') || b.cuenta;
      b.destino = b.tipo === 'traspaso' ? elegido('destino') || b.destino : null;
    };
    const automatica = () => A.esHormiga(H.estado, { ...b, hormiga: null });
    // ¿Este movimiento es un pago fijo que está por confirmarse? Así no se cuenta dos veces.
    const esperado = () => (editando || b.fijo || b.tipo === 'traspaso' || !b.cat ? null
      : A.proximos(H.estado).filter((p) => p.fijo.tipo === b.tipo && p.fijo.cat === b.cat && H.diasEntre(H.hoy(), p.fecha) <= 10)
        .sort((x, y) => Math.abs(x.fijo.monto - b.monto) - Math.abs(y.fijo.monto - b.monto))[0] || null);
    const esFijo = () => {
      const p = esperado(), clave = p ? p.fijo.id : 'nuevo';
      if (atada?.clave === clave) return atada.si;
      return Boolean(p) && b.monto > 0 && Math.abs(p.fijo.monto - b.monto) <= p.fijo.monto * (p.fijo.varia ? 0.5 : 0.1);
    };
    const refresca = () => {
      lee();
      const fijo = campo('f-fijo'), hormiga = campo('f-hormiga');
      if (fijo) {
        const p = esperado();
        fijo.checked = esFijo();
        campo('fijo-t').textContent = p ? `Es el pago de “${p.fijo.nombre}”` : b.tipo === 'entrada' ? 'Me llega cada mes' : 'Lo pago cada mes';
        campo('fijo-d').textContent = p ? 'Queda pagado en tus gastos fijos' : b.tipo === 'entrada' ? 'Se agrega a tus entradas fijas' : 'Se agrega a tus gastos fijos';
        if (p && b.tipo === 'entrada') { campo('fijo-t').textContent = `Es “${p.fijo.nombre}”`; campo('fijo-d').textContent = 'Queda confirmado en tus entradas fijas'; }
        campo('caja-fijo').hidden = !p && b.tipo === 'salida' && H.cat(b.cat).grupo === 'hormiga';
      }
      if (hormiga) {
        hormiga.checked = marcada ?? (Boolean(b.cat) && b.monto > 0 && automatica());
        campo('caja-hormiga').hidden = Boolean(fijo?.checked);
      }
    };

    const dibuja = () => {
      const cuentas = opcionesCuenta();
      const titulo = editando ? 'Editar movimiento' : { salida: '¿Cuánto gastaste?', entrada: '¿Cuánto recibiste?', traspaso: '¿Cuánto moviste?' }[b.tipo];
      if (b.tipo === 'traspaso' && (!b.destino || b.destino === b.cuenta)) b.destino = cuentas.find(([id]) => id !== b.cuenta)?.[0] || null;
      H.abreHoja({
        titulo, foco: editando ? null : 'f-monto',
        cuerpo: `${b.fijo ? '' : `<div class="pestanas" role="group" aria-label="Tipo de movimiento">${[['salida', 'Gasté'], ['entrada', 'Recibí'], ['traspaso', 'Moví']].map(([t, n]) => `<button type="button" class="${t}" data-tipo="${t}" aria-pressed="${b.tipo === t}">${n}</button>`).join('')}</div>`}
          ${entradaMonto('f-monto', b.monto, 'Monto', true)}
          ${b.tipo === 'traspaso'
            ? (cuentas.length < 2 ? '<p class="nota">Para mover dinero necesitas al menos dos cuentas. Agrega otra en la sección Cuentas.</p>' : chips('cuenta', b.cuenta, cuentas, 'Sale de') + chips('destino', b.destino, cuentas, 'Llega a'))
            : rejillaCategorias(b.tipo, b.cat) + chips('cuenta', b.cuenta, cuentas, b.tipo === 'entrada' ? '¿A qué cuenta?' : '¿Con qué pagaste?')}
          <div class="dos-campos"><label class="texto" for="f-fecha"><span>Fecha</span><input type="date" id="f-fecha" value="${b.fecha}" max="${H.hoy()}"></label>
          ${entradaTexto('f-nota', b.nota, 'Nota (opcional)', `maxlength="120" placeholder="${b.tipo === 'salida' ? 'Ej. café con Ana' : ''}"`)}</div>
          ${b.tipo === 'salida' && !b.fijo ? `<label class="interruptor" id="caja-hormiga" for="f-hormiga"><span class="bola hormiga-b">${icono('hormiga')}</span><span><b>Es gasto hormiga</b><small>Chiquito, de impulso o que se repite sin darte cuenta</small></span><input type="checkbox" id="f-hormiga" role="switch"></label>` : ''}
          ${!editando && b.tipo !== 'traspaso' ? `<label class="interruptor" id="caja-fijo" for="f-fijo"><span class="bola">${icono('calendar-check')}</span><span><b id="fijo-t"></b><small id="fijo-d"></small></span><input type="checkbox" id="f-fijo" role="switch"></label>` : ''}`,
        guardar: editando ? 'Guardar cambios' : { salida: 'Guardar gasto', entrada: 'Guardar entrada', traspaso: 'Mover dinero' }[b.tipo],
        borrar: editando ? { texto: 'Borrar', hacer: () => H.cambia((e) => {
          e.movs = e.movs.filter((m) => m.id !== b.id);
          // Un cobro automático borrado no debe volver a anotarse.
          const f = b.id.startsWith('auto-') && e.fijos.find((x) => x.id === b.fijo);
          if (f) f.omitidos[A.periodo(b)] = (f.omitidos[A.periodo(b)] || 0) + 1;
        }, 'Movimiento borrado') } : null,
        listo: (d) => {
          d.querySelectorAll('.pestanas button').forEach((x) => { x.onclick = () => { lee(); if (b.tipo !== x.dataset.tipo) { b.tipo = x.dataset.tipo; b.cat = null; } dibuja(); }; });
          const todas = campo('ver-todas');
          if (todas) todas.onclick = () => { campo('categorias').classList.add('abierta'); todas.remove(); };
          if (campo('f-hormiga')) campo('f-hormiga').onchange = (ev) => { marcada = ev.target.checked; };
          if (campo('f-fijo')) campo('f-fijo').onchange = (ev) => { atada = { clave: esperado()?.fijo.id || 'nuevo', si: ev.target.checked }; refresca(); };
          refresca();
          campo('f-monto').oninput = refresca;
          if (campo('categorias')) campo('categorias').onchange = refresca;
        },
        alGuardar: () => {
          lee();
          if (!(b.monto > 0)) { campo('f-monto').focus(); return 'Escribe el monto.'; }
          if (b.tipo !== 'traspaso' && !b.cat) return b.tipo === 'entrada' ? 'Elige de dónde llegó.' : 'Elige en qué se fue.';
          if (b.tipo === 'traspaso' && (!b.destino || b.destino === b.cuenta)) return 'Elige dos cuentas distintas.';
          if (!H.esFechaValida(b.fecha)) return 'Revisa la fecha.';
          if (b.tipo === 'traspaso') b.cat = null;
          const toca = esperado(), fijo = !editando && !campo('caja-fijo')?.hidden && esFijo();
          b.hormiga = b.tipo === 'salida' && !fijo && marcada !== null && marcada !== automatica() ? marcada : null;
          if (fijo && toca) return void H.pagaFijo(toca.fijo, toca.fecha, { monto: b.monto, cuenta: b.cuenta, fecha: b.fecha, nota: b.nota || toca.fijo.nombre });
          const repite = fijo ? H.nuevoFijo({ tipo: b.tipo, nombre: b.nota || H.cat(b.cat).nombre, cat: b.cat, monto: b.monto, dia: H.diaDe(b.fecha), cuenta: b.cuenta, desde: b.fecha }) : null;
          if (repite) Object.assign(b, { fijo: repite.id, fijoMes: H.mesDe(b.fecha) });
          const nuevo = { ...b, id: b.id || H.id() };
          if (!editando && A.esHormiga(H.estado, nuevo)) H.ui.nueva = nuevo.id;
          if (H.mesDe(nuevo.fecha) !== H.ui.mes) H.ui.mes = H.mesDe(nuevo.fecha);
          H.cambia((e) => { if (editando) e.movs = e.movs.map((m) => (m.id === nuevo.id ? nuevo : m)); else e.movs.push(nuevo); if (repite) e.fijos.push(repite); },
            editando ? 'Cambios guardados' : { salida: `Gasto de ${dinero(nuevo.monto)} guardado`, entrada: `Entrada de ${dinero(nuevo.monto)} guardada`, traspaso: `Moviste ${dinero(nuevo.monto)}` }[nuevo.tipo]);
        }
      });
    };
    dibuja();
  };

  // ---------- Gastos y entradas fijas ----------
  // comun: una de las opciones de H.FIJOS_COMUNES para empezar con sus datos puestos.
  F.fijo = (fijo = null, { comun = null, tipo = 'salida' } = {}) => {
    if (!H.estado.cuentas.length) return F.cuenta(null, 'Primero dinos dónde guardas tu dinero');
    const hoy = H.hoy();
    const usa = (c) => ({ ...c, id: null, auto: c.auto ? hoy : null, varia: Boolean(c.varia) });
    const b = fijo ? { ...fijo } : H.nuevoFijo({ id: null, tipo, cat: tipo === 'entrada' ? 'sueldo' : 'otros', dia: H.diaDe(hoy), frecuencia: tipo === 'entrada' ? 'quincenal' : 'mensual', ...(comun ? usa(comun) : {}) });
    const toca = fijo && A.proximos(H.estado).find((p) => p.fijo.id === fijo.id && H.mesDe(p.fecha) <= H.mesDe(hoy));
    const porFecha = () => ['bimestral', 'anual'].includes(b.frecuencia);
    const original = fijo && porFecha() ? A.proximaFecha(H.estado, fijo) : null;
    let proximo = original || H.siguienteDia(b.dia);
    const lee = () => {
      b.monto = H.leeMonto(campo('f-monto').value); b.nombre = campo('f-nombre').value.trim(); b.cat = campo('f-cat').value;
      b.frecuencia = campo('f-frec').value; b.dia = Number(campo('f-dia')?.value ?? b.dia); b.cuenta = campo('f-cuenta').value;
      b.varia = campo('f-varia').checked; b.auto = campo('f-auto').checked ? b.auto || hoy : null;
      if (campo('f-proximo')) proximo = campo('f-proximo').value;
    };
    const equivale = () => {
      const p = campo('f-equivale'), m = H.leeMonto(campo('f-monto').value);
      p.hidden = !(m > 0) || b.frecuencia === 'mensual';
      p.innerHTML = `Son <b>${dinero(m * A.vecesAlMes(b), { redondo: true })} al mes</b>, ${dinero(m * A.vecesAlMes(b) * 12, { redondo: true })} al año.`;
    };
    const dibuja = (foco) => {
      const entra = b.tipo === 'entrada';
      H.abreHoja({
        titulo: fijo ? `Editar “${fijo.nombre}”` : entra ? 'Nueva entrada fija' : 'Nuevo gasto fijo', foco,
        cuerpo: `${fijo ? '' : `<div class="pestanas" role="group" aria-label="Tipo">${[['salida', 'Lo pago'], ['entrada', 'Me llega']].map(([t, n]) => `<button type="button" class="${t}" data-tipo="${t}" aria-pressed="${b.tipo === t}">${n}</button>`).join('')}</div>`}
          ${fijo || entra || comun ? '' : `<fieldset class="comunes"><legend>Elige uno o escribe el tuyo</legend><div>${H.FIJOS_COMUNES.map((c) => `<button type="button" class="ficha" data-comun="${c.id}" aria-pressed="${b.nombre === c.nombre}">${icono(c.icono, 18)}${esc(c.nombre)}</button>`).join('')}</div></fieldset>`}
          ${entradaTexto('f-nombre', b.nombre, 'Nombre', `maxlength="60" placeholder="${entra ? 'Ej. sueldo, beca' : 'Ej. renta, luz, música'}"`)}
          ${entradaMonto('f-monto', b.monto, b.varia ? '¿Más o menos cuánto es?' : entra ? '¿Cuánto te llega cada vez?' : '¿Cuánto pagas cada vez?')}
          <div class="dos-campos">${selector('f-frec', b.frecuencia, '¿Cada cuánto?', Object.entries(H.FRECUENCIAS))}
          ${b.frecuencia === 'mensual' ? selector('f-dia', b.dia || 1, 'Día del mes', Array.from({ length: 31 }, (_, i) => [i + 1, i === 30 ? 'Último día' : i + 1]))
            : b.frecuencia === 'semanal' ? selector('f-dia', b.dia % 7, 'Día', [1, 2, 3, 4, 5, 6, 0].map((n) => [n, H.DIAS[n]]))
              : porFecha() ? `<label class="texto" for="f-proximo"><span>¿Cuándo toca el próximo?</span><input type="date" id="f-proximo" value="${proximo}"></label>` : '<p class="nota">Cada 15 y fin de mes</p>'}</div>
          <p class="nota" id="f-equivale" hidden></p>
          <label class="interruptor" for="f-varia"><span class="bola">${icono('receipt')}</span><span><b>El monto cambia</b><small>${entra ? 'Te preguntamos cuánto fue cuando te llegue' : 'Como la luz: te preguntamos cuánto fue al pagarlo'}</small></span><input type="checkbox" id="f-varia" role="switch" ${b.varia ? 'checked' : ''}></label>
          <label class="interruptor" for="f-auto"><span class="bola">${icono('repeat')}</span><span><b>${entra ? 'Me llega solo' : 'Se cobra solo'}</b><small>Lo anotamos el día que toca, sin que confirmes nada</small></span><input type="checkbox" id="f-auto" role="switch" ${b.auto ? 'checked' : ''}></label>
          <div class="dos-campos">${selector('f-cuenta', b.cuenta, entra ? 'Llega a' : 'Sale de', H.estado.cuentas.map((c) => [c.id, c.nombre]))}
          ${selector('f-cat', b.cat, 'Categoría', (entra ? H.ENTRADAS : H.SALIDAS).map((c) => [c.id, c.nombre]))}</div>
          ${toca ? `<button type="button" class="liga omite" id="omite">Omitir solo el del ${H.fechaCorta(toca.fecha)}</button>` : ''}`,
        borrar: fijo ? { texto: 'Borrar', hacer: () => H.cambia((e) => { e.fijos = e.fijos.filter((f) => f.id !== b.id); for (const m of e.metas) if (m.fijo === b.id) m.fijo = null; }, `“${b.nombre}” ya no está en tus fijos`) } : null,
        listo: (d) => {
          d.querySelectorAll('.pestanas button').forEach((x) => { x.onclick = () => {
            lee();
            if (b.tipo !== x.dataset.tipo) { b.tipo = x.dataset.tipo; comun = null; Object.assign(b, b.tipo === 'entrada' ? { cat: 'sueldo', frecuencia: 'quincenal', nombre: '', icono: null } : { cat: 'otros', frecuencia: 'mensual' }); }
            dibuja();
          }; });
          d.querySelectorAll('[data-comun]').forEach((x) => { x.onclick = () => {
            lee();
            const c = H.FIJOS_COMUNES.find((y) => y.id === x.dataset.comun);
            Object.assign(b, usa(c));
            proximo = H.siguienteDia(b.dia);
            dibuja('f-monto');
          }; });
          campo('f-frec').onchange = () => { lee(); if (b.frecuencia === 'semanal') b.dia = 5; else if (!b.dia) b.dia = 1; if (porFecha() && !proximo) proximo = H.siguienteDia(b.dia); dibuja('f-frec'); };
          // Un monto que cambia no se puede anotar solo: activar uno apaga el otro.
          campo('f-varia').onchange = () => { if (campo('f-varia').checked) campo('f-auto').checked = false; };
          campo('f-auto').onchange = () => { if (campo('f-auto').checked) campo('f-varia').checked = false; };
          campo('f-monto').oninput = equivale;
          equivale();
          if (campo('omite')) campo('omite').onclick = () => { d.close(); H.cambia((e) => { const f = e.fijos.find((x) => x.id === b.id), k = H.mesDe(toca.fecha); f.omitidos[k] = (f.omitidos[k] || 0) + 1; }, `Omitido: “${b.nombre}” del ${H.fechaCorta(toca.fecha)}`); };
        },
        alGuardar: () => {
          lee();
          if (!b.nombre) b.nombre = H.cat(b.cat).nombre;
          if (!(b.monto > 0)) { campo('f-monto').focus(); return 'Escribe el monto.'; }
          if (porFecha() && !H.esFechaValida(proximo)) return 'Elige cuándo toca el próximo pago.';
          const nuevo = { ...b, id: b.id || H.id() };
          if (porFecha() && proximo !== original) H.ponFecha(nuevo, proximo);
          H.cambia((e) => {
            if (fijo) e.fijos = e.fijos.map((f) => (f.id === nuevo.id ? nuevo : f)); else e.fijos.push(nuevo);
            e.movs.push(...A.automaticos({ ...e, fijos: [nuevo] }).map(H.nuevoMov));
          }, `“${nuevo.nombre}” guardado`);
        }
      });
    };
    dibuja(fijo ? null : comun ? 'f-monto' : tipo === 'entrada' ? 'f-nombre' : null);
  };

  // Pagar un recibo con otro monto, otra cuenta u otra fecha.
  F.paga = (fijo, alPagar) => {
    const entra = fijo.tipo === 'entrada';
    H.abreHoja({
      titulo: entra ? `¿Cuánto te llegó de ${fijo.nombre}?` : `¿Cuánto pagaste de ${fijo.nombre}?`, foco: 'f-monto', guardar: entra ? 'Ya me cayó' : 'Ya lo pagué',
      cuerpo: `${entradaMonto('f-monto', fijo.monto, 'Monto', true)}
        ${fijo.varia ? `<p class="nota">La última vez fueron ${dinero(fijo.monto)}. Con lo que pongas hoy calculamos la siguiente.</p>` : ''}
        ${chips('cuenta', H.estado.cuentas.some((c) => c.id === fijo.cuenta) ? fijo.cuenta : H.cuentaPrincipal(), opcionesCuenta(), entra ? '¿A qué cuenta?' : '¿Con qué pagaste?')}
        <label class="texto" for="f-fecha"><span>Fecha</span><input type="date" id="f-fecha" value="${H.hoy()}" max="${H.hoy()}"></label>
        <button type="button" class="liga omite" id="cambia-fijo">Cambiar este ${entra ? 'ingreso' : 'gasto'} fijo</button>`,
      listo: () => { campo('f-monto').onfocus = (ev) => ev.target.select(); campo('cambia-fijo').onclick = () => F.fijo(fijo); },
      alGuardar: () => {
        const monto = H.leeMonto(campo('f-monto').value), dia = campo('f-fecha').value;
        if (!(monto > 0)) return 'Escribe el monto.';
        if (!H.esFechaValida(dia)) return 'Revisa la fecha.';
        alPagar({ monto, cuenta: elegido('cuenta') || fijo.cuenta, fecha: dia });
      }
    });
  };

  // ---------- Cuentas ----------
  F.cuenta = (cuenta = null, titulo = null) => {
    const b = cuenta ? { ...cuenta } : { id: null, nombre: '', tipo: 'debito', inicial: 0, limite: 0 };
    const usada = cuenta && H.estado.movs.filter((m) => m.cuenta === b.id || m.destino === b.id).length;
    const saldo = cuenta ? A.saldo(H.estado, b.id) : 0;
    const lee = () => { b.nombre = campo('f-nombre').value.trim(); b.tipo = elegido('tipo') || b.tipo; b.limite = H.leeMonto(campo('f-limite')?.value); };
    const dibuja = (valor) => {
      const deuda = H.TIPOS_CUENTA[b.tipo].deuda;
      H.abreHoja({
        titulo: titulo || (cuenta ? 'Editar cuenta' : 'Agregar cuenta'), foco: cuenta ? null : 'f-nombre',
        cuerpo: `${chips('tipo', b.tipo, Object.entries(H.TIPOS_CUENTA).map(([k, t]) => [k, t.nombre, t.icono]), '¿Qué es?')}
          ${entradaTexto('f-nombre', b.nombre, 'Nombre', 'maxlength="40" placeholder="Ej. nómina, cartera"')}
          ${entradaMonto('f-saldo', valor, deuda ? '¿Cuánto debes hoy?' : '¿Cuánto tienes hoy?')}
          ${deuda ? entradaMonto('f-limite', b.limite, 'Límite de crédito (opcional)') : ''}
          ${cuenta ? '<p class="nota">Si el monto no coincide con tu cuenta real, corrígelo aquí. Tus movimientos no cambian.</p>' : ''}`,
        borrar: cuenta ? { texto: 'Borrar', hacer: () => F.confirma({
          titulo: `¿Borrar “${b.nombre}”?`, texto: usada ? `También se borran sus ${H.plural(usada, 'movimiento', 'movimientos')} y los fijos ligados a ella.` : 'No tiene movimientos.', boton: 'Borrar cuenta',
          hacer: () => H.cambia((e) => { e.cuentas = e.cuentas.filter((c) => c.id !== b.id); e.movs = e.movs.filter((m) => m.cuenta !== b.id && m.destino !== b.id); e.fijos = e.fijos.filter((f) => f.cuenta !== b.id); }, 'Cuenta borrada')
        }) } : null,
        listo: (d) => d.querySelectorAll('input[name=tipo]').forEach((x) => { x.onchange = () => { const v = H.leeMonto(campo('f-saldo').value); lee(); dibuja(v); hoja().querySelector('input[name=tipo]:checked').focus(); }; }),
        alGuardar: () => {
          lee();
          if (!b.nombre) b.nombre = H.TIPOS_CUENTA[b.tipo].nombre;
          const quiere = H.leeMonto(campo('f-saldo').value);
          if (cuenta) {
            // Ajusta el saldo de arranque para que el saldo de hoy sea el que la persona escribió.
            const movido = saldo - (H.TIPOS_CUENTA[cuenta.tipo].deuda ? -cuenta.inicial : cuenta.inicial);
            const inicial = (H.TIPOS_CUENTA[b.tipo].deuda ? -quiere : quiere) - movido;
            b.inicial = H.TIPOS_CUENTA[b.tipo].deuda ? -inicial : inicial;
          } else b.inicial = quiere;
          const nueva = { id: b.id || H.id(), nombre: b.nombre, tipo: b.tipo, inicial: Math.round(b.inicial * 100) / 100, limite: H.TIPOS_CUENTA[b.tipo].deuda ? b.limite : 0 };
          H.cambia((e) => { if (cuenta) e.cuentas = e.cuentas.map((c) => (c.id === nueva.id ? nueva : c)); else e.cuentas.push(nueva); }, `Cuenta “${nueva.nombre}” guardada`);
        }
      });
    };
    dibuja(Math.abs(saldo));
  };

  // ---------- Metas ----------
  F.meta = (meta = null) => H.abreHoja({
    titulo: meta ? 'Editar meta' : '¿Para qué quieres ahorrar?', foco: meta ? null : 'f-nombre',
    cuerpo: `${entradaTexto('f-nombre', meta?.nombre || '', 'Nombre', 'maxlength="60" placeholder="Ej. viaje a la playa"')}${entradaMonto('f-objetivo', meta?.objetivo, '¿Cuánto necesitas?')}${entradaMonto('f-ahorrado', meta?.ahorrado, '¿Cuánto llevas apartado?')}`,
    borrar: meta ? { texto: 'Borrar', hacer: () => H.cambia((e) => { e.metas = e.metas.filter((m) => m.id !== meta.id); }, 'Meta borrada') } : null,
    alGuardar: () => {
      const m = { id: meta?.id || H.id(), nombre: campo('f-nombre').value.trim(), objetivo: H.leeMonto(campo('f-objetivo').value), ahorrado: H.leeMonto(campo('f-ahorrado').value), fijo: meta?.fijo || null };
      if (!m.nombre) return 'Ponle nombre a tu meta.';
      if (!(m.objetivo > 0)) return 'Escribe cuánto necesitas.';
      H.cambia((e) => { if (meta) e.metas = e.metas.map((x) => (x.id === m.id ? m : x)); else e.metas.push(m); }, `Meta “${m.nombre}” guardada`);
    }
  });
  F.abona = (meta) => {
    const d = A.alDia(H.estado);
    const falta = meta.objetivo - meta.ahorrado;
    H.abreHoja({
      titulo: `Apartar para “${meta.nombre}”`, foco: 'f-monto', guardar: 'Apartar',
      cuerpo: `${entradaMonto('f-monto', '', 'Monto', true)}<p class="nota">Te faltan ${dinero(falta)}. ${d.libre > 0 ? `Hoy tienes ${dinero(d.libre, { redondo: true })} libres.` : 'Hoy no tienes dinero libre; aparta solo si estás seguro de no necesitarlo.'} El dinero no sale de tus cuentas: lo restamos de lo que puedes gastar.</p>`,
      alGuardar: () => {
        const n = H.leeMonto(campo('f-monto').value);
        if (!(n > 0)) return 'Escribe cuánto quieres apartar.';
        H.cambia((e) => { const m = e.metas.find((x) => x.id === meta.id); if (m) m.ahorrado += n; else e.metas.push({ ...meta, ahorrado: n }); }, n >= falta ? `¡Completaste “${meta.nombre}”!` : `Apartaste ${dinero(n)}`);
      }
    });
  };

  // ---------- Límites ----------
  F.limite = (clave = null) => {
    const e = H.estado;
    const existe = clave && e.limites[clave];
    const prom = (k) => { const h = A.habitual(e, H.sumaMeses(H.mesDe(H.hoy()), 0), H.enMes(H.mesDe(H.hoy()), 31)); return Math.round(k === 'hormigas' ? h.hormigas : h.porCat[k] || 0); };
    const nota = (k) => { const p = prom(k); return p ? `Sueles gastar ${dinero(p)} al mes. Un límite realista es bajarle poco a poco: ${dinero(Math.round(p * 0.8 / 10) * 10)}.` : 'Te avisamos cuando llegues al 80% y cuando lo pases.'; };
    const opciones = [['hormigas', 'Todas las hormigas'], ...H.SALIDAS.map((c) => [c.id, c.nombre])];
    const inicial = clave || opciones.find(([k]) => !e.limites[k])[0];
    H.abreHoja({
      titulo: existe ? 'Cambiar límite' : 'Ponerle un límite', foco: 'f-monto', guardar: 'Guardar límite',
      cuerpo: `${selector('f-clave', inicial, '¿A qué?', opciones)}${entradaMonto('f-monto', existe || '', 'Máximo al mes', true)}<p class="nota" id="f-pista">${nota(inicial)}</p>`,
      borrar: existe ? { texto: 'Quitar', hacer: () => H.cambia((x) => { delete x.limites[clave]; }, 'Límite quitado') } : null,
      listo: () => { campo('f-clave').onchange = (ev) => { campo('f-pista').textContent = nota(ev.target.value); }; },
      alGuardar: () => {
        const k = campo('f-clave').value, n = H.leeMonto(campo('f-monto').value);
        if (!(n > 0)) return 'Escribe el máximo que quieres gastar.';
        H.cambia((x) => { if (clave && clave !== k) delete x.limites[clave]; x.limites[k] = n; }, 'Límite guardado');
      }
    });
  };

  // ---------- Hormigas de un toque ----------
  F.favoritas = () => {
    const mias = new Map(H.estado.perfil.favoritas.map((f) => [f.cat, f.precio]));
    H.abreHoja({
      titulo: 'Tus hormigas de siempre',
      cuerpo: `<p class="nota">Marca las que más compras y su precio normal. Aparecen en el inicio para anotarlas con un toque.</p><ul class="limpia favs">
        ${H.SALIDAS.filter((c) => c.grupo === 'hormiga').map((c) => `<li><label for="v-${c.id}"><input type="checkbox" id="v-${c.id}" data-cat="${c.id}" ${mias.has(c.id) ? 'checked' : ''}>${icono(c.icono)}<span>${esc(c.nombre)}</span></label>
          <span class="con-signo"><i>${esc(H.simbolo())}</i><input id="p-${c.id}" inputmode="decimal" aria-label="Precio de ${esc(c.nombre)}" value="${mias.get(c.id) ?? H.sugerido(c.sugerido)}"></span></li>`).join('')}</ul>`,
      alGuardar: () => {
        const lista = [...hoja().querySelectorAll('.favs input[type=checkbox]:checked')].map((x) => ({ cat: x.dataset.cat, precio: H.leeMonto(campo(`p-${x.dataset.cat}`).value) })).filter((f) => f.precio > 0);
        if (!lista.length) return 'Marca al menos una, con su precio.';
        H.cambia((e) => { e.perfil.favoritas = lista; }, 'Hormigas actualizadas');
      }
    });
  };

  // ---------- Confirmación y ajustes ----------
  F.confirma = ({ titulo, texto, boton, icono: dibujo, hacer }) => H.abreHoja({ titulo, cuerpo: `<p>${esc(texto)}</p>`, guardar: null, borrar: { texto: boton, icono: dibujo, hacer } });

  F.ajustes = () => {
    const e = H.estado, p = e.perfil;
    const { aqui, puesta, sePuede, nombre } = H.instalar;
    const donde = H.almacenRoto ? 'Este navegador no deja guardar datos: se perderán al cerrar. Guarda una copia antes de salir.'
      : H.nube?.activa ? 'Se guarda en tu cuenta de Claude y solo tú puedes verla.'
        : puesta() ? `Se guarda solo en este ${aqui.ios ? aqui.aparato : 'dispositivo'}, y se borra si quitas la app. Guarda una copia de vez en cuando.`
          : `Se guarda solo en este navegador. Guarda una copia de vez en cuando, por si cambias de teléfono o borras sus datos.${aqui.ios && sePuede() ? ' Safari también puede borrarla si pasas varios días sin abrir la página; instalada, no.' : ''}`;
    H.abreHoja({
      titulo: 'Ajustes', guardar: 'Guardar cambios',
      cuerpo: `${sePuede() ? `<button type="button" class="boton sol-b" data-a="instala">${icono('smartphone', 20)}${nombre()}</button>` : ''}
        ${entradaTexto('f-nombre', p.nombre, '¿Cómo te llamas?', 'maxlength="40"')}
        ${selector('f-moneda', p.moneda, 'Moneda', Object.entries(H.MONEDAS).map(([k, m]) => [k, `${m.nombre} (${k})`]))}
        ${entradaMonto('f-umbral', p.umbral, 'Un gusto cuenta como hormiga si cuesta esto o menos')}
        <h3>Tu información</h3><p class="nota">${donde}</p>
        <div class="acciones"><button type="button" class="boton chico" data-a="respalda">${icono('download', 16)}Guardar copia</button>
          <button type="button" class="boton chico" data-a="copia-datos">${icono('copy', 16)}Copiar mis datos</button>
          <button type="button" class="boton chico" data-a="trae">${icono('upload', 16)}Traer mis datos</button>
          <button type="button" class="boton chico" data-a="csv">${icono('list', 16)}Guardar para Excel</button></div>
        <button type="button" class="liga peligro-t" data-a="borra-todo">Borrar todo y empezar de nuevo</button>`,
      alGuardar: () => H.cambia((x) => {
        x.perfil.nombre = campo('f-nombre').value.trim();
        x.perfil.moneda = campo('f-moneda').value;
        x.perfil.umbral = H.leeMonto(campo('f-umbral').value);
        H.usaMoneda(x.perfil.moneda);
      }, 'Ajustes guardados')
    });
  };

  // ---------- Copias de los datos ----------
  // Para pasarse a otro teléfono, o de Claude o Safari a la app instalada: con un archivo o copiando y pegando.
  F.trae = () => H.abreHoja({
    titulo: 'Traer mis datos', guardar: null,
    cuerpo: `<p>En la Hormiguita que ya usabas, entra a Ajustes y toca <b>Copiar mis datos</b> o <b>Guardar copia</b>. Luego regresa aquí.</p>
      <div class="acciones"><button type="button" class="boton rosa" id="f-pega">${icono('clipboard-paste', 18)}Pegar</button>
        <input type="file" id="f-restaura" class="oculto" accept=".json,.txt,application/json,text/plain"><label class="boton" for="f-restaura">${icono('upload', 18)}Elegir archivo</label></div>
      <label class="texto" id="caja-texto" for="f-texto" hidden><span>Mantén presionado el cuadro y elige Pegar</span><textarea id="f-texto" rows="3" autocomplete="off" spellcheck="false"></textarea></label>`,
    listo: () => {
      campo('f-restaura').onchange = async (ev) => { const a = ev.target.files[0]; if (a) revisaCopia(await a.text()); };
      campo('f-texto').oninput = (ev) => { if (ev.target.value.trim()) revisaCopia(ev.target.value); };
      campo('f-pega').onclick = async () => {
        let texto = '';
        try { texto = H.instalar.apk ? H.instalar.apk.pega() : await navigator.clipboard.readText(); } catch { /* sin permiso: se pega a mano */ }
        if (texto.trim()) return revisaCopia(texto);
        campo('caja-texto').hidden = false;
        campo('f-texto').focus();
      };
    }
  });

  const revisaCopia = (texto) => {
    let datos = null;
    try { datos = JSON.parse(texto); } catch { /* no es una copia */ }
    if (!Array.isArray(datos?.movs) || !Array.isArray(datos?.cuentas)) return H.error('Eso no es una copia de Hormiguita. Usa el archivo que termina en .json o el texto que copiaste completo.');
    const limpio = H.sanea(datos);
    const vacia = !H.estado.perfil.listo || H.estado.demo; // no hay nada propio que reemplazar
    const tiene = `Tiene ${H.plural(limpio.movs.length, 'movimiento', 'movimientos')} y ${H.plural(limpio.cuentas.length, 'cuenta', 'cuentas')}.`;
    const trae = () => {
      H.bienvenida.reinicia();
      H.cambia(() => { H.estado = { ...limpio, perfil: { ...limpio.perfil, listo: true } }; H.usaMoneda(limpio.perfil.moneda); }, vacia ? null : 'Copia restaurada');
      if (vacia) { H.ve('inicio'); H.avisa('Listo, aquí están tus datos'); H.cobraAutomaticos(); }
    };
    if (vacia) H.abreHoja({ titulo: 'Encontramos tus datos', cuerpo: `<p>${tiene}</p>`, guardar: 'Usar estos datos', alGuardar: trae });
    else F.confirma({ titulo: '¿Traer esta copia?', texto: `${tiene} Reemplaza lo que tienes ahora.`, boton: 'Reemplazar', icono: 'upload', hacer: trae });
  };

  // Primero a la antigua, que funciona dentro de Claude y en iPhone de hace años; si falla, con la función nueva.
  H.alPortapapeles = async (texto) => {
    if (H.instalar.apk) return H.instalar.apk.copia(texto);
    const antes = document.activeElement;
    const t = Object.assign(document.createElement('textarea'), { value: texto, readOnly: true, className: 'oculto' });
    t.style.cssText = 'position:fixed;top:0;left:0;white-space:pre'; // sin cortar renglones: con muchos datos es doce veces más rápido
    (hoja().open ? hoja() : document.body).append(t); // con una hoja abierta, lo de afuera no se puede seleccionar
    t.focus({ preventScroll: true });
    t.setSelectionRange(0, texto.length);
    let bien = false;
    try { bien = document.execCommand('copy'); } catch { /* ya no existe en este navegador */ }
    t.remove();
    antes?.focus({ preventScroll: true });
    if (!bien) try { await navigator.clipboard.writeText(texto); bien = true; } catch { /* sin permiso */ }
    return bien;
  };

  // Entrega un archivo. Dentro de Claude pide permiso y, si no se puede, copia el contenido.
  H.descarga = async (nombre, texto, tipo) => {
    try {
      if (globalThis.claude?.use) {
        const d = await claude.use('downloads');
        if (d) { await d.save({ filename: nombre, data: new Blob([texto], { type: tipo }) }); return H.avisa('Archivo descargado'); }
        if (!await H.alPortapapeles(texto)) throw new Error('sin portapapeles');
        return H.avisa('Aquí no se pueden descargar archivos. Copiamos el contenido: pégalo en una nota.');
      }
      if (H.instalar.apk) return H.instalar.apk.guarda(nombre, texto, tipo); // pregunta dónde, y avisa por H.instalar.guardado
      // En iPhone y iPad se abre el menú de compartir: de ahí se guarda en Archivos o se manda a otra app.
      const archivo = new File([texto], nombre, { type: tipo });
      if (H.instalar.aqui.ios && navigator.canShare?.({ files: [archivo] })) {
        try { await navigator.share({ files: [archivo] }); H.avisa('Listo, archivo guardado'); } catch (err) { if (err.name !== 'AbortError') throw err; }
        return;
      }
      const url = URL.createObjectURL(archivo);
      const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      H.avisa('Archivo descargado');
    } catch { H.avisa('No se guardó el archivo. Inténtalo otra vez.'); }
  };
})(globalThis.H ??= {});
