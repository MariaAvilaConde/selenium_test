package pe.edu.vallegrande.crud.demo.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pe.edu.vallegrande.crud.demo.model.Producto;

@Repository
public interface ProductoRepository extends JpaRepository<Producto, Long> {
}