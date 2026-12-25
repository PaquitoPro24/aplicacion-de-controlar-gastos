// Pruebas de la lógica: node --test pruebas/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
for (const a of ['iconos', 'base', 'catalogo', 'analisis', 'datos', 'ejemplo']) require(`../js/${a}.js`);
const H = globalThis.H;
const A = H.analisis;

const HOY = '2026-03-20';
const estado = (cambios = {}) => {
  const e = H.estadoVacio();
  e.perfil.desde = '2026-01-01';
  e.cuentas = [
    { id: 'c', nombre: 'Cartera', tipo: 'efectivo', inicial: 1000, limite: 0 },
    { id: 't', nombre: 'Tarjeta', tipo: 'credito', inicial: 500, limite: 1000 },
    { id: 'a', nombre: 'Ahorro', tipo: 'ahorro', inicial: 200, limite: 0 }
  ];
  return Object.assign(e, cambios);
};
let n = 0;
const mov = (tipo, monto, cat, fecha, mas = {}) => ({ id: `m${++n}`, tipo, monto, cat, cuenta: 'c', destino: null, nota: '', fecha, hormiga: null, fijo: null, creado: n, ...mas });
const fijo = (mas) => ({ id: 'f', tipo: 'salida', nombre: 'Renta', cat: 'vivienda', monto: 300, frecuencia: 'mensual', dia: 25, cuenta: 'c', desde: null, omitidos: {}, ...mas });

test('lee montos escritos de distintas formas', () => {
  const casos = { '1,234.50': 1234.5, '1.234,50': 1234.5, '$ 80': 80, '80,5': 80.5, '80.5': 80.5, '1,500': 1500, '1.500': 1500, '1,234,567': 1234567, '': 0, 'abc': 0 };
  for (const [t, v] of Object.entries(casos)) assert.equal(H.leeMonto(t), v, t);
});

test('las fechas respetan meses cortos y cambios de año', () => {
  assert.equal(H.enMes('2026-02', 31), '2026-02-28');
  assert.equal(H.sumaMeses('2026-01', -1), '2025-12');
  assert.equal(H.sumaDias('2026-12-31', 1), '2027-01-01');
  assert.equal(H.esFechaValida('2026-02-30'), false);
});

test('los saldos consideran entradas, salidas, traspasos y deuda', () => {
  const e = estado({ movs: [
    mov('entrada', 500, 'sueldo', '2026-03-01'), mov('salida', 120, 'super', '2026-03-02'),
    mov('traspaso', 300, null, '2026-03-03', { destino: 't' }), mov('salida', 50, 'cafe', '2026-03-04', { cuenta: 't' })
  ] });
  assert.equal(A.saldo(e, 'c'), 1080);
  assert.equal(A.saldo(e, 't'), -250);
  const t = A.totales(e);
  assert.deepEqual([t.tienes, t.debes, t.gastable, t.guardado], [1280, 250, 1080, 200]);
});

test('reconoce hormigas por categoría, por tamaño y por decisión de la persona', () => {
  const e = estado();
  assert.equal(A.esHormiga(e, mov('salida', 400, 'cafe', HOY)), true);
  assert.equal(A.esHormiga(e, mov('salida', 90, 'restaurantes', HOY)), true);
  assert.equal(A.esHormiga(e, mov('salida', 400, 'restaurantes', HOY)), false);
  assert.equal(A.esHormiga(e, mov('salida', 90, 'super', HOY)), false);
  assert.equal(A.esHormiga(e, mov('salida', 90, 'super', HOY, { hormiga: true })), true);
  assert.equal(A.esHormiga(e, mov('salida', 55, 'cafe', HOY, { hormiga: false })), false);
  assert.equal(A.esHormiga(e, mov('salida', 90, 'suscripciones', HOY, { fijo: 'f' })), false);
});

