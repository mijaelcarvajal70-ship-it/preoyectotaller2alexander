// ============================================================================
// SECCIÓN DEL MENÚ: SEGURIDAD Y ACCESO
// PANTALLA DEL FRONTEND: Gestionar usuarios y roles (/usuarios -> UsuariosView.vue)
// PESTAÑAS Y BOTONES: "Registrar usuario", "Gestionar usuarios", "Gestionar roles y permisos",
//                     "Editar", "Desactivar" / "Activar", "Guardar"
// CAPA: Servicio -> ejecuta consultas SQL en tablas usuario y rol de PostgreSQL
// ============================================================================
import bcrypt from 'bcryptjs';
import { query } from '../db.js';
import { AppError } from '../utils/http.js';

/** Servicio de roles de acceso (CU-04) */
export const rolesService = {
  async list() {
    const { rows } = await query('SELECT id_rol, nombre, descripcion, estado FROM rol ORDER BY id_rol ASC');
    return rows;
  },

  async update(id, { descripcion, estado }) {
    const { rows } = await query(
      'UPDATE rol SET descripcion = $1, estado = COALESCE($2, estado) WHERE id_rol = $3 RETURNING *',
      [descripcion, estado, id]
    );
    if (rows.length === 0) {
      throw new AppError(404, 'Rol no encontrado');
    }
    return rows[0];
  },
};

/** Servicio de administración de usuarios del sistema (CU-03) */
export const usuariosService = {
  async list() {
    const { rows } = await query(`
      SELECT u.id_usuario, u.id_rol, u.nombre, u.apellido, u.username, u.estado,
             r.nombre AS rol_nombre, r.descripcion AS rol_descripcion
      FROM usuario u
      INNER JOIN rol r ON u.id_rol = r.id_rol
      ORDER BY u.id_usuario ASC
    `);
    return rows;
  },

  async create({ nombre, apellido, username, password, id_rol }) {
    const { rows: existing } = await query(
      'SELECT id_usuario FROM usuario WHERE LOWER(username) = LOWER($1)',
      [username]
    );
    if (existing.length > 0) {
      throw new AppError(400, 'El nombre de usuario ya está en uso.');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const { rows } = await query(
      `INSERT INTO usuario (nombre, apellido, username, password, id_rol, estado)
       VALUES ($1, $2, $3, $4, $5, true)
       RETURNING id_usuario, nombre, apellido, username, id_rol, estado`,
      [nombre, apellido, username, hashedPassword, id_rol]
    );
    return rows[0];
  },

  async update(id, { nombre, apellido, username, id_rol, password }) {
    const { rows: dup } = await query(
      'SELECT id_usuario FROM usuario WHERE LOWER(username) = LOWER($1) AND id_usuario != $2',
      [username, id]
    );
    if (dup.length > 0) {
      throw new AppError(400, 'El nombre de usuario ya pertenece a otra persona.');
    }

    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      await query(
        `UPDATE usuario SET nombre = $1, apellido = $2, username = $3, id_rol = $4, password = $5 WHERE id_usuario = $6`,
        [nombre, apellido, username, id_rol, hashedPassword, id]
      );
    } else {
      await query(
        `UPDATE usuario SET nombre = $1, apellido = $2, username = $3, id_rol = $4 WHERE id_usuario = $5`,
        [nombre, apellido, username, id_rol, id]
      );
    }

    return { message: 'Usuario actualizado correctamente.' };
  },

  async toggleEstado(id, currentUserId) {
    if (parseInt(id, 10) === currentUserId) {
      throw new AppError(400, 'No puede desactivar su propio usuario actual.');
    }

    const { rows } = await query(
      'UPDATE usuario SET estado = NOT estado WHERE id_usuario = $1 RETURNING id_usuario, estado, username',
      [id]
    );
    if (rows.length === 0) {
      throw new AppError(404, 'Usuario no encontrado');
    }

    return {
      message: `Estado de ${rows[0].username} cambiado a ${rows[0].estado ? 'Activo' : 'Inactivo'}`,
      usuario: rows[0],
    };
  },
};
