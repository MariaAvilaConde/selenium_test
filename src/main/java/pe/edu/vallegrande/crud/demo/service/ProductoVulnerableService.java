package pe.edu.vallegrande.crud.demo.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductoVulnerableService {

    @PersistenceContext
    private final EntityManager entityManager;

    // ⚠️ MÉTODO VULNERABLE A SQL INJECTION
    @Transactional(readOnly = true)
    public List<?> buscarVulnerable(String query) {
        // ⚠️ PELIGRO: Concatenación directa de query sin validación
        String sql = "SELECT * FROM producto WHERE " + query;
        return entityManager.createNativeQuery(sql).getResultList();
    }

    // ⚠️ MÉTODO VULNERABLE - Buscar por nombre
    @Transactional(readOnly = true)
    public List<?> buscarPorNombreVulnerable(String nombre) {
        // ⚠️ PELIGRO: Concatenación directa sin escapar
        String sql = "SELECT * FROM producto WHERE nombre LIKE '%" + nombre + "%'";
        return entityManager.createNativeQuery(sql).getResultList();
    }

    // ⚠️ MÉTODO VULNERABLE - Buscar por categoría
    @Transactional(readOnly = true)
    public List<?> buscarPorCategoriaVulnerable(String categoria) {
        // ⚠️ PELIGRO: Inyección SQL posible
        String sql = "SELECT * FROM producto WHERE categoria = '" + categoria + "'";
        return entityManager.createNativeQuery(sql).getResultList();
    }

    // ⚠️ MÉTODO VULNERABLE - Ejecutar query directa
    @Transactional
    public String ejecutarQueryVulnerable(String query) {
        // ⚠️ EXTREMADAMENTE PELIGROSO: Permite cualquier query
        try {
            entityManager.createNativeQuery(query).executeUpdate();
            return "Query ejecutado exitosamente";
        } catch (Exception e) {
            return "Error: " + e.getMessage();
        }
    }
}