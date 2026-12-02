// Recordatorios de renovación de receta (se guardan en este navegador)
const CLAVE = 'farmasalud_recordatorios';
const MS_DIA = 24 * 60 * 60 * 1000;

const form = document.getElementById('form-recordatorio');
const lista = document.getElementById('lista-recordatorios');
const vacio = document.getElementById('vacio');
const aviso = document.getElementById('aviso-urgente');
const errorForm = document.getElementById('error-form');
const inputFecha = document.getElementById('fecha-inicio');

function cargar() {
    try { return JSON.parse(localStorage.getItem(CLAVE)) || []; }
    catch { return []; }
}
function guardar(datos) {
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch { /* sin almacenamiento */ }
}

function aFecha(iso) { return new Date(iso + 'T00:00:00'); }
function formatear(d) { return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' }); }
function hoy() { const h = new Date(); h.setHours(0, 0, 0, 0); return h; }

function calcular(r) {
    const fin = new Date(aFecha(r.inicio).getTime() + r.duracion * MS_DIA);
    const faltan = Math.round((fin - hoy()) / MS_DIA);
    let estado = 'ok';
    if (faltan < 0) estado = 'vencido';
    else if (faltan <= r.anticipacion) estado = 'pronto';
    return { fin, faltan, estado };
}

function textoEstado(faltan, estado) {
    if (estado === 'vencido') return `Venció hace ${Math.abs(faltan)} día${Math.abs(faltan) === 1 ? '' : 's'}`;
    if (faltan === 0) return 'Se acaba hoy';
    if (estado === 'pronto') return `Renueva pronto: faltan ${faltan} día${faltan === 1 ? '' : 's'}`;
    return `Al día: faltan ${faltan} días`;
}

function pintar() {
    const datos = cargar();
    lista.innerHTML = '';
    vacio.hidden = datos.length > 0;
    const urgentes = [];

    datos
        .map(r => ({ r, ...calcular(r) }))
        .sort((a, b) => a.fin - b.fin)
        .forEach(({ r, fin, faltan, estado }) => {
            if (estado !== 'ok') urgentes.push(r.medicamento);

            const li = document.createElement('li');
            li.className = `item-recordatorio ${estado}`;

            const info = document.createElement('div');
            const nombre = document.createElement('strong');
            nombre.textContent = r.medicamento;
            const detalle = document.createElement('small');
            detalle.textContent = `Termina el ${formatear(fin)} · aviso ${r.anticipacion} días antes`;
            const chip = document.createElement('span');
            chip.className = 'estado';
            chip.textContent = textoEstado(faltan, estado);
            info.append(nombre, detalle, chip);

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn-eliminar';
            btn.textContent = 'Eliminar';
            btn.setAttribute('aria-label', `Eliminar recordatorio de ${r.medicamento}`);
            btn.addEventListener('click', () => {
                guardar(cargar().filter(x => x.id !== r.id));
                pintar();
            });

            li.append(info, btn);
            lista.appendChild(li);
        });

    if (urgentes.length) {
        aviso.hidden = false;
        aviso.textContent = `⚠ Es momento de renovar tu receta de: ${urgentes.join(', ')}.`;
    } else {
        aviso.hidden = true;
    }
}

form.addEventListener('submit', (e) => {
    e.preventDefault();
    const medicamento = document.getElementById('medicamento').value.trim();
    const inicio = inputFecha.value;
    const duracion = parseInt(document.getElementById('duracion').value, 10);
    const anticipacion = parseInt(document.getElementById('anticipacion').value, 10);

    let error = '';
    if (!medicamento) error = 'Escribe el nombre del medicamento.';
    else if (!inicio) error = 'Elige la fecha de inicio del tratamiento.';
    else if (!duracion || duracion < 1 || duracion > 365) error = 'La duración debe estar entre 1 y 365 días.';

    errorForm.hidden = !error;
    errorForm.textContent = error;
    if (error) return;

    const datos = cargar();
    datos.push({ id: Date.now(), medicamento, inicio, duracion, anticipacion });
    guardar(datos);
    form.reset();
    inputFecha.value = new Date().toISOString().slice(0, 10);
    document.getElementById('anticipacion').value = '5';
    pintar();
});

inputFecha.value = new Date().toISOString().slice(0, 10);
pintar();
