// Middleware y utilidades de autenticación con tokens JWT (CU-01, RN-01, RN-02)
import jwt from 'jsonwebtoken';
import { query } from './db.js';

// Clave secreta para firmar y validar tokens de sesión
const JWT_SECRET = process.env.JWT_SECRET || 'autopartes_el_javi_secret_key_2026';

// Genera un token JWT con los datos esenciales del usuario autenticado (vigencia de 12 horas)
export function generateToken(user) {
  return jwt.sign(
    {
      id_usuario: user.id_usuario,
      username: user.username,
      nombre: user.nombre,
      apellido: user.apellido,
      id_rol: user.id_rol,
      rol_nombre: user.rol_nombre,
    },
    JWT_SECRET,
    { expiresIn: '12h' }
  );
}

// Middleware de seguridad: valida el token Bearer en cada petición y comprueba en BD que la cuenta siga activa
export async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Acceso no autorizado. Debe iniciar sesión.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    // Verificar en BD que la cuenta siga activa y con su rol vigente (RN-01, RN-02)
    const { rows } = await query(
      `SELECT u.id_usuario, u.nombre, u.apellido, u.username, u.estado, u.id_rol, r.nombre AS rol_nombre
       FROM usuario u
       INNER JOIN rol r ON u.id_rol = r.id_rol
       WHERE u.id_usuario = $1`,
      [decoded.id_usuario]
    );

    if (rows.length === 0 || !rows[0].estado) {
      return res.status(401).json({ error: 'Su cuenta ha sido desactivada o no existe.' });
    }

    // Adjunta los datos actualizados del usuario al objeto req para usarlos en controladores y servicios
    req.user = rows[0];
    next();
  } catch {
    return res.status(401).json({ error: 'Sesión expirada o token inválido.' });
  }
}

// Middleware de autorización por rol (RBAC): permite el paso solo a los roles indicados o al Administrador
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'No autenticado.' });
    }
    const userRole = req.user.rol_nombre;
    if (!allowedRoles.includes(userRole) && userRole !== 'Administrador') {
      return res.status(403).json({
        error: `Acceso denegado. Se requiere uno de los siguientes roles: ${allowedRoles.join(', ')}`,
      });
    }
    next();
  };
}
