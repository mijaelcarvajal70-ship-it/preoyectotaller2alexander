// ============================================================================
// SECCIÓN DEL MENÚ: INVENTARIOS Y ALMACÉN
// PANTALLAS DEL FRONTEND:
//   - Existencias y movimientos (/inventario -> InventarioView.vue)
//   - Historial de movimientos (Kardex) (/kardex -> KardexView.vue)
// BOTONES: "Visualizar alertas de stock mínimo", "Registrar movimiento" -> "Guardar", "Kardex"
// CAPA: Rutas -> server/controllers/inventario.controller.js
// ============================================================================
import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth.js';
import { inventarioController } from '../controllers/inventario.controller.js';

const router = Router();
router.use(authMiddleware);

router.get('/resumen', inventarioController.resumen); // Recuadros de resumen en Existencias y movimientos
router.get('/alertas', requireRole('Administrador', 'Almacenero'), inventarioController.alertas); // Alertas de stock mínimo
router.post('/movimiento', requireRole('Administrador', 'Almacenero'), inventarioController.registrarMovimiento); // BOTÓN: "Registrar movimiento" -> "Guardar"
router.get('/kardex/:id_producto', requireRole('Administrador', 'Almacenero'), inventarioController.kardex); // Pantalla Historial de movimientos (Kardex) / BOTÓN: "Kardex"

export default router;
