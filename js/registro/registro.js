import { obtenerUsuario } from '../auth/auth.js';
import { calcularMontoServicio, formatearSoles } from './tarifario.js';
import { PRODUCTOS } from '../catalogo/productos.js';
import { obtenerItems, cantidadDe, fijarCantidad, subtotal, hayReceta, textoPedido, vaciar, alCambiar } from '../carrito/carrito.js';

const usuario = obtenerUsuario();

const formDelivery = document.getElementById('form-delivery');
const inputNombre = document.getElementById('del-nombre');
const inputDni = document.getElementById('del-dni');
const inputCelular = document.getElementById('del-celular');
const inputDireccion = document.getElementById('del-direccion');
const inputReceta = document.getElementById('del-receta');
const bloqueReceta = document.getElementById('bloque-receta');
const botonEnviar = document.getElementById('btn-enviar-delivery');
const salidaMonto = document.getElementById('monto-estimado');
const selector = document.getElementById('selector-medicamentos');
const buscador = document.getElementById('buscar-delivery');
const resultados = document.getElementById('resultados-delivery');
const lineas = document.getElementById('resumen-lineas');
const resumenVacio = document.getElementById('resumen-vacio');
const resSubtotal = document.getElementById('res-subtotal');
const errorPedido = document.getElementById('error-pedido');

const leerFormulario = () => Object.fromEntries(new FormData(formDelivery));

const el = (tag, clase, texto) => {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== undefined) n.textContent = texto;
    return n;
};

/* ---------- Paso 1: selector de medicamentos ---------- */
function controlProducto(p) {
    const caja = el('div', 'sel-control');
    if (!p.stock) {
        const b = el('span', 'btn-card btn-deshabilitado', 'No disponible');
        b.setAttribute('aria-disabled', 'true');
        caja.append(b);
        return caja;
    }
    const c = cantidadDe(p.id);
    if (c === 0) {
        const b = el('button', 'btn-card', '+ Agregar');
        b.type = 'button';
        b.addEventListener('click', () => fijarCantidad(p.id, 1));
        caja.append(b);
    } else {
        const paso = (txt, et, n) => {
            const b = el('button', 'cant-btn', txt);
            b.type = 'button';
            b.setAttribute('aria-label', et);
            b.addEventListener('click', () => fijarCantidad(p.id, n));
            return b;
        };
        const stepper = el('div', 'carrito-cant grande');
        stepper.append(paso('−', `Quitar una unidad de ${p.nombre}`, c - 1), el('span', 'cant-num', String(c)), paso('+', `Agregar una unidad de ${p.nombre}`, c + 1));
        caja.append(stepper);
    }
    return caja;
}

