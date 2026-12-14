// ============================================================================
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS
// PANTALLA DEL FRONTEND: Autopartes y compatibilidad (/catalogo -> modal "Compatibilidad vehicular")
// BOTONES: "<N> vehículos", "Asociar vehículo", "Quitar"
// CAPA: Rutas -> server/controllers/compatibilidades.controller.js
// ============================================================================
import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth.js';
import { compatibilidadesController } from '../controllers/compatibilidades.controller.js';

const router = Router();
router.use(authMiddleware);

router.get('/producto/:id', compatibilidadesController.listarPorProducto); // BOTÓN: "<N> vehículos"
router.post('/', requireRole('Administrador', 'Almacenero'), compatibilidadesController.asignar); // BOTÓN: "Asociar vehículo"
router.delete('/:id', requireRole('Administrador', 'Almacenero'), compatibilidadesController.eliminar); // BOTÓN: "Quitar"

export default router;