test('los grupos del resumen siempre suman el total de salidas', () => {
  const e = H.creaEjemplo(HOY);
  for (const mes of ['2026-01', '2026-02', '2026-03']) {
    const r = A.resumen(e, mes);
    assert.ok(r.salidas > 0);
    assert.ok(Math.abs(r.salidas - A.suma(Object.values(r.grupos))) < 0.01);
    assert.ok(Math.abs(r.salidas - A.suma(Object.values(r.porCat), (c) => c.total)) < 0.01);
    assert.ok(Math.abs(r.hormigas.total - A.suma(A.porDia(e, mes), (d) => d.monto)) < 0.01);
  }
});

test('los pagos fijos quedan pendientes hasta registrarlos u omitirlos', () => {
  const e = estado({ fijos: [fijo(), fijo({ id: 'q', tipo: 'entrada', nombre: 'Sueldo', cat: 'sueldo', monto: 900, frecuencia: 'quincenal' })] });
  assert.deepEqual(A.pendientes(e, '2026-03').map((p) => p.fecha), ['2026-03-15', '2026-03-25', '2026-03-31']);
  e.movs.push(mov('entrada', 900, 'sueldo', '2026-03-14', { fijo: 'q' }));
  e.fijos[0].omitidos['2026-03'] = 1;
  assert.deepEqual(A.pendientes(e, '2026-03').map((p) => p.fecha), ['2026-03-31']);
  assert.equal(A.ocurrencias(fijo({ frecuencia: 'semanal', dia: 5 }), '2026-03').length, 4);
});

test('no pide pagos anteriores al día en que se empezó a usar', () => {
  const e = estado({ fijos: [fijo({ dia: 1 })] });
  e.perfil.desde = '2026-03-10';
  assert.equal(A.pendientes(e, '2026-03').length, 0);
  assert.equal(A.pendientes(e, '2026-04').length, 1);
});

test('lo que se puede gastar al día descuenta pagos hasta la próxima entrada', () => {
  const e = estado({ fijos: [fijo({ dia: 25 }), fijo({ id: 'q', tipo: 'entrada', nombre: 'Sueldo', monto: 900, dia: 30 })] });
  const d = A.alDia(e, HOY);
  assert.equal(d.dias, 10);
  assert.equal(d.porPagar, 300);
  assert.equal(d.tarjeta, 500);
  assert.equal(d.monto, 20); // (1000 - 300 de renta - 500 de tarjeta) / 10
  assert.equal(d.entrada, 'Sueldo');
  e.metas = [{ id: 'x', nombre: 'Meta', objetivo: 900, ahorrado: 500 }]; // 200 viven en ahorro, 300 en la cartera
  const conMeta = A.alDia(e, HOY); // quedan 400: no alcanza para liquidar la tarjeta, así que se avisa aparte
  assert.equal(conMeta.monto, 40);
  assert.equal(conMeta.tarjeta, 0);
  assert.equal(conMeta.deudaFuera, 500);
});

test('nunca sugiere gastar cuando no alcanza', () => {
  const e = estado({ fijos: [fijo({ monto: 5000 })] });
  const d = A.alDia(e, HOY);
  assert.equal(d.monto, 0);
  assert.ok(d.libre < 0);
});

test('el panorama usa lo contado al inicio y luego los registros reales', () => {
  const e = estado();
  e.perfil.estimado = { entradas: 1000, porCat: { vivienda: 400, ropa: 100 }, hormigas: { cafe: { monto: 200, veces: 4 } } };
  let p = A.panorama(e, '2026-03', HOY);
  assert.equal(p.fuente, 'estimado');
  assert.equal(p.queda, 300);
  assert.deepEqual(p.fugas.map((f) => f.clave), ['hormigas', 'ropa']);
  assert.ok(A.diagnostico(e, '2026-03', HOY).some((d) => d.id === 'hormigas'));
  for (let i = 1; i <= 5; i++) e.movs.push(mov('salida', 10, 'cafe', H.enMes('2026-03', i)));
  p = A.panorama(e, '2026-03', HOY);
  assert.equal(p.fuente, 'real');
  assert.equal(p.grupos.hormiga, 50);
});

