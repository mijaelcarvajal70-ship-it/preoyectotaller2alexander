// ============================================================================
// SECCIÓN DEL MENÚ: SEGURIDAD Y ACCESO
// PANTALLA DEL FRONTEND: Gestionar usuarios y roles (/usuarios -> UsuariosView.vue)
// BOTONES: "Registrar usuario", "Editar", "Guardar"
// CAPA: DTO -> valida campos obligatorios de usuarios y roles
// ============================================================================
import { AppError } from '../utils/http.js';
import { optionalTrimmed, requireNonEmptyString } from './_helpers.js';

/** DTO de actualización de rol (CU-04) */
export function toUpdateRolDTO(body) {
  return {
    descripcion: optionalTrimmed(body?.descripcion),
    estado: body?.estado,
  };
}

/** DTO de creación de usuario (CU-03) */
export function toCreateUsuarioDTO(body) {
  const { nombre, apellido, username, password, id_rol } = body || {};
  if (!nombre || !apellido || !username || !password || !id_rol) {
    throw new AppError(400, 'Todos los campos son obligatorios.');
  }
  return {
    nombre: requireNonEmptyString(nombre, 'Todos los campos son obligatorios.'),
    apellido: requireNonEmptyString(apellido, 'Todos los campos son obligatorios.'),
    username: requireNonEmptyString(username, 'Todos los campos son obligatorios.'),
    password: String(password),
    id_rol,
  };
}

/** DTO de actualización de usuario (CU-03) */
export function toUpdateUsuarioDTO(body) {
  const { nombre, apellido, username, id_rol, password } = body || {};
  if (!nombre || !apellido || !username || !id_rol) {
    throw new AppError(400, 'Nombre, apellido, usuario y rol son obligatorios.');
  }
  return {
    nombre: requireNonEmptyString(nombre, 'Nombre, apellido, usuario y rol son obligatorios.'),
    apellido: requireNonEmptyString(apellido, 'Nombre, apellido, usuario y rol son obligatorios.'),
    username: requireNonEmptyString(username, 'Nombre, apellido, usuario y rol son obligatorios.'),
    id_rol,
    password: optionalTrimmed(password),
  };
}
