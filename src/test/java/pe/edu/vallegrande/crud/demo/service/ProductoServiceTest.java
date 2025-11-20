package pe.edu.vallegrande.crud.demo.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import pe.edu.vallegrande.crud.demo.model.Producto;
import pe.edu.vallegrande.crud.demo.repository.ProductoRepository;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ProductoServiceTest {

    @Mock
    private ProductoRepository repository;

    @InjectMocks
    private ProductoService service;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
    }

    // Utilidad: crear producto con setters
    private Producto crearProducto(Long id) {
        Producto p = new Producto();
        p.setId(id);
        p.setNombre("Laptop Gamer");
        p.setDescripcion("Laptop RGB");
        p.setPrecio(new BigDecimal("3500.99"));
        p.setCantidad(5);
        p.setCategoria("Tecnología");
        p.setActivo("S");
        return p;
    }

    @Test
    void testListarTodos() {
        Producto p1 = crearProducto(1L);
        Producto p2 = crearProducto(2L);

        when(repository.findAll()).thenReturn(Arrays.asList(p1, p2));

        List<Producto> lista = service.listarTodos();

        assertEquals(2, lista.size());
        verify(repository).findAll();
    }

    @Test
    void testBuscarPorId() {
        Producto p = crearProducto(1L);

        when(repository.findById(1L)).thenReturn(Optional.of(p));

        Optional<Producto> resultado = service.buscarPorId(1L);

        assertTrue(resultado.isPresent());
        assertEquals("Laptop Gamer", resultado.get().getNombre());
        verify(repository).findById(1L);
    }

    @Test
    void testCrear() {
        Producto nuevo = crearProducto(null);
        Producto guardado = crearProducto(1L);

        when(repository.save(nuevo)).thenReturn(guardado);

        Producto resultado = service.crear(nuevo);

        assertNotNull(resultado.getId());
        assertEquals("Laptop Gamer", resultado.getNombre());
        verify(repository).save(nuevo);
    }

    @Test
    void testActualizar() {
        Producto actualizado = crearProducto(null);

        when(repository.save(any(Producto.class))).thenReturn(actualizado);

        Producto resultado = service.actualizar(1L, actualizado);

        assertEquals(1L, resultado.getId());
        verify(repository).save(actualizado);
    }

    @Test
    void testEliminar() {
        Long id = 1L;

        doNothing().when(repository).deleteById(id);

        service.eliminar(id);

        verify(repository).deleteById(id);
    }
}
