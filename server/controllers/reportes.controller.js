
// SECCIÓN DEL MENÚ: REPORTES Y EXPORTACIÓN

import { asyncHandler } from '../utils/http.js';
import {
  toReporteInventariosFilterDTO,
  toReporteRotacionFilterDTO,
  toReporteVentasFilterDTO,
} from '../dto/reportes.dto.js';
import { reportesService } from '../services/reportes.service.js';

/** Controlador de reportes consolidados (CU-26, CU-27, CU-28) */
export const reportesController = {
  ventas: asyncHandler(async (req, res) => {
    const filters = toReporteVentasFilterDTO(req.query);
    const data = await reportesService.getVentas(filters);
    res.json(data);
  }),

  inventarios: asyncHandler(async (req, res) => {
    const filters = toReporteInventariosFilterDTO(req.query);
    const data = await reportesService.getInventarios(filters);
    res.json(data);
  }),

  rotacion: asyncHandler(async (req, res) => {
    const filters = toReporteRotacionFilterDTO(req.query);
    const data = await reportesService.getRotacion(filters);
    res.json(data);
  }),
};