test('el diagnóstico pone primero lo más grave', () => {
  const e = estado({ movs: [mov('entrada', 1000, 'sueldo', '2026-03-01'), ...[1, 2, 3, 4, 5].map((d) => mov('salida', 300, 'ropa', H.enMes('2026-03', d)))] });
  const d = A.diagnostico(e, '2026-03', HOY);
  assert.equal(d[0].id, 'deficit');
  assert.equal(d[0].monto, 500);
});

test('detecta una categoría que se disparó contra lo habitual al mismo día', () => {
  const movs = [];
  for (const m of ['2026-01', '2026-02']) {
    movs.push(mov('entrada', 5000, 'sueldo', H.enMes(m, 1)));
    for (const d of [2, 4, 6, 8, 10]) movs.push(mov('salida', 160, 'ropa', H.enMes(m, d)));
    movs.push(mov('salida', 3000, 'ropa', H.enMes(m, 28))); // después del corte: no debe contar
  }
  movs.push(mov('entrada', 5000, 'sueldo', '2026-03-01'));
  for (const d of [2, 4, 6, 8, 10]) movs.push(mov('salida', 320, 'ropa', H.enMes('2026-03', d)));
  const e = estado({ movs });
  const hallado = A.diagnostico(e, '2026-03', HOY).find((d) => d.id === 'sube-ropa');
  assert.ok(hallado);
  assert.equal(hallado.monto, 800);
  assert.match(hallado.titulo, /100%/);
});

test('un mes vacío no inventa problemas', () => {
  assert.deepEqual(A.diagnostico(estado(), '2026-03', HOY), []);
});

test('sanear descarta basura y conserva lo válido', () => {
  const s = H.sanea({ perfil: { moneda: 'XXX', listo: true }, cuentas: [{ id: 'c', nombre: 'A', tipo: 'nada', inicial: '20' }, null],
    movs: [mov('salida', 50, 'cafe', HOY), { tipo: 'robo', monto: 5, fecha: HOY }, { tipo: 'salida', monto: -5, fecha: HOY }, { tipo: 'salida', monto: 5, fecha: '2026-13-40' }],
    limites: { cafe: 100, inventada: 5, ropa: 0 }, metas: 'x' });
  assert.equal(s.perfil.moneda, 'MXN');
  assert.equal(s.cuentas.length, 1);
  assert.equal(s.cuentas[0].tipo, 'efectivo');
  assert.equal(s.movs.length, 1);
  assert.deepEqual(s.limites, { cafe: 100 });
  assert.deepEqual(H.sanea(null).movs, []);
});

test('sanear no altera un estado correcto', () => {
  const e = H.creaEjemplo(HOY);
  assert.deepEqual(H.sanea(JSON.parse(JSON.stringify(e))), e);
});

test('el CSV escapa comillas y neutraliza fórmulas', () => {
  const e = estado({ movs: [mov('salida', 50, 'cafe', HOY, { nota: '=SUMA(A1)' }), mov('salida', 5, 'cafe', HOY, { nota: 'dijo "hola", y ya' })] });
  const csv = H.aCSV(e);
  assert.ok(csv.includes("'=SUMA(A1)"));
  assert.ok(csv.includes('"dijo ""hola"", y ya"'));
});

test('el ejemplo funciona cualquier día del año', () => {
  for (let i = 0; i < 366; i += 5) {
    const hoy = H.sumaDias('2026-01-01', i);
    const e = H.creaEjemplo(hoy);
    assert.ok(e.movs.every((m) => m.fecha <= hoy));
    assert.ok(A.diagnostico(e, H.mesDe(hoy), hoy).length > 0, hoy);
    assert.ok(A.saldo(e, 'nomina') > 0, `${hoy} nómina ${A.saldo(e, 'nomina')}`);
    assert.ok(A.saldo(e, 'cartera') > 0, `${hoy} cartera ${A.saldo(e, 'cartera')}`);
  }
});
