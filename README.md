# Hormiguita

Aplicación para controlar tus gastos y descubrir por dónde se te va el dinero. Funciona en el teléfono y en la computadora, no necesita cuenta ni conexión con tu banco, y se puede usar sin internet.

## Qué hace

- **Primera vez.** Eliges de una lista tus entradas (sueldo, ventas, beca…), tus gastos fijos (renta, luz, internet, seguros…), lo demás en que gastas, tus gastos hormiga y tus cuentas. Con eso ya te da un primer resultado.
- **Inicio.** Cuánto tienes, cuánto debes y cuánto puedes gastar al día hasta tu próxima entrada. Las hormigas que caminan cargan tus gastos chiquitos: tócalas para ver cuál es. Tus compras de siempre se anotan con un toque.
- **Movimientos.** Todo lo que entró, salió o cambió de cuenta, con búsqueda y filtros.
- **Hormigas.** Un hormiguero donde cada cámara es un tipo de gasto hormiga; a más dinero, más grande. Incluye un simulador de cuánto ahorras si le bajas y un calendario de los días que más se repiten.
- **Fijos.** Los recibos del mes pegados en un refrigerador: cuáles tocan, cuáles vencieron y cuáles ya pagaste, con sello incluido. Acepta pagos semanales, quincenales, mensuales, cada dos meses y anuales. Si el monto cambia, como la luz, te pregunta cuánto fue; si se cobra solo, como una suscripción, lo anota el día que toca. Para lo que se paga pocas veces te dice cuánto apartar al mes.
- **Fugas.** Explica cuál es el problema más grande del mes y lo dibuja como un tinaco: arrastra cada llave para cerrarla y mira cuánto dinero recuperas. También compara contra tus meses anteriores y revisa suscripciones, tarjeta de crédito, fines de semana y días de pago.
- **Cuentas.** Efectivo, débito, crédito, ahorro e inversión; metas de ahorro.

En **Ajustes** cambias la moneda, defines desde qué monto un gusto cuenta como hormiga, guardas o copias tus datos, los traes de otro equipo y los exportas para Excel.

## Instalarla en el iPhone

Se instala desde Safari, sin App Store. Queda con su ícono, a pantalla completa y funciona sin internet. Necesita iOS 15.4 o posterior.

**1. Ponla en internet (una sola vez).** La app necesita su propia dirección con HTTPS. Con GitHub Pages:

1. En el repositorio, abre *Settings → Pages*.
2. En *Source* elige *Deploy from a branch*; luego la rama donde está la app, la carpeta */ (root)* y *Save*.
3. A los pocos minutos aparece ahí mismo la dirección.

En una cuenta gratuita de GitHub el repositorio tiene que ser público. La app no contiene datos de nadie: lo que anotas se queda en tu teléfono. También sirve cualquier otro alojamiento de sitios estáticos con HTTPS.

**2. Agrégala al inicio.** Abre la dirección en Safari y toca **Instalar en mi iPhone**: la app te muestra los pasos que corresponden a tu versión de iOS. En resumen: *Compartir → Agregar a Inicio → Agregar*.

Conviene instalarla antes de empezar a anotar: el iPhone guarda por separado lo que anotas en Safari y lo que anotas en la app instalada. Si ya la usabas, copia tus datos con *Ajustes → Copiar mis datos* y en la app instalada toca *Ya la usaba: traer mis datos*.

## Instalarla en Android

**Desde el navegador (recomendado).** Abre la misma dirección en Chrome y elige *Instalar app* o *Agregar a la pantalla principal* en el menú. También aparece un botón en Ajustes cuando el navegador lo permite; en la computadora es igual.

**Con un archivo APK.** `android/construye.sh` crea uno para Android 8 o posterior, con toda la app adentro. No pide ningún permiso, ni siquiera internet, así que los cambios no le llegan solos: hay que instalar un APK nuevo encima. Guarda sus datos aparte de los del navegador.

**Solo para verla:** descarga el repositorio y abre `index.html` en el navegador de una computadora.

## Dónde quedan los datos

Se guardan en el dispositivo (`localStorage`) y no se envían a ningún servidor, así que cada equipo tiene los suyos. Si borras la app, los datos del navegador o cambias de teléfono, se pierden: guarda una copia de vez en cuando desde Ajustes. Cuando la app se abre como artefacto de Claude, `js/nube.js` los guarda además en el espacio privado de cada persona.

## Para desarrollar

HTML, CSS y JavaScript sin dependencias ni compilación.

| Archivo | Qué contiene |
| --- | --- |
| `js/catalogo.js` | Categorías, gastos fijos comunes, tipos de entrada y tipos de cuenta |
| `js/analisis.js` | Saldos, hormigas, gastos fijos y diagnóstico (funciones puras) |
| `js/datos.js` | Estado, guardado, deshacer y exportación |
| `js/vistas.js`, `js/formularios.js`, `js/bienvenida.js` | Pantallas, hojas de captura y registro inicial |
| `js/hormigas.js`, `js/graficas.js` | Dibujos y gráficas |
| `js/instalar.js` | Instalación: guía para iPhone, pantallas de arranque y aviso de versión nueva |
| `js/nube.js` | Guardado cuando corre dentro de Claude |
| `sw.js` | Uso sin conexión y actualizaciones |
| `android/` | La app para Android: un WebView con los archivos de la página adentro, y el script que crea el APK |
| `iconos/arranque/` | Pantalla de arranque para cada tamaño de iPhone, en claro y oscuro |

Los cambios llegan solos a los teléfonos: al abrir la app con internet, `sw.js` busca archivos distintos y los estrena cuando los tiene todos. No hay un número de versión que actualizar. Si agregas un archivo, súmalo a la lista de `sw.js`; las pruebas avisan si falta.

El APK se firma con una llave que **no está en el repositorio**. Android solo acepta actualizaciones firmadas con la misma: si se pierde, hay que desinstalar la app, y con ella sus datos. Los pasos están al inicio de `android/construye.sh`.

Pruebas (Node 20 o superior):

```sh
node --test pruebas/*.test.js
```

## Licencias de terceros

Iconos de [Lucide](https://lucide.dev) (ISC). Tipografías Lilita One y Figtree (SIL Open Font License), con su licencia en `fuentes/`.
