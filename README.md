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

En **Ajustes** cambias la moneda, defines desde qué monto un gusto cuenta como hormiga, descargas una copia de tus datos, la restauras o la exportas para Excel.

## Cómo abrirla

**Sin instalar nada:** descarga el repositorio y abre `index.html` en el navegador.

**Como aplicación en el teléfono:** publica la carpeta en cualquier alojamiento de sitios estáticos con HTTPS (por ejemplo, GitHub Pages: *Settings → Pages → Deploy from a branch*). Abre la dirección en el teléfono y elige *Agregar a pantalla de inicio*. Desde ahí también abre sin conexión.

## Dónde quedan los datos

Se guardan en el navegador del dispositivo (`localStorage`) y no se envían a ningún servidor. Si borras los datos del navegador o cambias de equipo se pierden, así que conviene descargar una copia desde Ajustes. Cuando la app se abre como artefacto de Claude, `js/nube.js` los guarda además en el espacio privado de cada persona.

## Para desarrollar

HTML, CSS y JavaScript sin dependencias ni compilación.

| Archivo | Qué contiene |
| --- | --- |
| `js/catalogo.js` | Categorías, gastos fijos comunes, tipos de entrada y tipos de cuenta |
| `js/analisis.js` | Saldos, hormigas, gastos fijos y diagnóstico (funciones puras) |
| `js/datos.js` | Estado, guardado, deshacer y exportación |
| `js/vistas.js`, `js/formularios.js`, `js/bienvenida.js` | Pantallas, hojas de captura y registro inicial |
| `js/hormigas.js`, `js/graficas.js` | Dibujos y gráficas |
| `js/nube.js` | Guardado cuando corre dentro de Claude |
| `sw.js` | Uso sin conexión |

Pruebas de la lógica (Node 20 o superior):

```sh
node --test pruebas/*.test.js
```

## Licencias de terceros

Iconos de [Lucide](https://lucide.dev) (ISC). Tipografías Lilita One y Figtree (SIL Open Font License), con su licencia en `fuentes/`.
