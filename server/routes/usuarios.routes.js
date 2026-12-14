// ============================================================================
// SECCIÓN DEL MENÚ: SEGURIDAD Y ACCESO
// PANTALLA DEL FRONTEND: Gestionar usuarios y roles (/usuarios -> UsuariosView.vue)
// PESTAÑAS Y BOTONES: "Registrar usuario", "Gestionar usuarios", "Gestionar roles y permisos",
//                     "Editar", "Desactivar" / "Activar", "Guardar"
// CAPA: Rutas -> server/controllers/usuarios.controller.js (Exclusivo Administrador)
// ============================================================================
import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth.js';
import { rolesController, usuariosController } from '../controllers/usuarios.controller.js';

// Sub-enrutador de Roles (/api/roles)
export const rolesRouter = Router();
rolesRouter.use(authMiddleware);
rolesRouter.use(requireRole('Administrador'));

rolesRouter.get('/', rolesController.listar); // PESTAÑA: "Gestionar roles y permisos"
rolesRouter.put('/:id', rolesController.actualizar); // BOTÓN: "Editar" -> "Guardar" (rol)

// Enrutador principal de Usuarios (/api/usuarios)
const router = Router();
router.use(authMiddleware);
router.use(requireRole('Administrador'));

router.get('/', usuariosController.listar); // PESTAÑA: "Gestionar usuarios"
router.post('/', usuariosController.crear); // BOTÓN: "Registrar usuario" -> "Guardar"
router.put('/:id', usuariosController.actualizar); // BOTÓN: "Editar" -> "Guardar" (usuario)
router.patch('/:id/toggle', usuariosController.toggleEstado); // BOTÓN: "Desactivar" / "Activar"

export default router;
