const CLAVE = 'educontrol';
const $ = id => document.getElementById(id);

let estudiantes = cargar();
let editando = null; // código del estudiante en edición

function cargar() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE));
    return Array.isArray(datos) ? datos : [];
  } catch { return []; }
}

function persistir() {
  try { localStorage.setItem(CLAVE, JSON.stringify(estudiantes)); }
  catch { $('error').textContent = 'No se pudieron guardar los datos en este navegador.'; }
}

const promedio = notas => Math.round(notas.reduce((a, b) => a + b, 0) / notas.length * 100) / 100;
const aprobado = est => promedio(est.notas) >= 3;

function crear(etiqueta, texto = '', clase = '') {
  const el = document.createElement(etiqueta);
  el.textContent = texto;
  el.className = clase;
  return el;
}

function agregarNota(valor = '') {
  const input = crear('input');
  Object.assign(input, { type: 'number', min: 1, max: 5, step: 'any', value: valor });
  input.setAttribute('aria-label', `Nota ${$('notas').children.length + 1}`);
  $('notas').append(input);
}

function limpiar() {
  editando = null;
  $('formulario').reset();
  $('notas').replaceChildren();
  for (let i = 0; i < 3; i++) agregarNota();
  $('error').textContent = '';
  $('tituloForm').textContent = 'Registrar estudiante';
  $('guardar').textContent = 'Guardar estudiante';
}

function validar({ codigo, nombre, grado, notas }) {
  if (!codigo) return 'Escribe el código del estudiante.';
  if (estudiantes.some(e => e.codigo !== editando && e.codigo.toUpperCase() === codigo))
    return `El código ${codigo} ya está registrado.`;
  if (!nombre) return 'Escribe el nombre del estudiante.';
  if (!grado) return 'Escribe el grado.';
  if (notas.some(n => !(n >= 1 && n <= 5)))
    return 'Completa todas las notas con valores entre 1.0 y 5.0.';
  return '';
}

$('formulario').addEventListener('submit', evento => {
  evento.preventDefault();
  const est = {
    codigo: $('codigo').value.trim().toUpperCase(),
    nombre: $('nombre').value.trim(),
    grado: $('grado').value.trim(),
    notas: [...$('notas').children].map(i => i.value === '' ? NaN : Number(i.value))
  };
  const error = validar(est);
  if (error) { $('error').textContent = error; return; }

  if (editando) estudiantes = estudiantes.map(e => e.codigo === editando ? est : e);
  else estudiantes.push(est);
  limpiar();
  persistir();
  pintar();
});

function editar(est) {
  limpiar();
  editando = est.codigo;
  ['codigo', 'nombre', 'grado'].forEach(campo => $(campo).value = est[campo]);
  $('notas').replaceChildren();
  est.notas.forEach(n => agregarNota(n));
  $('tituloForm').textContent = 'Editar estudiante';
  $('guardar').textContent = 'Guardar cambios';
  $('registro').scrollIntoView();
}

// Primer clic pide confirmación, el segundo elimina
function eliminar(est, boton) {
  if (!boton.classList.contains('peligro')) {
    boton.className = 'peligro';
    boton.textContent = 'Confirmar';
    setTimeout(() => { boton.className = 'secundario'; boton.textContent = 'Eliminar'; }, 3000);
    return;
  }
  estudiantes = estudiantes.filter(e => e.codigo !== est.codigo);
  if (editando === est.codigo) limpiar();
  persistir();
  pintar();
}

function pintarTabla() {
  const texto = $('buscar').value.trim().toLowerCase();
  const visibles = estudiantes.filter(e => `${e.codigo} ${e.nombre}`.toLowerCase().includes(texto));
  $('lista').replaceChildren(...visibles.map(est => {
    const fila = crear('tr');
    const estado = aprobado(est) ? 'Aprobado' : 'Reprobado';
    [est.codigo, est.nombre, est.grado, est.notas.join(', '), promedio(est.notas).toFixed(2)]
      .forEach(valor => fila.append(crear('td', valor)));
    fila.append(crear('td', estado, estado.toLowerCase()));
    const acciones = crear('td');
    const bEditar = crear('button', 'Editar');
    const bEliminar = crear('button', 'Eliminar', 'secundario');
    bEditar.onclick = () => editar(est);
    bEliminar.onclick = () => eliminar(est, bEliminar);
    acciones.append(bEditar, bEliminar);
    fila.append(acciones);
    return fila;
  }));
  $('vacio').textContent = visibles.length ? '' :
    estudiantes.length ? 'Ningún estudiante coincide con la búsqueda.' : 'Aún no hay estudiantes. Registra el primero.';
}

function pintar() {
  const total = estudiantes.length;
  const pasan = estudiantes.filter(aprobado).length;
  $('total').textContent = total;
  $('aprobados').textContent = pasan;
  $('reprobados').textContent = total - pasan;
  $('general').textContent = total ? promedio(estudiantes.map(e => promedio(e.notas))).toFixed(2) : '—';
  $('grafica').replaceChildren(...estudiantes.map(est => {
    const fila = crear('div', '', 'barra');
    const pista = crear('div');
    const relleno = crear('i');
    relleno.style.width = `${promedio(est.notas) / 5 * 100}%`;
    pista.append(relleno);
    fila.append(crear('span', est.nombre), pista, crear('b', promedio(est.notas).toFixed(1)));
    return fila;
  }));
  if (!total) $('grafica').textContent = 'La gráfica aparecerá cuando registres estudiantes.';
  pintarTabla();
}

$('otraNota').onclick = () => agregarNota();
$('cancelar').onclick = limpiar;
$('buscar').oninput = pintarTabla;
limpiar();
pintar();
