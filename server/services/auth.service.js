// ============================================================================
// PANTALLA DEL FRONTEND: Iniciar sesión (/login -> LoginView.vue)
// BOTONES: "Iniciar sesión", "Administrador", "Vendedor", "Almacenero"
// CAPA: Servicio -> verifica credenciales bcrypt contra PostgreSQL (tabla usuario/rol) y emite JWT
// ============================================================================
import bcrypt from 'bcryptjs';
import { query } from '../db.js';
import { generateToken } from '../auth.js';
import { AppError } from '../utils/http.js';
import { toAuthProfileDTO, toAuthUserDTO } from '../dto/auth.dto.js';

/** Servicio de autenticación y sesión (CU-01, CU-02) */
export const authService = {
  async login({ username, password }) {
    const { rows } = await query(
      `SELECT u.id_usuario, u.nombre, u.apellido, u.username, u.password, u.estado, u.id_rol, r.nombre AS rol_nombre
       FROM usuario u
       INNER JOIN rol r ON u.id_rol = r.id_rol
       WHERE LOWER(u.username) = LOWER($1)`,
      [username]
    );

    if (rows.length === 0) {
      throw new AppError(401, 'Credenciales incorrectas.');
    }

    const user = rows[0];
    if (!user.estado) {
      throw new AppError(403, 'Esta cuenta se encuentra desactivada. Contacte al Administrador.');
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      throw new AppError(401, 'Credenciales incorrectas.');
    }

    const token = generateToken(user);
    return {
      message: 'Inicio de sesión exitoso',
      token,
      user: toAuthUserDTO(user),
    };
  },

  async getCurrentUser(idUsuario) {
    const { rows } = await query(
      `SELECT u.id_usuario, u.nombre, u.apellido, u.username, u.estado, u.id_rol, r.nombre AS rol_nombre
       FROM usuario u
       INNER JOIN rol r ON u.id_rol = r.id_rol
       WHERE u.id_usuario = $1`,
      [idUsuario]
    );
    if (rows.length === 0) {
      throw new AppError(404, 'Usuario no encontrado.');
    }
    return toAuthProfileDTO(rows[0]);
  },
};
