
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS

import { createNamedCatalogController } from './_catalog.controller.js';
import { toMarcaRequestDTO } from '../dto/marcas.dto.js';
import { marcasService } from '../services/marcas.service.js';

/** Controlador de marcas de repuestos */
export const marcasController = createNamedCatalogController(marcasService, toMarcaRequestDTO);
