// Catálogo único de productos: lo usan el carrito y la pantalla de Delivery.
// Para agregar un medicamento nuevo basta con sumarlo a esta lista.
export const PRODUCTOS = [
    { id: 'panadol-forte-500', nombre: 'Panadol Forte 500 mg', presentacion: 'Caja de 20 tabletas', precio: 4.20, tipo: 'libre', img: 'img/panadol.png', stock: true },
    { id: 'ibuprofeno-400', nombre: 'Ibuprofeno 400 mg', presentacion: 'Caja de 10 tabletas', precio: 3.50, tipo: 'libre', img: 'img/Ibuprofeno.png', stock: true },
    { id: 'amoxicilina-500', nombre: 'Amoxicilina 500 mg', presentacion: 'Caja de 10 tabletas', precio: 15.20, tipo: 'receta', img: 'img/amoxicilina.png', stock: true },
    { id: 'losartan-50', nombre: 'Losartán Potásico 50 mg', presentacion: 'Caja de 30 tabletas', precio: 12.00, tipo: 'receta', img: 'img/LosartanPotasico.jpg', stock: false }
];

export const buscarProducto = (id) => PRODUCTOS.find((p) => p.id === id) || null;
