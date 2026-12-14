// ============================================================================
// SECCIÓN DEL MENÚ: CLIENTES
// PANTALLA DEL FRONTEND: Gestionar clientes (/clientes -> ClientesView.vue) y botón "+ Nuevo cliente" en Carrito
// BOTONES: "Registrar cliente", "+ Nuevo cliente", "Historial de compras", "Editar", "Guardar"
// CAPA: Rutas -> server/controllers/clientes.controller.js
// ============================================================================
import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth.js';
import { clientesController } from '../controllers/clientes.controller.js';

const router = Router();
router.use(authMiddleware);
router.use(requireRole('Administrador', 'Vendedor'));

router.get('/', clientesController.listar); // Directorio y buscador en Gestionar clientes / Carrito
router.get('/:id', clientesController.obtenerPorId); // BOTÓN: "Historial de compras"
router.post('/', clientesController.crear); // BOTÓN: "Registrar cliente" / "+ Nuevo cliente" -> "Guardar"
router.put('/:id', clientesController.actualizar); // BOTÓN: "Editar" -> "Guardar"

export default router;
