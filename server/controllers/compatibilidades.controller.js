
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS


import { asyncHandler } from '../utils/http.js';
import { toCompatibilidadRequestDTO } from '../dto/compatibilidades.dto.js';
import { compatibilidadesService } from '../services/compatibilidades.service.js';

/** Controlador de compatibilidad entre autopartes y vehículos (CU-07) */
export const compatibilidadesController = {
  listarPorProducto: asyncHandler(async (req, res) => {
    const rows = await compatibilidadesService.listByProducto(req.params.id);
    res.json(rows);
  }),

  asignar: asyncHandler(async (req, res) => {
    const dto = toCompatibilidadRequestDTO(req.body);
    const saved = await compatibilidadesService.upsert(dto);
    res.status(201).json(saved);
  }),

  eliminar: asyncHandler(async (req, res) => {
    const result = await compatibilidadesService.remove(req.params.id);
    res.json(result);
  }),
};
