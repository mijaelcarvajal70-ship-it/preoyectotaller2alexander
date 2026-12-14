
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS

import { createNamedCatalogController } from './_catalog.controller.js';
import { toCategoriaRequestDTO } from '../dto/categorias.dto.js';
import { categoriasService } from '../services/categorias.service.js';

/** Controlador de categorías de repuestos (CU-05) */
export const categoriasController = createNamedCatalogController(categoriasService, toCategoriaRequestDTO);
