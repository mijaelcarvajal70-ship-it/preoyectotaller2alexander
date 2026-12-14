// ============================================================================
// SECCIÓN DEL MENÚ: PROVEEDORES Y ABASTECIMIENTO
// PANTALLA DEL FRONTEND: Ingreso de mercadería (/compras -> ComprasView.vue)
// BOTONES: "Registrar ingreso de mercadería", "Ver Detalle", "+ Agregar fila", "Confirmar ingreso"
// CAPA: Rutas -> server/controllers/compras.controller.js
// ============================================================================
import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth.js';
import { comprasController } from '../controllers/compras.controller.js';

const router = Router();
router.use(authMiddleware);
router.use(requireRole('Administrador', 'Almacenero'));

router.get('/', comprasController.listar); // Tabla "Ingresos registrados"
router.get('/:id', comprasController.obtenerPorId); // BOTÓN: "Ver Detalle"
router.post('/', comprasController.registrar); // BOTÓN: "Registrar ingreso de mercadería" -> "Confirmar ingreso"

export default router;
