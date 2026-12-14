// ============================================================================
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS
// PANTALLA DEL FRONTEND: Gestionar catálogo de vehículos (/vehiculos -> VehiculosView.vue)
// BOTONES: "Registrar vehículo", "Editar", Eliminar (papelera), "Guardar"
// CAPA: Rutas -> server/controllers/vehiculos.controller.js
// ============================================================================
import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth.js';
import { vehiculosController } from '../controllers/vehiculos.controller.js';

const router = Router();
router.use(authMiddleware);

router.get('/', vehiculosController.listar); // Lista y búsqueda por Marca/Modelo en pantalla
router.post('/', requireRole('Administrador', 'Almacenero'), vehiculosController.crear); // BOTÓN: "Registrar vehículo" -> "Guardar"
router.put('/:id', requireRole('Administrador', 'Almacenero'), vehiculosController.actualizar); // BOTÓN: "Editar" -> "Guardar"
router.delete('/:id', requireRole('Administrador', 'Almacenero'), vehiculosController.eliminar); // BOTÓN: Eliminar vehículo

export default router;
