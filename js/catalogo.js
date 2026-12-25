/* Catálogo: las opciones que la persona elige para entradas, salidas y cuentas. */
(function (H) {
  'use strict';

  // grupo: 'necesidad' (lo de cajón), 'gusto' (lo que disfrutas), 'hormiga' (lo chiquito que se repite)
  // fijo: se paga cada cierto tiempo; se elige aparte, en los gastos fijos
  // sugerido: precio de una compra típica, en pesos mexicanos
  H.SALIDAS = [
    { id: 'vivienda', nombre: 'Renta o hipoteca', corto: 'Casa', icono: 'house', grupo: 'necesidad', fijo: true, dia: 1 },
    { id: 'super', nombre: 'Súper y despensa', corto: 'Súper', icono: 'shopping-cart', grupo: 'necesidad' },
    { id: 'servicios', nombre: 'Luz, agua y gas', corto: 'Servicios', icono: 'zap', grupo: 'necesidad', fijo: true, dia: 10 },
    { id: 'internet', nombre: 'Internet y celular', corto: 'Internet', icono: 'wifi', grupo: 'necesidad', fijo: true, dia: 12 },
    { id: 'transporte', nombre: 'Transporte y gasolina', corto: 'Transporte', icono: 'bus', grupo: 'necesidad' },
    { id: 'salud', nombre: 'Salud', corto: 'Salud', icono: 'heart-pulse', grupo: 'necesidad' },
    { id: 'educacion', nombre: 'Escuela y cursos', corto: 'Escuela', icono: 'book-open', grupo: 'necesidad', fijo: true, dia: 5 },
    { id: 'familia', nombre: 'Hijos y familia', corto: 'Familia', icono: 'baby', grupo: 'necesidad' },
    { id: 'mascotas', nombre: 'Mascotas', corto: 'Mascotas', icono: 'paw-print', grupo: 'necesidad' },
    { id: 'seguros', nombre: 'Seguros e impuestos', corto: 'Seguros', icono: 'shield-check', grupo: 'necesidad', fijo: true, dia: 1 },
    { id: 'deudas', nombre: 'Deudas y créditos', corto: 'Deudas', icono: 'landmark', grupo: 'necesidad', fijo: true, dia: 15 },
    { id: 'otros', nombre: 'Otros gastos', corto: 'Otros', icono: 'ellipsis', grupo: 'gusto' },

    { id: 'restaurantes', nombre: 'Restaurantes', corto: 'Restaurantes', icono: 'utensils', grupo: 'gusto' },
    { id: 'domicilio', nombre: 'Comida a domicilio', corto: 'A domicilio', icono: 'bike', grupo: 'gusto' },
    { id: 'suscripciones', nombre: 'Suscripciones', corto: 'Suscripciones', icono: 'tv', grupo: 'gusto', fijo: true, dia: 8 },
    { id: 'diversion', nombre: 'Salidas y fiestas', corto: 'Salidas', icono: 'party-popper', grupo: 'gusto' },
    { id: 'ropa', nombre: 'Ropa y zapatos', corto: 'Ropa', icono: 'shirt', grupo: 'gusto' },
    { id: 'compras', nombre: 'Compras en línea', corto: 'En línea', icono: 'package', grupo: 'gusto' },
    { id: 'belleza', nombre: 'Cuidado personal', corto: 'Cuidado', icono: 'scissors', grupo: 'gusto' },
    { id: 'regalos', nombre: 'Regalos', corto: 'Regalos', icono: 'gift', grupo: 'gusto' },
    { id: 'viajes', nombre: 'Viajes', corto: 'Viajes', icono: 'plane', grupo: 'gusto' },

    { id: 'cafe', nombre: 'Café para llevar', corto: 'Café', icono: 'coffee', grupo: 'hormiga', sugerido: 55 },
    { id: 'antojos', nombre: 'Antojos y botanas', corto: 'Antojos', icono: 'cookie', grupo: 'hormiga', sugerido: 35 },
    { id: 'refrescos', nombre: 'Refrescos y agua', corto: 'Refrescos', icono: 'cup-soda', grupo: 'hormiga', sugerido: 22 },
    { id: 'taxis', nombre: 'Viajes por app', corto: 'Viajes por app', icono: 'car-taxi-front', grupo: 'hormiga', sugerido: 85 },
    { id: 'juegos', nombre: 'Apps y juegos', corto: 'Apps', icono: 'gamepad-2', grupo: 'hormiga', sugerido: 79 },
    { id: 'cigarros', nombre: 'Cigarros y vapes', corto: 'Cigarros', icono: 'cigarette', grupo: 'hormiga', sugerido: 85 },
    { id: 'comisiones', nombre: 'Comisiones del banco', corto: 'Comisiones', icono: 'receipt', grupo: 'hormiga', sugerido: 35 },
    { id: 'propinas', nombre: 'Propinas y envíos', corto: 'Envíos', icono: 'hand-heart', grupo: 'hormiga', sugerido: 40 }
  ];

  H.ENTRADAS = [
    { id: 'sueldo', nombre: 'Sueldo', icono: 'briefcase', frecuencia: 'quincenal' },
    { id: 'freelance', nombre: 'Trabajos por mi cuenta', icono: 'laptop', frecuencia: 'varia' },
    { id: 'negocio', nombre: 'Mi negocio', icono: 'store', frecuencia: 'semanal' },
    { id: 'ventas', nombre: 'Ventas', icono: 'tag', frecuencia: 'varia' },
    { id: 'propinas_in', nombre: 'Propinas y comisiones', icono: 'hand-coins', frecuencia: 'varia' },
    { id: 'apoyo', nombre: 'Apoyo de mi familia', icono: 'users', frecuencia: 'mensual' },
    { id: 'beca', nombre: 'Beca', icono: 'graduation-cap', frecuencia: 'mensual' },
    { id: 'remesas', nombre: 'Remesas', icono: 'send', frecuencia: 'mensual' },
    { id: 'rentas', nombre: 'Rento una propiedad', icono: 'key-round', frecuencia: 'mensual' },
    { id: 'pension', nombre: 'Pensión', icono: 'landmark', frecuencia: 'mensual' },
    { id: 'intereses', nombre: 'Intereses e inversiones', icono: 'trending-up', frecuencia: 'varia' },
    { id: 'otras_in', nombre: 'Otra entrada', icono: 'circle-plus', frecuencia: 'varia' }
  ];

  H.TIPOS_CUENTA = {
    efectivo: { nombre: 'Efectivo', icono: 'banknote', gastable: true },
    debito: { nombre: 'Tarjeta de débito', icono: 'credit-card', gastable: true },
    digital: { nombre: 'Cartera digital', icono: 'smartphone', gastable: true },
    credito: { nombre: 'Tarjeta de crédito', icono: 'wallet-cards', deuda: true },
    ahorro: { nombre: 'Ahorro', icono: 'piggy-bank' },
    inversion: { nombre: 'Inversión', icono: 'trending-up' }
  };

  H.FRECUENCIAS = { mensual: 'Cada mes', quincenal: 'Cada quincena', semanal: 'Cada semana', bimestral: 'Cada dos meses', anual: 'Cada año' };

  // Gastos fijos comunes para agregar con un toque.
  // varia: el monto cambia en cada recibo. auto: se cobra solo a la tarjeta.
  H.FIJOS_COMUNES = [
    { id: 'renta', nombre: 'Renta', cat: 'vivienda', icono: 'house', frecuencia: 'mensual', dia: 1 },
    { id: 'luz', nombre: 'Luz', cat: 'servicios', icono: 'zap', frecuencia: 'bimestral', dia: 10, varia: true },
    { id: 'agua', nombre: 'Agua', cat: 'servicios', icono: 'droplets', frecuencia: 'bimestral', dia: 10, varia: true },
    { id: 'gas', nombre: 'Gas', cat: 'servicios', icono: 'flame', frecuencia: 'mensual', dia: 10, varia: true },
    { id: 'internet', nombre: 'Internet', cat: 'internet', icono: 'wifi', frecuencia: 'mensual', dia: 12 },
    { id: 'celular', nombre: 'Celular', cat: 'internet', icono: 'smartphone', frecuencia: 'mensual', dia: 5 },
    { id: 'series', nombre: 'Películas y series', cat: 'suscripciones', icono: 'tv', frecuencia: 'mensual', dia: 8, auto: true },
    { id: 'musica', nombre: 'Música', cat: 'suscripciones', icono: 'music', frecuencia: 'mensual', dia: 8, auto: true },
    { id: 'gimnasio', nombre: 'Gimnasio', cat: 'suscripciones', icono: 'dumbbell', frecuencia: 'mensual', dia: 1 },
    { id: 'escuela', nombre: 'Escuela', cat: 'educacion', icono: 'book-open', frecuencia: 'mensual', dia: 5 },
    { id: 'credito', nombre: 'Crédito o préstamo', cat: 'deudas', icono: 'landmark', frecuencia: 'mensual', dia: 15 },
    { id: 'seguro', nombre: 'Seguro', cat: 'seguros', icono: 'shield-check', frecuencia: 'anual', dia: 1 },
    { id: 'impuestos', nombre: 'Impuestos de casa o auto', cat: 'seguros', icono: 'receipt', frecuencia: 'anual', dia: 15 },
    { id: 'apoyo', nombre: 'Apoyo a mi familia', cat: 'familia', icono: 'users', frecuencia: 'quincenal', dia: 15 }
  ];
  H.GRUPOS = { necesidad: 'Necesario', gusto: 'Gustos', hormiga: 'Hormigas' };

  const indice = new Map([...H.SALIDAS, ...H.ENTRADAS].map((c) => [c.id, c]));
  const DESCONOCIDA = { id: 'otros', nombre: 'Otros gastos', corto: 'Otros', icono: 'ellipsis', grupo: 'gusto' };
  H.cat = (id) => indice.get(id) || DESCONOCIDA;
  H.corto = (id) => H.cat(id).corto || H.cat(id).nombre;
})(globalThis.H ??= {});
