
// SECCIÓN DEL MENÚ: CLIENTES

import { asyncHandler } from '../utils/http.js';
import { toClienteFilterDTO, toClienteRequestDTO } from '../dto/clientes.dto.js';
import { clientesService } from '../services/clientes.service.js';

/** Controlador de clientes e historial de compras (CU-17, CU-18, CU-19) */
export const clientesController = {
  listar: asyncHandler(async (req, res) => {
    const filters = toClienteFilterDTO(req.query);
    const rows = await clientesService.list(filters);
    res.json(rows);
  }),

  obtenerPorId: asyncHandler(async (req, res) => {
    const result = await clientesService.getByIdWithHistorial(req.params.id);
    res.json(result);
  }),

  crear: asyncHandler(async (req, res) => {
    const dto = toClienteRequestDTO(req.body, false);
    const created = await clientesService.create(dto);
    res.status(201).json(created);
  }),

  actualizar: asyncHandler(async (req, res) => {
    const dto = toClienteRequestDTO(req.body, true);
    const updated = await clientesService.update(req.params.id, dto);
    res.json(updated);
  }),
};
