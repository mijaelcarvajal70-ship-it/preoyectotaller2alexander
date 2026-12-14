
// SECCIÓN DEL MENÚ: VENTAS, FACTURACIÓN Y CAJA

import { asyncHandler } from '../utils/http.js';
import { toAnularVentaDTO, toRegistrarVentaDTO, toVentaFilterDTO } from '../dto/ventas.dto.js';
import { metodosPagoService, ventasService } from '../services/ventas.service.js';

/** Controlador de métodos de pago disponibles */
export const metodosPagoController = {
  listar: asyncHandler(async (req, res) => {
    const rows = await metodosPagoService.listActivos();
    res.json(rows);
  }),
};

/** Controlador de ventas, comprobantes y anulaciones (CU-21, CU-22, CU-23, CU-24) */
export const ventasController = {
  listar: asyncHandler(async (req, res) => {
    const filters = toVentaFilterDTO(req.query);
    const rows = await ventasService.list(filters);
    res.json(rows);
  }),

  obtenerComprobante: asyncHandler(async (req, res) => {
    const comprobante = await ventasService.getComprobanteById(req.params.id);
    res.json(comprobante);
  }),

  registrar: asyncHandler(async (req, res) => {
    const dto = toRegistrarVentaDTO(req.body);
    const result = await ventasService.registrar(dto, req.user.id_usuario);
    res.status(201).json(result);
  }),

  anular: asyncHandler(async (req, res) => {
    const dto = toAnularVentaDTO(req.body);
    const result = await ventasService.anular(req.params.id, dto, req.user.id_usuario);
    res.json(result);
  }),
};
