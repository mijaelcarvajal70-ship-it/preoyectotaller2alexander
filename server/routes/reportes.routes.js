// ============================================================================
// SECCIÓN DEL MENÚ: REPORTES Y EXPORTACIÓN
// PANTALLA DEL FRONTEND: Generar y exportar reportes (/reportes -> ReportesView.vue)
// PESTAÑAS Y BOTONES: "Generar reporte de ventas", "Generar reporte de inventarios",
//                     "Generar reporte de flujo y rotación de productos", "Filtrar", "Actualizar", "Calcular"
// CAPA: Rutas -> server/controllers/reportes.controller.js
// ============================================================================
import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth.js';
import { reportesController } from '../controllers/reportes.controller.js';

const router = Router();
router.use(authMiddleware);

router.get('/ventas', requireRole('Administrador'), reportesController.ventas); // PESTAÑA: "Generar reporte de ventas" / BOTÓN: "Filtrar"
router.get('/inventarios', requireRole('Administrador', 'Almacenero'), reportesController.inventarios); // PESTAÑA: "Generar reporte de inventarios" / BOTÓN: "Actualizar"
router.get('/rotacion', requireRole('Administrador'), reportesController.rotacion); // PESTAÑA: "Generar reporte de flujo y rotación de productos" / BOTÓN: "Calcular"

export default router;
