
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS / INVENTARIOS Y ALMACÉN

import { asyncHandler } from '../utils/http.js';
import {
  toCompatibilidadSearchDTO,
  toCreateProductoDTO,
  toProductoFilterDTO,
  toStockMinimoDTO,
  toUpdateProductoDTO,
} from '../dto/productos.dto.js';
import { productosService } from '../services/productos.service.js';

/** Controlador de autopartes y compatibilidad (CU-07, CU-08, CU-09, CU-12) */
export const productosController = {
  listar: asyncHandler(async (req, res) => {
    const filters = toProductoFilterDTO(req.query);
    const rows = await productosService.list(filters);
    res.json(rows);
  }),

  buscarCompatibilidad: asyncHandler(async (req, res) => {
    const filters = toCompatibilidadSearchDTO(req.query);
    const rows = await productosService.searchByCompatibilidad(filters);
    res.json(rows);
  }),

  obtenerPorId: asyncHandler(async (req, res) => {
    const producto = await productosService.getById(req.params.id);
    res.json(producto);
  }),

  crear: asyncHandler(async (req, res) => {
    const dto = toCreateProductoDTO(req.body);
    const created = await productosService.create(dto, req.user.id_usuario);
    res.status(201).json(created);
  }),

  actualizar: asyncHandler(async (req, res) => {
    const dto = toUpdateProductoDTO(req.body);
    const updated = await productosService.update(req.params.id, dto);
    res.json(updated);
  }),

  actualizarStockMinimo: asyncHandler(async (req, res) => {
    const dto = toStockMinimoDTO(req.body);
    const result = await productosService.updateStockMinimo(req.params.id, dto);
    res.json(result);
  }),

  toggleEstado: asyncHandler(async (req, res) => {
    const updated = await productosService.toggleEstado(req.params.id);
    res.json(updated);
  }),
};
