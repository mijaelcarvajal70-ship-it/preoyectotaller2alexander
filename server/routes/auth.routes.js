
// PANTALLA DEL FRONTEND: Iniciar sesión (/login -> LoginView.vue)
// BOTONES QUE ATIENDE: "Iniciar sesión", "Administrador", "Vendedor", "Almacenero"
// CAPA: Rutas -> server/controllers/auth.controller.js

import { Router } from 'express';
import { authMiddleware } from '../auth.js';
import { authController } from '../controllers/auth.controller.js';

const router = Router();

// PANTALLA: Iniciar sesion BOToN: "Iniciar sesión" (y botones de acceso rápido por rol)
router.post('/login', authController.login);

// [BARRA SUPERIOR / MENÚ] BOTÓN: "Cerrar sesión"
router.post('/logout', authMiddleware, authController.logout);

// Verificación automática del usuario logueado al recargar la página
router.get('/me', authMiddleware, authController.me);

export default router;
