
// PANTALLA DEL FRONTEND: Iniciar sesión (/login -> LoginView.vue)
// BOTONES: "Iniciar sesión", "Administrador", "Vendedor", "Almacenero", "Cerrar sesión"
// CAPA: Controlador -> usa server/dto/auth.dto.js y server/services/auth.service.js

import { asyncHandler } from '../utils/http.js';
import { toLoginRequestDTO } from '../dto/auth.dto.js';
import { authService } from '../services/auth.service.js';

/** Controlador de autenticación y sesión (CU-01, CU-02) */
export const authController = {
  login: asyncHandler(async (req, res) => {
    const dto = toLoginRequestDTO(req.body);
    const result = await authService.login(dto);
    res.json(result);
  }),

  logout: (req, res) => {
    res.json({ message: 'Sesión cerrada correctamente.' });
  },

  me: asyncHandler(async (req, res) => {
    const user = await authService.getCurrentUser(req.user.id_usuario);
    res.json(user);
  }),
};
