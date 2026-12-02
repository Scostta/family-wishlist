// Familia de prueba para el modo local. Cubre los casos que conviene ver:
// listas largas, sin lista, con y sin detalles/enlaces, nombres largos y con tildes.
const FAMILY = [
  ['Abuela Carmen', [
    ['Bufanda de lana', 'Color granate, que abrigue', ''],
    ['Un libro de cocina', 'De recetas de siempre', 'https://www.casadellibro.com/'],
  ]],
  ['Abuelo Antonio', [
    ['Puzzle de 1000 piezas', 'De paisajes, nada de cuadros abstractos', ''],
  ]],
  ['Dani', [
    ['Zapatillas de running', 'Talla 42', 'https://www.decathlon.es/'],
    ['Funda para el móvil', 'iPhone 15, transparente', ''],
    ['Entradas para el Bernabéu', '', ''],
  ]],
  ['Lucía', [
    ['Auriculares de diadema', 'Inalámbricos, sin cable', 'https://example.com/auriculares'],
    ['Un vale para el cine', '', ''],
  ]],
  ['Marta', []],
  ['Tío Paco', [
    ['Cafetera italiana para seis tazas', 'Que sirva para inducción', 'https://example.com/cafetera'],
    ['Calcetines de montaña', 'Talla 43-46', ''],
  ]],
  ['Tía Rosa', [
    ['Una planta para el salón', 'Que no haya que regarla mucho', ''],
    ['Velas aromáticas', 'Olor a vainilla o canela', ''],
    ['Taza grande de desayuno', '', ''],
    ['Pijama de invierno', 'Talla M', ''],
    ['Agenda 2027', 'Semana vista', 'https://example.com/agenda'],
  ]],
  ['Pablo', [
    ['Juego de mesa Catan', '', 'https://example.com/catan'],
  ]],
  ['María José', [
    ['Pendientes de plata', 'Pequeños, de aro', ''],
    ['Crema de manos', '', ''],
  ]],
  ['Javi', []],
  ['Prima Alejandra de los Ríos', [
    ['Una sudadera con capucha bastante gorda para el invierno', 'Talla S, en color gris o azul marino, sin dibujos ni letras grandes', 'https://example.com/sudadera'],
  ]],
  ['Nico', [
    ['Lego Technic', 'El del coche', ''],
    ['Pelota de fútbol', '', ''],
  ]],
];

export function demoData() {
  const start = Date.UTC(2026, 10, 20, 10, 0, 0);
  const members = [];
  const wishes = [];
  FAMILY.forEach(([name, list], i) => {
    const id = crypto.randomUUID();
    members.push({ id, name, createdAt: new Date(start + i * 3600_000).toISOString() });
    list.forEach(([title, note, url], j) => {
      wishes.push({
        id: crypto.randomUUID(),
        memberId: id,
        title,
        note,
        url,
        createdAt: new Date(start + i * 3600_000 + (j + 1) * 60_000).toISOString(),
      });
    });
  });
  return { members, wishes };
}