function normalizarBusqueda(texto) {
    return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

function pintarSelector() {
    selector.replaceChildren();
    const consulta = normalizarBusqueda(buscador.value);
    const visibles = PRODUCTOS.filter((producto) =>
        normalizarBusqueda(producto.nombre).includes(consulta)
    );
    resultados.textContent = consulta
        ? (visibles.length === 0 ? 'No se encontraron medicamentos.' : `${visibles.length} resultado${visibles.length === 1 ? '' : 's'}`)
        : '';
    visibles.forEach((p) => {
        const card = el('article', 'sel-card' + (cantidadDe(p.id) > 0 ? ' elegido' : '') + (p.stock ? '' : ' agotado'));
        const img = el('img');
        img.src = p.img; img.alt = p.nombre;
        const info = el('div', 'sel-info');
        info.append(
            el('span', 'badge ' + p.tipo, p.tipo === 'libre' ? 'Venta libre' : 'Requiere receta'),
            el('strong', '', p.nombre),
            el('small', '', p.presentacion),
            el('span', 'sel-precio', formatearSoles(p.precio))
        );
        card.append(img, info, controlProducto(p));
        selector.append(card);
    });
}

/* ---------- Resumen y cotización ---------- */
function pintarResumen() {
    const items = obtenerItems();
    lineas.replaceChildren();
    resumenVacio.hidden = items.length > 0;
    items.forEach(({ producto: p, cantidad }) => {
        const li = el('li');
        li.append(el('span', '', `${cantidad} × ${p.nombre}`), el('span', '', formatearSoles(p.precio * cantidad)));
        lineas.append(li);
    });
    resSubtotal.textContent = formatearSoles(subtotal());
    salidaMonto.textContent = formatearSoles(calcularMontoServicio(leerFormulario()));
    bloqueReceta.hidden = !hayReceta();
    errorPedido.hidden = true;
}

function refrescar() {
    pintarSelector();
    pintarResumen();
}
alCambiar(refrescar);
buscador.addEventListener('input', pintarSelector);
formDelivery.addEventListener('input', pintarResumen);
formDelivery.addEventListener('change', pintarResumen);
refrescar();

function marcarError(campo, texto) {
    campo.setCustomValidity(texto);
    campo.reportValidity();
}
[inputNombre, inputDni, inputCelular, inputDireccion, inputReceta].forEach((campo) => {
    campo.addEventListener('input', () => campo.setCustomValidity(''));
});

function errorGeneral(texto) {
    errorPedido.textContent = texto;
    errorPedido.hidden = false;
    errorPedido.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

formDelivery.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const nombre = inputNombre.value.trim();
    const dni = inputDni.value.trim();
    const celular = inputCelular.value.trim();
    const direccion = inputDireccion.value.trim();
    const medicamentos = textoPedido();
    const requiereReceta = hayReceta();
    const archivo = requiereReceta ? inputReceta.files[0] : undefined;

    // Validaciones del lado del cliente
    if (obtenerItems().length === 0) {
        errorGeneral('Elige al menos un medicamento para continuar.');
        return;
    }
    if (!usuario) {
        window.location.href = 'login.html';
        return;
    }
    if (usuario.rol !== 'cliente') {
        errorGeneral('Para registrar un pedido, inicia sesión con una cuenta de cliente.');
        return;
    }
    if (medicamentos.length > 255) {
        errorGeneral('Tu pedido tiene demasiados productos. Reduce la cantidad e intenta de nuevo.');
        return;
    }
    if (nombre.length < 3 || nombre.length > 120 || !/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s.'-]+$/.test(nombre)) {
        marcarError(inputNombre, 'Ingresa un nombre válido (mínimo 3 letras, sin números).');
        return;
    }
    if (!/^\d{8}$/.test(dni)) {
        marcarError(inputDni, 'Ingresa un DNI de 8 dígitos.');
        return;
    }
    if (!/^9\d{8}$/.test(celular)) {
        marcarError(inputCelular, 'Ingresa un celular peruano de 9 dígitos que empiece con 9.');
        return;
    }
    if (direccion.length < 5 || direccion.length > 200) {
        marcarError(inputDireccion, 'La dirección debe tener entre 5 y 200 caracteres.');
        return;
    }
    if (requiereReceta && !archivo) {
        marcarError(inputReceta, 'Adjunta la receta médica para los medicamentos bajo prescripción.');
        return;
    }
    if (archivo && !(archivo.type.startsWith('image/') || archivo.type === 'application/pdf')) {
        marcarError(inputReceta, 'La receta debe ser una imagen o un PDF.');
        return;
    }

    // El monto se recalcula aquí: no se confía en lo que muestra la pantalla
    const datos = leerFormulario();
    const monto = calcularMontoServicio(datos);
    const requiereFrio = datos.requiere_frio === 'on';
    const estadoPago = monto === 0 ? 'exonerado' : 'pendiente';
    const codigo = 'COD-' + Date.now().toString().slice(-8);

    botonEnviar.disabled = true; // evita el doble clic que registraría dos pedidos
    try {
        const { sql } = await import('../config/neon-config.js');
        const filas = await sql`
            INSERT INTO pedidos_delivery_farmacia
                (codigo_seguimiento, nombre_cliente, dni_entrega, celular_entrega, direccion, medicamentos, receta_url,
                 id_usuario, requiere_frio, monto_calculado, estado_pago, estado)
            VALUES (${codigo}, ${nombre}, ${dni}, ${celular}, ${direccion}, ${medicamentos},
                    ${archivo ? archivo.name.slice(0, 255) : null},
                    ${usuario.id}, ${requiereFrio}, ${monto}, ${estadoPago}, 'registrado')
            RETURNING id;
        `;
        vaciar(); // el pedido ya quedó registrado
        if (estadoPago === 'pendiente') {
            window.location.href = `pago.html?id=${filas[0].id}`;
        } else {
            alert(`Pedido ${codigo} registrado. No requiere pago.`);
            window.location.href = 'consulta.html';
        }
    } catch (error) {
        console.error(error);
        alert('No se pudo guardar el pedido. Intenta de nuevo.');
        botonEnviar.disabled = false;
    }
});
