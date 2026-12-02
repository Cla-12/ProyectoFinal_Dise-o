// Búsqueda y filtro por tipo de venta del catálogo
const entrada = document.getElementById('buscar');
const botones = document.querySelectorAll('.filtro-op');
const tarjetas = document.querySelectorAll('#grid-catalogo .card');
const contador = document.getElementById('contador');
const sinResultados = document.getElementById('sin-resultados');

let filtro = 'todos';

// Ignora mayúsculas y tildes: "losartan" encuentra "Losartán"
const normalizar = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

function aplicar() {
    const texto = normalizar(entrada.value);
    let visibles = 0;
    tarjetas.forEach((t) => {
        const coincideTipo = filtro === 'todos' || t.dataset.tipo === filtro;
        const coincideTexto = normalizar(t.dataset.nombre).includes(texto);
        const mostrar = coincideTipo && coincideTexto;
        t.hidden = !mostrar;
        if (mostrar) visibles++;
    });
    contador.textContent = `${visibles} medicamento${visibles === 1 ? '' : 's'}`;
    sinResultados.hidden = visibles !== 0;
}

botones.forEach((b) => b.addEventListener('click', () => {
    filtro = b.dataset.filtro;
    botones.forEach((opcion) => {
        opcion.classList.toggle('activo', opcion === b);
        opcion.setAttribute('aria-pressed', String(opcion === b));
    });
    aplicar();
}));
entrada.addEventListener('input', aplicar);

// Permite entrar con una búsqueda: catalogo.html?q=ibuprofeno
const q = new URLSearchParams(location.search).get('q');
if (q) entrada.value = q;
aplicar();
