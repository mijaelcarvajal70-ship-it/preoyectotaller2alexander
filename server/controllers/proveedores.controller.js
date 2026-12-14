
// SECCIÓN DEL MENÚ: PROVEEDORES Y ABASTECIMIENTO

import { asyncHandler } from '../utils/http.js';
import {
  toProductoProveedorDTO,
  toProductoProveedorFilterDTO,
  toProveedorRequestDTO,
} from '../dto/proveedores.dto.js';
import { proveedoresService } from '../services/proveedores.service.js';

/** Controlador de proveedores y vinculación de autopartes (CU-14, CU-15) */
export const proveedoresController = {
  listar: asyncHandler(async (req, res) => {
    const rows = await proveedoresService.list({ todos: Boolean(req.query.todos) });
    res.json(rows);
  }),

  crear: asyncHandler(async (req, res) => {
    const dto = toProveedorRequestDTO(req.body, false);
    const created = await proveedoresService.create(dto);
    res.status(201).json(created);
  }),

  actualizar: asyncHandler(async (req, res) => {
    const dto = toProveedorRequestDTO(req.body, true);
    const updated = await proveedoresService.update(req.params.id, dto);
    res.json(updated);
  }),

  toggleEstado: asyncHandler(async (req, res) => {
    const updated = await proveedoresService.toggleEstado(req.params.id);
    res.json(updated);
  }),

  listarProductos: asyncHandler(async (req, res) => {
    const filters = toProductoProveedorFilterDTO(req.query);
    const rows = await proveedoresService.listProductosAsociados(filters);
    res.json(rows);
  }),

  asociarProducto: asyncHandler(async (req, res) => {
    const dto = toProductoProveedorDTO(req.body);
    const saved = await proveedoresService.upsertProductoAsociado(dto);
    res.status(201).json(saved);
  }),

  eliminarProductoAsociado: asyncHandler(async (req, res) => {
    const result = await proveedoresService.removeProductoAsociado(req.params.id);
    res.json(result);
  }),
};
