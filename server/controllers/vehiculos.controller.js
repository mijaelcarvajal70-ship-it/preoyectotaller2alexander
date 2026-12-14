
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS

import { asyncHandler } from '../utils/http.js';
import { toVehiculoFilterDTO, toVehiculoRequestDTO } from '../dto/vehiculos.dto.js';
import { vehiculosService } from '../services/vehiculos.service.js';

/** Controlador de catálogo de vehículos (CU-06) */
export const vehiculosController = {
  listar: asyncHandler(async (req, res) => {
    const filters = toVehiculoFilterDTO(req.query);
    const rows = await vehiculosService.list(filters);
    res.json(rows);
  }),

  crear: asyncHandler(async (req, res) => {
    const dto = toVehiculoRequestDTO(req.body, false);
    const created = await vehiculosService.create(dto);
    res.status(201).json(created);
  }),

  actualizar: asyncHandler(async (req, res) => {
    const dto = toVehiculoRequestDTO(req.body, true);
    const updated = await vehiculosService.update(req.params.id, dto);
    res.json(updated);
  }),

  eliminar: asyncHandler(async (req, res) => {
    const result = await vehiculosService.remove(req.params.id);
    res.json(result);
  }),
};
