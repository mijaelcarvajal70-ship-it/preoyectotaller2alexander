
// SECCIÓN DEL MENÚ: INVENTARIOS Y ALMACÉN

import { asyncHandler } from '../utils/http.js';
import { toMovimientoRequestDTO } from '../dto/inventario.dto.js';
import { inventarioService } from '../services/inventario.service.js';

/** Controlador de control de inventarios, alertas y Kardex (CU-09, CU-10, CU-11, CU-13) */
export const inventarioController = {
  resumen: asyncHandler(async (req, res) => {
    const data = await inventarioService.getResumen();
    res.json(data);
  }),

  alertas: asyncHandler(async (req, res) => {
    const rows = await inventarioService.getAlertas();
    res.json(rows);
  }),

  registrarMovimiento: asyncHandler(async (req, res) => {
    const dto = toMovimientoRequestDTO(req.body);
    const result = await inventarioService.registrarMovimiento(dto, req.user.id_usuario);
    res.status(201).json(result);
  }),

  kardex: asyncHandler(async (req, res) => {
    const result = await inventarioService.getKardex(req.params.id_producto);
    res.json(result);
  }),
};
