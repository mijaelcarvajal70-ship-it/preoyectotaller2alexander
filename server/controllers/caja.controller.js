
// SECCIÓN DEL MENÚ: VENTAS, FACTURACIÓN Y CAJA


import { asyncHandler } from '../utils/http.js';
import { toCajaDiarioQueryDTO } from '../dto/caja.dto.js';
import { cajaService } from '../services/caja.service.js';

/** Controlador de flujo de caja diario (CU-25) */
export const cajaController = {
  diario: asyncHandler(async (req, res) => {
    const dto = toCajaDiarioQueryDTO(req.query);
    const result = await cajaService.getDiario(dto);
    res.json(result);
  }),
};
