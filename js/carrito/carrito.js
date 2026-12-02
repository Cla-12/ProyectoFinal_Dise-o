// Carrito de compras compartido por todas las páginas públicas.
// Guarda solo { id, cantidad }: nombres y precios se leen siempre de productos.js.
import { buscarProducto } from '../catalogo/productos.js';

const CLAVE = 'farmasalud_carrito';
const MAX_POR_PRODUCTO = 10;
const EVENTO = 'carrito:cambio';

const redondear = (v) => Math.round(v * 100) / 100;
export const formatearPrecio = (v) => new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(v);

/* ---------- Estado ---------- */
function leer() {
    try {
        const datos = JSON.parse(localStorage.getItem(CLAVE));
        if (!Array.isArray(datos)) return [];
        return datos
            .filter((i) => i && buscarProducto(i.id)?.stock && Number.isInteger(i.cantidad) && i.cantidad > 0)
            .map((i) => ({ id: i.id, cantidad: Math.min(i.cantidad, MAX_POR_PRODUCTO) }));
    } catch {
        return [];
    }
}
function guardar(items) {
    try { localStorage.setItem(CLAVE, JSON.stringify(items)); } catch { /* sin almacenamiento */ }
    window.dispatchEvent(new CustomEvent(EVENTO));
}

export const alCambiar = (fn) => {
    window.addEventListener(EVENTO, fn);
    window.addEventListener('storage', (e) => { if (e.key === CLAVE) fn(); }); // otras pestañas
};

export const obtenerItems = () => leer().map((i) => ({ producto: buscarProducto(i.id), cantidad: i.cantidad }));
export const cantidadDe = (id) => leer().find((i) => i.id === id)?.cantidad ?? 0;
export const totalUnidades = () => leer().reduce((s, i) => s + i.cantidad, 0);
export const subtotal = () => redondear(obtenerItems().reduce((s, i) => s + i.producto.precio * i.cantidad, 0));
export const hayReceta = () => obtenerItems().some((i) => i.producto.tipo === 'receta');
export const textoPedido = () => obtenerItems().map((i) => `${i.cantidad} x ${i.producto.nombre}`).join('; ');

export function fijarCantidad(id, cantidad) {
    const producto = buscarProducto(id);
    if (!producto || !producto.stock) return false;
    const items = leer().filter((i) => i.id !== id);
    const c = Math.max(0, Math.min(MAX_POR_PRODUCTO, cantidad));
    if (c > 0) items.push({ id, cantidad: c });
    guardar(items);
    return true;
}
export function agregar(id) {
    const ok = fijarCantidad(id, cantidadDe(id) + 1);
    if (ok) avisar(`${buscarProducto(id).nombre} agregado al carrito`);
    return ok;
}
export const quitar = (id) => fijarCantidad(id, 0);
export const vaciar = () => guardar([]);

/* ---------- Interfaz: botón en la cabecera + panel lateral ---------- */
let panel, fondo, lista, vacio, pie, contador, totalTxt, boton, aviso, temporizador;

const el = (tag, clase, texto) => {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== undefined) n.textContent = texto;
    return n;
};

function avisar(texto) {
    if (!aviso || panel.classList.contains('abierto')) return; // con el panel abierto ya se ve el cambio
    aviso.textContent = texto;
    aviso.classList.add('visible');
    clearTimeout(temporizador);
    temporizador = setTimeout(() => aviso.classList.remove('visible'), 2200);
}

function abrir() {
    panel.classList.add('abierto');
    fondo.classList.add('abierto');
    panel.setAttribute('aria-hidden', 'false');
    panel.querySelector('.carrito-cerrar').focus();
}
function cerrar() {
    panel.classList.remove('abierto');
    fondo.classList.remove('abierto');
    panel.setAttribute('aria-hidden', 'true');
    boton.focus();
}

function botonCantidad(texto, etiqueta, accion) {
    const b = el('button', 'cant-btn', texto);
    b.type = 'button';
    b.setAttribute('aria-label', etiqueta);
    b.addEventListener('click', accion);
    return b;
}

