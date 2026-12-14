
// SECCIÓN DEL MENÚ: PROVEEDORES Y ABASTECIMIENTO

import { asyncHandler } from '../utils/http.js';
import { toCompraFilterDTO, toRegistrarCompraDTO } from '../dto/compras.dto.js';
import { comprasService } from '../services/compras.service.js';

/** Controlador de compras / reposiciones de almacén (CU-16) */
export const comprasController = {
  listar: asyncHandler(async (req, res) => {
    const filters = toCompraFilterDTO(req.query);
    const rows = await comprasService.list(filters);
    res.json(rows);
  }),

  obtenerPorId: asyncHandler(async (req, res) => {
    const compra = await comprasService.getById(req.params.id);
    res.json(compra);
  }),

  registrar: asyncHandler(async (req, res) => {
    const dto = toRegistrarCompraDTO(req.body);
    const result = await comprasService.registrar(dto, req.user.id_usuario);
    res.status(201).json(result);
  }),
};
