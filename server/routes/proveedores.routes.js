// ============================================================================
// SECCIÓN DEL MENÚ: PROVEEDORES Y ABASTECIMIENTO
// PANTALLA DEL FRONTEND: Proveedores y autopartes (/proveedores -> ProveedoresView.vue)
// PESTAÑAS Y BOTONES: "Registrar proveedor", "Gestionar proveedores", "Asociar autopartes a proveedores",
//                     "Editar", "Desactivar"/"Activar", "Asociar", "Quitar", "Guardar"
// CAPA: Rutas -> server/controllers/proveedores.controller.js
// ============================================================================
import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth.js';
import { proveedoresController } from '../controllers/proveedores.controller.js';

const router = Router();
router.use(authMiddleware);
router.use(requireRole('Administrador', 'Almacenero'));

router.get('/', proveedoresController.listar); // PESTAÑA: "Gestionar proveedores"
router.post('/', proveedoresController.crear); // BOTÓN: "Registrar proveedor" -> "Guardar"
router.get('/productos', proveedoresController.listarProductos); // PESTAÑA: "Asociar autopartes a proveedores"
router.post('/productos', proveedoresController.asociarProducto); // BOTÓN: "Asociar"
router.delete('/productos/:id', proveedoresController.eliminarProductoAsociado); // BOTÓN: "Quitar"
router.put('/:id', proveedoresController.actualizar); // BOTÓN: "Editar" -> "Guardar"
router.patch('/:id/toggle', proveedoresController.toggleEstado); // BOTÓN: "Desactivar" / "Activar"

export default router;
