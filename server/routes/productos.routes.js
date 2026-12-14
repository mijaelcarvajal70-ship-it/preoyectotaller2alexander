
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS / INVENTARIOS Y ALMACÉN
// PANTALLAS DEL FRONTEND:
//   - Autopartes y compatibilidad (/catalogo -> CatalogoView.vue)
//   - Existencias y movimientos (/inventario -> InventarioView.vue)
//   - Carrito y registrar venta (/punto-venta -> PuntoVentaView.vue)
// BOTONES: "Registrar autoparte", "Editar", "Dar de baja"/"Activar", "Mostrar dados de baja",
//          "Configurar umbral de stock mínimo" (engranaje) -> "Guardar"
// CAPA: Rutas -> server/controllers/productos.controller.js

import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth.js';
import { productosController } from '../controllers/productos.controller.js';

const router = Router();
router.use(authMiddleware);

router.get('/', productosController.listar); // Tablas de Autopartes, Existencias y Carrito
router.get('/buscar-compatibilidad', productosController.buscarCompatibilidad); // Buscador Marca/Modelo/Año (Catalogo y Carrito)
router.get('/:id', productosController.obtenerPorId); // Detalle completo de una autoparte
router.post('/', requireRole('Administrador', 'Almacenero'), productosController.crear); // BOTÓN: "Registrar autoparte" -> "Guardar"
router.put('/:id', requireRole('Administrador', 'Almacenero'), productosController.actualizar); // BOTÓN: "Editar" -> "Guardar"
router.put('/:id/stock-minimo', requireRole('Administrador', 'Almacenero'), productosController.actualizarStockMinimo); // BOTÓN: Configurar umbral -> "Guardar"
router.patch('/:id/toggle', requireRole('Administrador', 'Almacenero'), productosController.toggleEstado); // BOTÓN: "Dar de baja" / "Activar"

export default router;
