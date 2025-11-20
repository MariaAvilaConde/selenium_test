package pe.edu.vallegrande.crud.demo.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.edu.vallegrande.crud.demo.service.ProductoVulnerableService;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/vulnerable")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ProductoVulnerableController {

    private final ProductoVulnerableService service;

    // ⚠️ ENDPOINT VULNERABLE - Query personalizado
    @GetMapping("/search")
    public ResponseEntity<?> buscarVulnerable(@RequestParam String query) {
        try {
            List<?> resultados = service.buscarVulnerable(query);
            return ResponseEntity.ok(resultados);
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }

    // ⚠️ ENDPOINT VULNERABLE - Buscar por nombre
    @GetMapping("/nombre")
    public ResponseEntity<?> buscarPorNombre(@RequestParam String nombre) {
        try {
            List<?> resultados = service.buscarPorNombreVulnerable(nombre);
            return ResponseEntity.ok(resultados);
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }

    // ⚠️ ENDPOINT VULNERABLE - Buscar por categoría
    @GetMapping("/categoria")
    public ResponseEntity<?> buscarPorCategoria(@RequestParam String categoria) {
        try {
            List<?> resultados = service.buscarPorCategoriaVulnerable(categoria);
            return ResponseEntity.ok(resultados);
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }

    // ⚠️ ENDPOINT MUY PELIGROSO - Ejecutar query directa
    @PostMapping("/execute")
    public ResponseEntity<?> ejecutarQuery(@RequestBody Map<String, String> payload) {
        try {
            String query = payload.get("query");
            String resultado = service.ejecutarQueryVulnerable(query);
            Map<String, String> response = new HashMap<>();
            response.put("mensaje", resultado);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }
}
