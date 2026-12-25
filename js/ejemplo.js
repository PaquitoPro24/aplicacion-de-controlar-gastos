/* Datos de ejemplo: cinco meses de una persona inventada, siempre relativos al día de hoy. */
(function (H) {
  'use strict';

  H.creaEjemplo = (hoy = H.hoy()) => {
    // Azar con semilla: el ejemplo sale igual cada vez.
    let s = 20260;
    const azar = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const entre = (a, b, paso = 1) => Math.round((a + azar() * (b - a)) / paso) * paso;
    const uno = (l) => l[Math.floor(azar() * l.length)];

    const mes = H.mesDe(hoy);
    const desde = H.enMes(H.sumaMeses(mes, -4), 1);
    const e = H.estadoVacio();
    e.demo = true;
    e.perfil = {
      nombre: 'Dani', moneda: 'MXN', umbral: 150, desde, listo: true,
      favoritas: [{ cat: 'cafe', precio: 58 }, { cat: 'antojos', precio: 32 }, { cat: 'refrescos', precio: 22 }, { cat: 'taxis', precio: 85 }, { cat: 'propinas', precio: 40 }],
      estimado: {
        entradas: 21500,
        porCat: { vivienda: 6200, super: 2800, servicios: 730, internet: 798, transporte: 900, domicilio: 1500, restaurantes: 1200, suscripciones: 647, diversion: 900 },
        hormigas: { cafe: { monto: 1000, veces: 17 }, antojos: { monto: 520, veces: 16 }, taxis: { monto: 680, veces: 8 }, refrescos: { monto: 260, veces: 12 } }
      }
    };
    e.cuentas = [
      { id: 'nomina', nombre: 'Nómina', tipo: 'debito', inicial: 5200, limite: 0 },
      { id: 'cartera', nombre: 'Cartera', tipo: 'efectivo', inicial: 900, limite: 0 },
      { id: 'credito', nombre: 'Tarjeta de crédito', tipo: 'credito', inicial: 2400, limite: 18000 },
      { id: 'alcancia', nombre: 'Alcancía', tipo: 'ahorro', inicial: 7500, limite: 0 }
    ];
    const enMeses = (n) => Number(H.sumaMeses(mes, n).slice(5, 7));
    const fijo = (id, tipo, nombre, cat, monto, frecuencia, dia, mas = {}) => H.nuevoFijo({ id, tipo, nombre, cat, monto, frecuencia, dia, cuenta: 'nomina', desde, ancla: enMeses(0), ...mas });
    e.fijos = [
      fijo('f-sueldo', 'entrada', 'Sueldo', 'sueldo', 9500, 'quincenal', 15),
      fijo('f-renta', 'salida', 'Renta', 'vivienda', 6200, 'mensual', 1),
      fijo('f-luz', 'salida', 'Luz', 'servicios', 740, 'bimestral', 10, { varia: true }),
      fijo('f-gas', 'salida', 'Gas', 'servicios', 360, 'mensual', 14, { varia: true, icono: 'flame' }),
      fijo('f-net', 'salida', 'Internet', 'internet', 549, 'mensual', 12),
      fijo('f-cel', 'salida', 'Celular', 'internet', 249, 'mensual', 28, { icono: 'smartphone' }),
      fijo('f-peli', 'salida', 'Películas', 'suscripciones', 219, 'mensual', 6, { cuenta: 'credito', auto: desde }),
      fijo('f-musica', 'salida', 'Música', 'suscripciones', 129, 'mensual', 9, { cuenta: 'credito', auto: desde, icono: 'music' }),
      fijo('f-gym', 'salida', 'Gimnasio', 'suscripciones', 299, 'mensual', 20, { cuenta: 'credito', icono: 'dumbbell' }),
      fijo('f-seguro', 'salida', 'Seguro del auto', 'seguros', 6800, 'anual', 14, { ancla: enMeses(2) })
    ];
    e.metas = [
      { id: 'm-playa', nombre: 'Viaje a la playa', objetivo: 12000, ahorrado: 4300, fijo: null },
      { id: 'm-fondo', nombre: 'Fondo de emergencia', objetivo: 30000, ahorrado: 3200, fijo: null }
    ];
    e.limites = { restaurantes: 1400, hormigas: 1800 };

    let orden = 0;
    const pon = (fecha, datos) => { if (fecha <= hoy) e.movs.push(H.nuevoMov({ id: `ej-${++orden}`, fecha, cuenta: 'nomina', creado: orden, ...datos })); };
    const notas = {
      cafe: ['Café camino al trabajo', 'Capuchino', 'Café con Ana', ''], antojos: ['Papitas', 'Pan dulce', 'Chocolate', 'Elote', ''],
      refrescos: ['Agua', 'Refresco', ''], taxis: ['Llegaba tarde', 'Regreso de noche', ''], domicilio: ['Cena', 'Hamburguesas', 'Sushi', 'Pizza'],
      restaurantes: ['Comida con el equipo', 'Desayuno', 'Tacos'], diversion: ['Cine', 'Cumpleaños de Luis', 'Bar'], super: ['Despensa', 'Fruta y verdura', 'Lo que faltaba']
    };

    for (let n = -4; n <= 0; n++) {
      const m = H.sumaMeses(mes, n);
      const intenso = n === 0;
      for (const f of e.fijos) for (const fecha of H.analisis.ocurrencias(f, m)) {
        // Lo que cae hoy y el gimnasio de este mes quedan pendientes, para que haya algo por confirmar.
        if (fecha < hoy && !(n === 0 && f.id === 'f-gym')) pon(fecha, { tipo: f.tipo, monto: f.monto, cat: f.cat, cuenta: f.cuenta, nota: f.nombre, fijo: f.id, fijoMes: m });
      }
      if (n !== -1) pon(H.enMes(m, 18), { tipo: 'entrada', monto: entre(1800, 3200, 50), cat: 'freelance', nota: 'Diseño de logo' });
      pon(H.enMes(m, 16), { tipo: 'traspaso', monto: 800, cat: null, destino: 'alcancia', nota: 'Ahorro de la quincena' });
      pon(H.enMes(m, 17), { tipo: 'traspaso', monto: n === 0 ? 1500 : 2600, cat: null, destino: 'credito', nota: 'Pago de la tarjeta' });
      pon(H.enMes(m, 2), { tipo: 'traspaso', monto: 1500, cat: null, destino: 'cartera', nota: 'Cajero' });

      for (let d = 1; d <= H.diasDelMes(m); d++) {
        const fecha = H.enMes(m, d);
        const sem = H.diaSemana(fecha);
        const finde = sem === 0 || sem === 6;
        const cobrado = [15, 16, 17, 30, 31, 1].includes(d);
        const cae = (prob) => azar() < prob;
        const gasto = (cat, monto, cuenta = 'nomina') => pon(fecha, { cat, monto, cuenta, nota: uno(notas[cat] || ['']) });

        if (!finde && cae(intenso ? 0.72 : 0.55)) gasto('cafe', entre(48, 72));
        if (cae(0.4)) gasto('antojos', entre(18, 48), 'cartera');
        if (cae(0.3)) gasto('refrescos', entre(15, 28), 'cartera');
        if (cae(sem === 5 || finde ? 0.35 : 0.14)) gasto('taxis', entre(62, 125), 'credito');
        if (cae(finde || cobrado ? 0.42 : intenso ? 0.24 : 0.1)) gasto('domicilio', entre(165, intenso ? 420 : 290, 5), 'credito');
        if (cae(finde ? 0.3 : 0.06)) gasto('restaurantes', entre(170, 420, 10));
        if (cae(finde ? 0.16 : 0.02)) gasto('diversion', entre(180, 450, 10));
        if (sem === 0) gasto('super', entre(480, 760, 5));
        if (sem === 1) gasto('transporte', entre(150, 240, 10), 'cartera');
        if (d === 22) gasto('ropa', entre(350, 780, 10), 'credito');
        if (d === 11 && n % 2) gasto('salud', entre(280, 620, 10));
      }
    }
    return e;
  };
})(globalThis.H ??= {});
