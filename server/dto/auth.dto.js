// ============================================================================
// PANTALLA DEL FRONTEND: Iniciar sesión (/login -> LoginView.vue)
// BOTONES: "Iniciar sesión", "Administrador", "Vendedor", "Almacenero"
// CAPA: DTO -> valida credenciales de entrada y formatea datos del usuario sin contraseña
// ============================================================================
import { AppError } from '../utils/http.js';

/** DTO de entrada para inicio de sesión (CU-01) */
export function toLoginRequestDTO(body) {
  const username = body?.username;
  const password = body?.password;
  if (!username || !password) {
    throw new AppError(400, 'Debe ingresar usuario y contraseña.');
  }
  return {
    username: String(username).trim(),
    password: String(password),
  };
}

/** DTO de respuesta de usuario autenticado (sin contraseña) */
export function toAuthUserDTO(user) {
  return {
    id_usuario: user.id_usuario,
    nombre: user.nombre,
    apellido: user.apellido,
    username: user.username,
    id_rol: user.id_rol,
    rol_nombre: user.rol_nombre,
  };
}

/** DTO de respuesta para perfil /me */
export function toAuthProfileDTO(user) {
  return {
    ...toAuthUserDTO(user),
    estado: user.estado,
  };
}
