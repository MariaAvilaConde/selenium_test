// URL base del backend - CAMBIAR SEGÚN TU CONFIGURACIÓN
const API_URL = 'http://localhost:8080/api/productos';

// Cargar productos al iniciar
document.addEventListener('DOMContentLoaded', function () {
    cargarProductos();
});

// Función para cargar todos los productos
async function cargarProductos() {
    const loading = document.querySelector('.loading');
    const tbody = document.getElementById('productosTable');

    loading.style.display = 'block';

    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('Error al cargar productos');

        const productos = await response.json();

        if (productos.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center">No hay productos registrados</td></tr>';
        } else {
            tbody.innerHTML = productos.map(producto => `
                        <tr>
                            <td>${producto.id}</td>
                            <td>${producto.nombre}</td>
                            <td>${producto.descripcion || '-'}</td>
                            <td>${producto.categoria || '-'}</td>
                            <td>S/ ${parseFloat(producto.precio).toFixed(2)}</td>
                            <td>${producto.cantidad}</td>
                            <td>
                                <span class="badge ${producto.activo === 'A' ? 'badge-activo' : 'badge-inactivo'}">
                                    ${producto.activo === 'A' ? 'Activo' : 'Inactivo'}
                                </span>
                            </td>
                            <td>
                                <div class="action-buttons">
                                    <button class="btn btn-sm btn-warning" onclick="editarProducto(${producto.id})">
                                        <i class="bi bi-pencil"></i>
                                    </button>
                                    <button class="btn btn-sm btn-danger" onclick="eliminarProducto(${producto.id})">
                                        <i class="bi bi-trash"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `).join('');
        }
    } catch (error) {
        console.error('Error:', error);
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-danger">Error al cargar productos</td></tr>';
        alert('Error al cargar productos: ' + error.message);
    } finally {
        loading.style.display = 'none';
    }
}

// Manejar envío del formulario
document.getElementById('productForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    const id = document.getElementById('productoId').value;
    const producto = {
        nombre: document.getElementById('nombre').value,
        descripcion: document.getElementById('descripcion').value,
        precio: parseFloat(document.getElementById('precio').value),
        cantidad: parseInt(document.getElementById('cantidad').value),
        categoria: document.getElementById('categoria').value,
        activo: document.getElementById('activo').value
    };

    try {
        let response;
        if (id) {
            // Actualizar
            response = await fetch(`${API_URL}/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(producto)
            });
        } else {
            // Crear
            response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(producto)
            });
        }

        if (!response.ok) throw new Error('Error al guardar producto');

        alert(id ? 'Producto actualizado exitosamente' : 'Producto creado exitosamente');
        limpiarFormulario();
        cargarProductos();
    } catch (error) {
        console.error('Error:', error);
        alert('Error al guardar producto: ' + error.message);
    }
});

// Editar producto
async function editarProducto(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`);
        if (!response.ok) throw new Error('Error al cargar producto');

        const producto = await response.json();

        document.getElementById('productoId').value = producto.id;
        document.getElementById('nombre').value = producto.nombre;
        document.getElementById('descripcion').value = producto.descripcion || '';
        document.getElementById('precio').value = producto.precio;
        document.getElementById('cantidad').value = producto.cantidad;
        document.getElementById('categoria').value = producto.categoria || '';
        document.getElementById('activo').value = producto.activo;

        document.getElementById('formTitle').textContent = 'Editar Producto';
        document.getElementById('btnText').textContent = 'Actualizar';

        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
        console.error('Error:', error);
        alert('Error al cargar producto: ' + error.message);
    }
}

// Eliminar producto
async function eliminarProducto(id) {
    if (!confirm('¿Está seguro de eliminar este producto?')) return;

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) throw new Error('Error al eliminar producto');

        alert('Producto eliminado exitosamente');
        cargarProductos();
    } catch (error) {
        console.error('Error:', error);
        alert('Error al eliminar producto: ' + error.message);
    }
}

// Cancelar edición
function cancelarEdicion() {
    limpiarFormulario();
}

// Limpiar formulario
function limpiarFormulario() {
    document.getElementById('productForm').reset();
    document.getElementById('productoId').value = '';
    document.getElementById('formTitle').textContent = 'Agregar Producto';
    document.getElementById('btnText').textContent = 'Guardar';
}