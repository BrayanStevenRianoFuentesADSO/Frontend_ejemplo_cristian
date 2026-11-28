// Demostración visual opcional. Nunca llama al backend ni guarda datos.
// Se activa únicamente con ?demo=cliente o ?demo=admin.
const categories = [
  { id: 1, nombre: 'Espacio de trabajo' }, { id: 2, nombre: 'Tecnología' },
  { id: 3, nombre: 'Esenciales' }, { id: 4, nombre: 'Papelería' },
];
const products = [
  { id: 1, nombre: 'Lámpara de escritorio', precio: 189000, categoriaId: 1, categoriaNombre: categories[0].nombre },
  { id: 2, nombre: 'Teclado inalámbrico', precio: 245000, categoriaId: 2, categoriaNombre: categories[1].nombre },
  { id: 3, nombre: 'Cuaderno de ideas', precio: 42000, categoriaId: 4, categoriaNombre: categories[3].nombre },
  { id: 4, nombre: 'Audífonos de estudio', precio: 329000, categoriaId: 2, categoriaNombre: categories[1].nombre },
  { id: 5, nombre: 'Botella térmica', precio: 89000, categoriaId: 3, categoriaNombre: categories[2].nombre },
  { id: 6, nombre: 'Organizador modular', precio: 76000, categoriaId: 1, categoriaNombre: categories[0].nombre },
];
const orders = [
  { id: 108, cliente: 'Valentina', subtotal: 287000, descuento: 28700, total: 258300,
    detalles: [{ id: 1, productoId: 2, productoNombre: products[1].nombre, cantidad: 1, precioUnitario: 245000, importe: 245000 }, { id: 2, productoId: 3, productoNombre: products[2].nombre, cantidad: 1, precioUnitario: 42000, importe: 42000 }] },
  { id: 107, cliente: 'Valentina', subtotal: 189000, descuento: 0, total: 189000,
    detalles: [{ id: 3, productoId: 1, productoNombre: products[0].nombre, cantidad: 1, precioUnitario: 189000, importe: 189000 }] },
  { id: 106, cliente: 'Valentina', subtotal: 178000, descuento: 0, total: 178000,
    detalles: [{ id: 4, productoId: 5, productoNombre: products[4].nombre, cantidad: 2, precioUnitario: 89000, importe: 178000 }] },
];
const copy = value => structuredClone(value);
const noWrite = async () => { throw new Error('Estás en una demostración de solo lectura. Inicia sesión en la API para guardar datos reales.'); };
export const demoApi = {
  auth: { register: noWrite, login: noWrite },
  categories: { list: async () => copy(categories), get: async id => copy(categories.find(c => c.id === Number(id))), create: noWrite },
  products: { list: async () => copy(products), get: async id => copy(products.find(p => p.id === Number(id))), byCategory: async id => copy(products.filter(p => p.categoriaId === Number(id))), create: noWrite },
  orders: { list: async () => copy(orders), mine: async () => copy(orders), get: async id => { const order = orders.find(o => o.id === Number(id)); if (!order) throw new Error('No encontramos ese pedido en la demostración.'); return copy(order); }, create: noWrite },
};
