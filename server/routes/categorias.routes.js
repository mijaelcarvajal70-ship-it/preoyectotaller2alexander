// ============================================================================
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS
// PANTALLA DEL FRONTEND: Gestionar categorías de productos (/categorias-marcas -> CategoriasMarcasView.vue)
// PESTAÑA Y BOTONES: "Categorías de productos", "Registrar categoría", "Editar", "Desactivar"/"Activar", "Guardar"
// CAPA: Rutas -> server/controllers/categorias.controller.js
// ============================================================================
import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth.js';
import { categoriasController } from '../controllers/categorias.controller.js';

const router = Router();
router.use(authMiddleware);

router.get('/', categoriasController.listar); // PESTAÑA: "Categorías de productos"
router.post('/', requireRole('Administrador', 'Almacenero'), categoriasController.crear); // BOTÓN: "Registrar categoría" -> "Guardar"
router.put('/:id', requireRole('Administrador', 'Almacenero'), categoriasController.actualizar); // BOTÓN: "Editar" -> "Guardar"
router.patch('/:id/toggle', requireRole('Administrador', 'Almacenero'), categoriasController.toggleEstado); // BOTÓN: "Desactivar" / "Activar"

export default router;