function pintar() {
    const items = obtenerItems();
    const unidades = totalUnidades();

    contador.textContent = unidades;

    boton.setAttribute('aria-label', unidades ? `Carrito, ${unidades} producto${unidades === 1 ? '' : 's'}` : 'Carrito vacío');

    lista.replaceChildren();
    vacio.hidden = items.length > 0;
    pie.hidden = items.length === 0;

    items.forEach(({ producto: p, cantidad }) => {
        const li = el('li', 'carrito-item');
        const img = el('img');
        img.src = p.img; img.alt = '';
        const info = el('div', 'carrito-info');
        info.append(el('strong', '', p.nombre), el('small', '', `${p.presentacion} · ${formatearPrecio(p.precio)} c/u`));
        if (p.tipo === 'receta') info.append(el('span', 'etiqueta-receta', 'Requiere receta'));

        const ctl = el('div', 'carrito-cant');
        ctl.append(
            botonCantidad('−', `Quitar una unidad de ${p.nombre}`, () => fijarCantidad(p.id, cantidad - 1)),
            el('span', 'cant-num', String(cantidad)),
            botonCantidad('+', `Agregar una unidad de ${p.nombre}`, () => fijarCantidad(p.id, cantidad + 1))
        );
        const der = el('div', 'carrito-der');
        der.append(el('span', 'carrito-linea', formatearPrecio(p.precio * cantidad)), ctl);
        li.append(img, info, der);
        lista.append(li);
    });
    totalTxt.textContent = formatearPrecio(subtotal());
}

function montarInterfaz() {
    const cabecera = document.querySelector('header');
    if (!cabecera || document.getElementById('carrito-btn')) return;

    boton = el('button', 'carrito-btn');
    boton.type = 'button';
    boton.id = 'carrito-btn';
    boton.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.6 12.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H6"/></svg>';
    contador = el('span', 'carrito-contador', '0');
    boton.append(el('span', 'carrito-etiqueta', 'Carrito'), contador);
    boton.addEventListener('click', abrir);
    cabecera.append(boton);

    fondo = el('div', 'carrito-fondo');
    fondo.addEventListener('click', cerrar);

    panel = el('aside', 'carrito-panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Carrito de compras');
    panel.setAttribute('aria-hidden', 'true');

    const cab = el('div', 'carrito-cab');
    cab.append(el('h3', '', 'Tu carrito'));
    const x = el('button', 'carrito-cerrar', '✕');
    x.type = 'button'; x.setAttribute('aria-label', 'Cerrar carrito');
    x.addEventListener('click', cerrar);
    cab.append(x);

    vacio = el('div', 'carrito-vacio');
    vacio.append(el('p', '', 'Aún no agregaste medicamentos.'));
    const verCat = el('a', 'btn-secundario', 'Ver catálogo');
    verCat.href = 'catalogo.html';
    vacio.append(verCat);

    lista = el('ul', 'carrito-lista');

    pie = el('div', 'carrito-pie');
    const fila = el('div', 'carrito-total');
    totalTxt = el('strong', '', formatearPrecio(0));
    fila.append(el('span', '', 'Subtotal referencial'), totalTxt);
    const nota = el('p', 'carrito-nota', 'Los precios son referenciales. El pago en línea corresponde al servicio de delivery.');
    const seguir = el('a', 'btn-primary carrito-seguir', 'Continuar con el delivery');
    seguir.href = 'registro.html';
    const vaciarBtn = el('button', 'carrito-vaciar', 'Vaciar carrito');
    vaciarBtn.type = 'button';
    vaciarBtn.addEventListener('click', vaciar);
    pie.append(fila, nota, seguir, vaciarBtn);

    panel.append(cab, vacio, lista, pie);

    aviso = el('div', 'carrito-aviso');
    aviso.setAttribute('role', 'status');
    aviso.setAttribute('aria-live', 'polite');

    document.body.append(fondo, panel, aviso);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('abierto')) cerrar(); });

    alCambiar(pintar);
    pintar();
}

// Cualquier botón con data-agregar="id-del-producto" suma al carrito
document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-agregar]');
    if (b) agregar(b.dataset.agregar);
});

montarInterfaz();
