/* Guardado en la cuenta de Claude, solo cuando la app se abre como artefacto en claude.ai.
   Fuera de ahí este archivo no hace nada y los datos viven en el dispositivo.
   Cada persona escribe en su espacio privado: un documento "base" y uno por mes de movimientos. */
(function (H) {
  'use strict';
  const N = H.nube = { activa: false, buscando: false, espera: false, avisa: () => {}, inicia: () => {} };
  if (!globalThis.claude?.use) return;

  // Texto con las llaves en orden, para comparar sin importar cómo las devuelva el servidor.
  const canon = (v) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x)
    ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
  N.canon = canon;

  N.partes = (e) => {
    if (e.demo) return null; // el ejemplo nunca se sube
    if (!e.perfil.listo) return {};
    const { movs, ...base } = e;
    const p = { base };
    for (const m of movs) (p[`m-${H.mesDe(m.fecha)}`] ??= { movs: [] }).movs.push(m);
    return p;
  };
  const junta = (docs) => ({ ...docs.get('base'), movs: [...docs].flatMap(([id, d]) => (id.startsWith('m-') && Array.isArray(d.movs) ? d.movs : [])) });

  let col = null, leido = false, subiendo = false, espera = null, perdido = false, tocado = false;
  const remoto = new Map(); // último contenido conocido de cada documento

  const terminaBusqueda = () => { N.buscando = false; document.getElementById('buscando')?.remove(); };
  // Ya se sabe qué hay guardado (o que no se puede consultar): toca anotar los cobros automáticos.
  const alCorriente = () => { N.espera = false; H.cobraAutomaticos(); };
  const sinNube = () => { terminaBusqueda(); alCorriente(); };
  const ocupado = () => subiendo || espera !== null;

  const recibe = (snap) => {
    if (snap.metadata.fromCache) return;
    if (snap.metadata.hasPendingWrites || (leido && ocupado())) { perdido = true; return; }
    const docs = new Map(snap.docs.map((d) => [d.id, d.data()]));
    const primera = !leido;
    leido = true;
    terminaBusqueda();
    const cambio = docs.size !== remoto.size || [...docs].some(([id, d]) => canon(d) !== remoto.get(id));
    remoto.clear();
    for (const [id, d] of docs) remoto.set(id, canon(d));
    if (!docs.has('base')) { if (primera) { N.avisa(); alCorriente(); } return; } // nada guardado todavía: sube lo de aquí
    if (!cambio) return;
    const nuevo = H.sanea(junta(docs));
    if (primera && tocado && !H.estado.demo) {
      // Se anotó algo antes de que contestara el servidor: se conserva junto con lo guardado.
      const ids = new Set(nuevo.movs.map((m) => m.id));
      const cuentas = new Set(nuevo.cuentas.map((c) => c.id));
      nuevo.movs.push(...H.estado.movs.filter((m) => !ids.has(m.id) && cuentas.has(m.cuenta)));
      N.avisa();
    }
    H.estado = nuevo;
    H.usaMoneda(nuevo.perfil.moneda);
    H.guardaAqui();
    H.pinta();
    alCorriente();
  };

  const sube = async () => {
    espera = null;
    if (!leido || subiendo) return;
    subiendo = true;
    try {
      let quedan = true;
      while (quedan) {
        quedan = false;
        const partes = N.partes(H.estado);
        if (!partes) break;
        for (const [id, d] of Object.entries(partes)) {
          const texto = canon(d);
          if (remoto.get(id) === texto) continue;
          await col.doc(id).set(JSON.parse(texto));
          remoto.set(id, texto);
          quedan = true; // vuelve a revisar: pudo cambiar algo mientras se guardaba
        }
        for (const id of [...remoto.keys()]) if (!(id in partes)) { await col.doc(id).delete(); remoto.delete(id); quedan = true; }
      }
      N.activa = true;
    } catch (err) {
      if (err?.code === 'unavailable' || err?.code === 'resource_exhausted') espera = setTimeout(sube, 8000 + Math.random() * 4000);
      else { N.activa = false; H.avisa('No se pudo guardar en tu cuenta. Tus datos siguen en este dispositivo.'); }
    } finally { subiendo = false; }
    if (perdido && !ocupado()) { perdido = false; try { recibe(await col.get()); } catch { /* llegará con el siguiente aviso */ } }
  };

  N.avisa = () => {
    tocado = true;
    if (!col) return;
    clearTimeout(espera);
    espera = setTimeout(sube, 700);
  };

  N.inicia = async () => {
    N.buscando = !H.estado.perfil.listo;
    N.espera = true;
    setTimeout(terminaBusqueda, 10000);
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const id = db && user ? await user.id() : null;
      if (!id) return sinNube();
      col = db.collection(`data/users/${id}`);
      col.onSnapshot((s) => { N.activa = N.activa || !s.metadata.fromCache; recibe(s); }, () => { N.activa = false; sinNube(); });
    } catch { sinNube(); }
  };
})(globalThis.H ??= {});
