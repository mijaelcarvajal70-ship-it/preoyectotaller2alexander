// ============================================================================
// SECCIÓN DEL MENÚ: VENTAS, FACTURACIÓN Y CAJA
// PANTALLAS DEL FRONTEND:
//   - Carrito y registrar venta (/punto-venta -> PuntoVentaView.vue)
//   - Historial de transacciones (/ventas -> VentasHistorialView.vue)
// BOTONES: "Registrar venta y emitir recibo", "Emitir recibo", "Anular venta" -> "Confirmar anulación"
// CAPA: Rutas -> server/controllers/ventas.controller.js
// ============================================================================
import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth.js';
import { metodosPagoController, ventasController } from '../controllers/ventas.controller.js';

// Sub-enrutador de Métodos de Pago (/api/metodos-pago -> selector "Forma de Pago" en Carrito)
export const metodosPagoRouter = Router();
metodosPagoRouter.use(authMiddleware);
metodosPagoRouter.use(requireRole('Administrador', 'Vendedor'));
metodosPagoRouter.get('/', metodosPagoController.listar); // Carga opciones en selector "Forma de Pago"

// Enrutador principal de Ventas (/api/ventas)
const router = Router();
router.use(authMiddleware);
router.use(requireRole('Administrador', 'Vendedor'));

router.get('/', ventasController.listar); // Pantalla "Historial de transacciones" (tabla con filtros)
router.get('/:id', ventasController.obtenerComprobante); // BOTÓN: "Emitir recibo" / "Ver" (recibo imprimible)
router.post('/', ventasController.registrar); // BOTÓN: "Registrar venta y emitir recibo" (desde Carrito)
router.post('/:id/anular', requireRole('Administrador'), ventasController.anular); // BOTÓN: "Anular venta" -> "Confirmar anulación"

export default router;
