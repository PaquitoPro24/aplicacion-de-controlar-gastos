// Pruebas de lo que se necesita para instalarla en el teléfono y abrirla sin conexión.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
for (const a of ['iconos', 'base', 'instalar']) require(`../js/${a}.js`);
const I = globalThis.H.instalar;

const raiz = path.join(__dirname, '..');
const lee = (ruta) => fs.readFileSync(path.join(raiz, ruta), 'utf8');
const existe = (ruta) => fs.existsSync(path.join(raiz, ruta));

test('reconoce el iPhone, el navegador y las palabras que verá la persona', () => {
  const ua = (resto) => ({ userAgent: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${resto}`, maxTouchPoints: 5, language: 'es-MX' });
  const nuevo = I.reconoce(ua('Version/26.1 Mobile/15E148 Safari/604.1'));
  assert.deepEqual([nuevo.ios, nuevo.safari, nuevo.menu, nuevo.aparato, nuevo.palabras.agrega], [true, true, true, 'iPhone', 'Agregar a Inicio']);
  assert.equal(I.reconoce(ua('Version/18.1 Mobile/15E148 Safari/604.1')).menu, false);
  assert.equal(I.reconoce({ ...ua('Version/26.1 Mobile/15E148 Safari/604.1'), language: 'es-ES' }).palabras.agrega, 'Añadir a pantalla de inicio');
  assert.equal(I.reconoce({ ...ua('Version/26.1 Mobile/15E148 Safari/604.1'), language: 'en-US' }).palabras.agrega, 'Add to Home Screen');
  for (const otro of ['CriOS/140.0.0.0 Mobile/15E148 Safari/604.1', 'FxiOS/140.0 Mobile/15E148 Safari/605.1.15', 'Version/18.0 EdgiOS/140.0 Mobile/15E148 Safari/605.1.15', 'Version/18.0 Mobile/15E148 DuckDuckGo/7 Safari/605.1.15', 'Mobile/21F90 Instagram 334.0']) {
    assert.deepEqual([I.reconoce(ua(otro)).ios, I.reconoce(ua(otro)).safari], [true, false], otro);
  }
});

test('distingue un iPad de una Mac y no confunde otros equipos con un iPhone', () => {
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';
  const iPad = I.reconoce({ userAgent: mac, maxTouchPoints: 5 });
  assert.deepEqual([iPad.ios, iPad.aparato, iPad.menu], [true, 'iPad', false]);
  assert.equal(I.reconoce({ userAgent: mac, maxTouchPoints: 0 }).ios, false);
  assert.equal(I.reconoce({ userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', maxTouchPoints: 5 }).ios, false);
});

test('sin conexión quedan guardados todos los archivos que usa la página', () => {
  const guardados = new Set([...lee('sw.js').matchAll(/^ {2}'.*$/gm)].flatMap(([l]) => [...l.matchAll(/'([^']+)'/g)].map((m) => m[1])));
  const html = lee('index.html');
  const usados = [...html.matchAll(/<(?:script|link)[^>]*?(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
  usados.push(...[...lee('css/app.css').matchAll(/url\(\.\.\/([^)]+)\)/g)].map((m) => m[1]));
  assert.ok(usados.length > 15);
  for (const u of usados) assert.ok(guardados.has(u), `falta en ARCHIVOS de sw.js: ${u}`);
  for (const g of guardados) assert.ok(g === './' || existe(g), `sw.js pide un archivo que no existe: ${g}`);
});

test('las pantallas de arranque miden justo lo que pide cada iPhone', () => {
  for (const clave of I.PANTALLAS) {
    const [ancho, alto, escala] = clave.split('x').map(Number);
    for (const modo of ['claro', 'oscuro']) {
      const png = fs.readFileSync(path.join(raiz, `iconos/arranque/${clave}-${modo}.png`));
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [ancho * escala, alto * escala], `${clave}-${modo}`);
    }
  }
});

test('la página y la app para Android se llaman por los mismos nombres', () => {
  const java = lee('android/java/io/github/paquitopro24/hormiguita/Principal.java');
  const js = ['instalar', 'app', 'formularios'].map((a) => lee(`js/${a}.js`)).join('\n');
  const ofrece = [...java.matchAll(/@JavascriptInterface public \w+ (\w+)\(/g)].map((m) => m[1]).sort();
  const pide = [...new Set([...js.matchAll(/\bapk\??\.(\w+)\(/g)].map((m) => m[1]))].sort();
  assert.deepEqual(pide, ofrece);
  for (const f of ['margenes', 'guardado']) assert.equal(typeof I[f], 'function', f);
  assert.match(js, /H\.regresa = /);
  // El color de fondo mientras abre es el mismo que pinta la página.
  const [, claro, oscuro] = /--sol: var\(--claro, (#\w+)\) var\(--oscuro, (#\w+)\)/.exec(lee('css/app.css'));
  assert.ok(lee('android/res/values/colors.xml').includes(claro) && lee('android/res/values-night/colors.xml').includes(oscuro));
});
