
// SECCIÓN DEL MENÚ: SEGURIDAD Y ACCESO

import { asyncHandler } from '../utils/http.js';
import { toCreateUsuarioDTO, toUpdateRolDTO, toUpdateUsuarioDTO } from '../dto/usuarios.dto.js';
import { rolesService, usuariosService } from '../services/usuarios.service.js';

/** Controlador de roles (CU-04) */
export const rolesController = {
  listar: asyncHandler(async (req, res) => {
    const roles = await rolesService.list();
    res.json(roles);
  }),

  actualizar: asyncHandler(async (req, res) => {
    const dto = toUpdateRolDTO(req.body);
    const rol = await rolesService.update(req.params.id, dto);
    res.json(rol);
  }),
};

/** Controlador de gestión de usuarios (CU-03) */
export const usuariosController = {
  listar: asyncHandler(async (req, res) => {
    const usuarios = await usuariosService.list();
    res.json(usuarios);
  }),

  crear: asyncHandler(async (req, res) => {
    const dto = toCreateUsuarioDTO(req.body);
    const created = await usuariosService.create(dto);
    res.status(201).json(created);
  }),

  actualizar: asyncHandler(async (req, res) => {
    const dto = toUpdateUsuarioDTO(req.body);
    const result = await usuariosService.update(req.params.id, dto);
    res.json(result);
  }),

  toggleEstado: asyncHandler(async (req, res) => {
    const result = await usuariosService.toggleEstado(req.params.id, req.user.id_usuario);
    res.json(result);
  }),
};
