import { asyncHandler } from '../utils/http.js';

/** Fábrica de controladores para catálogos simples (Categorías, Marcas) */
export function createNamedCatalogController(service, toDto) {
  return {
    listar: asyncHandler(async (req, res) => {
      const data = await service.list({ todos: Boolean(req.query.todos) });
      res.json(data);
    }),

    crear: asyncHandler(async (req, res) => {
      const dto = toDto(req.body);
      const created = await service.create(dto);
      res.status(201).json(created);
    }),

    actualizar: asyncHandler(async (req, res) => {
      const dto = toDto(req.body);
      const updated = await service.update(req.params.id, dto);
      res.json(updated);
    }),

    toggleEstado: asyncHandler(async (req, res) => {
      const updated = await service.toggleEstado(req.params.id);
      res.json(updated);
    }),
  };
}
