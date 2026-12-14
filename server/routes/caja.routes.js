// ============================================================================
// SECCIÓN DEL MENÚ: VENTAS, FACTURACIÓN Y CAJA
// PANTALLA DEL FRONTEND: Consultar flujo de caja diario (/caja-diaria -> CajaDiariaView.vue)
// CONTROLES Y BOTONES: Selector de fecha, "Imprimir resumen", "Ver" (recibo)
// CAPA: Rutas -> server/controllers/caja.controller.js
// ============================================================================
import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth.js';
import { cajaController } from '../controllers/caja.controller.js';

const router = Router();
router.use(authMiddleware);

router.get('/diario', requireRole('Administrador', 'Vendedor'), cajaController.diario); // Datos completos de flujo de caja diario

export default router;
