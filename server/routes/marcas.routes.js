// ============================================================================
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS
// PANTALLA DEL FRONTEND: Gestionar categorías de productos (/categorias-marcas -> pestaña "Marcas de repuestos")
// PESTAÑA Y BOTONES: "Marcas de repuestos", "Registrar marca", "Editar", "Desactivar"/"Activar", "Guardar"
// CAPA: Rutas -> server/controllers/marcas.controller.js
// ============================================================================
import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth.js';
import { marcasController } from '../controllers/marcas.controller.js';

const router = Router();
router.use(authMiddleware);

router.get('/', marcasController.listar); // PESTAÑA: "Marcas de repuestos"
router.post('/', requireRole('Administrador', 'Almacenero'), marcasController.crear); // BOTÓN: "Registrar marca" -> "Guardar"
router.put('/:id', requireRole('Administrador', 'Almacenero'), marcasController.actualizar); // BOTÓN: "Editar" -> "Guardar"
router.patch('/:id/toggle', requireRole('Administrador', 'Almacenero'), marcasController.toggleEstado); // BOTÓN: "Desactivar" / "Activar"

export default router;
