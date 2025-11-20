package pe.edu.vallegrande.crud.demo.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.vallegrande.crud.demo.model.Producto;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductoSeguroService {

    @PersistenceContext
    private final EntityManager entityManager;

    // ✅ MÉTODO SEGURO - Usando parámetros
    @Transactional(readOnly = true)
    public List<Producto> buscarPorNombreSeguro(String nombre) {
        String sql = "SELECT p FROM Producto p WHERE p.nombre LIKE :nombre";
        return entityManager.createQuery(sql, Producto.class)
                .setParameter("nombre", "%" + nombre + "%")
                .getResultList();
    }

    // ✅ MÉTODO SEGURO - Usando parámetros con query nativa
    @Transactional(readOnly = true)
    public List<?> buscarPorCategoriaSeguro(String categoria) {
        String sql = "SELECT * FROM producto WHERE categoria = ?1";
        return entityManager.createNativeQuery(sql)
                .setParameter(1, categoria)
                .getResultList();
    }
}