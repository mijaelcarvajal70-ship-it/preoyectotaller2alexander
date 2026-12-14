// ============================================================================
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS / INVENTARIOS Y ALMACÉN
// PANTALLAS DEL FRONTEND:
//   - Autopartes y compatibilidad (/catalogo -> CatalogoView.vue)
//   - Existencias y movimientos (/inventario -> InventarioView.vue)
//   - Carrito y registrar venta (/punto-venta -> PuntoVentaView.vue)
// BOTONES: "Registrar autoparte", "Editar", "Dar de baja"/"Activar", "Configurar umbral de stock mínimo"
// CAPA: Servicio -> consultas SQL en tabla producto, compatibilidad y asiento inicial en Kardex
// ============================================================================
import { pool, query } from '../db.js';
import { AppError } from '../utils/http.js';

/** Servicio de catálogo de autopartes y búsqueda por compatibilidad (CU-07, CU-08, CU-12) */
export const productosService = {
  async list({ search, id_categoria, id_marca, alerta_stock, solo_activos }) {
    let sql = `
      SELECT p.*,
             c.nombre AS categoria_nombre,
             m.nombre AS marca_nombre,
             (p.stock_actual <= p.stock_minimo) AS es_alerta_minimo,
             (p.stock_actual = 0) AS es_agotado,
             (SELECT COUNT(*) FROM compatibilidad comp WHERE comp.id_producto = p.id_producto) AS cantidad_compatibles,
             (SELECT STRING_AGG(v.marca || ' ' || v.modelo || COALESCE(' (' || v.anio || ')', ''), ', ' ORDER BY v.marca, v.modelo)
              FROM compatibilidad comp
              INNER JOIN vehiculo v ON comp.id_vehiculo = v.id_vehiculo
              WHERE comp.id_producto = p.id_producto) AS vehiculos_compatibles
      FROM producto p
      INNER JOIN categoria c ON p.id_categoria = c.id_categoria
      INNER JOIN marca m ON p.id_marca = m.id_marca
      WHERE 1=1
    `;
    const params = [];

    if (solo_activos) {
      sql += ' AND p.estado = true';
    }
    if (id_categoria) {
      params.push(id_categoria);
      sql += ` AND p.id_categoria = $${params.length}`;
    }
    if (id_marca) {
      params.push(id_marca);
      sql += ` AND p.id_marca = $${params.length}`;
    }
    if (alerta_stock) {
      sql += ' AND p.stock_actual <= p.stock_minimo';
    }
    if (search) {
      params.push(`%${search}%`);
      sql += ` AND (
        LOWER(p.codigo) LIKE LOWER($${params.length}) OR
        LOWER(COALESCE(p.codigo_barras, '')) LIKE LOWER($${params.length}) OR
        LOWER(p.nombre) LIKE LOWER($${params.length}) OR
        LOWER(c.nombre) LIKE LOWER($${params.length}) OR
        LOWER(m.nombre) LIKE LOWER($${params.length})
      )`;
    }

    sql += ' ORDER BY p.nombre ASC';
    const { rows } = await query(sql, params);
    return rows;
  },

  async searchByCompatibilidad({ vehiculo_marca, vehiculo_modelo, vehiculo_anio, id_categoria, q }) {
    let sql = `
      SELECT p.id_producto, p.id_categoria, p.id_marca, p.codigo, p.codigo_barras, p.nombre, p.descripcion,
             p.precio_compra, p.precio_venta, p.stock_actual, p.stock_minimo, p.estado,
             c.nombre AS categoria_nombre,
             m.nombre AS marca_nombre,
             COUNT(DISTINCT comp.id_compatibilidad) AS cantidad_compatibles,
             STRING_AGG(DISTINCT v.marca || ' ' || v.modelo || COALESCE(' (' || v.anio || ')', ''), ', ') AS vehiculos_compatibles
      FROM producto p
      INNER JOIN categoria c ON p.id_categoria = c.id_categoria
      INNER JOIN marca m ON p.id_marca = m.id_marca
      LEFT JOIN compatibilidad comp ON p.id_producto = comp.id_producto
      LEFT JOIN vehiculo v ON comp.id_vehiculo = v.id_vehiculo
      WHERE p.estado = true
    `;
    const params = [];

    if (id_categoria) {
      params.push(id_categoria);
      sql += ` AND p.id_categoria = $${params.length}`;
    }
    if (vehiculo_marca) {
      params.push(`%${vehiculo_marca}%`);
      sql += ` AND LOWER(v.marca) LIKE LOWER($${params.length})`;
    }
    if (vehiculo_modelo) {
      params.push(`%${vehiculo_modelo}%`);
      sql += ` AND LOWER(v.modelo) LIKE LOWER($${params.length})`;
    }
    if (vehiculo_anio) {
      params.push(vehiculo_anio);
      sql += ` AND v.anio = $${params.length}`;
    }
    if (q) {
      params.push(`%${q}%`);
      sql += ` AND (
        LOWER(p.codigo) LIKE LOWER($${params.length}) OR
        LOWER(COALESCE(p.codigo_barras, '')) LIKE LOWER($${params.length}) OR
        LOWER(p.nombre) LIKE LOWER($${params.length}) OR
        LOWER(c.nombre) LIKE LOWER($${params.length}) OR
        LOWER(m.nombre) LIKE LOWER($${params.length})
      )`;
    }

    sql += `
      GROUP BY p.id_producto, c.nombre, m.nombre
      ORDER BY p.stock_actual DESC, p.nombre ASC
      LIMIT 100
    `;
    const { rows } = await query(sql, params);
    return rows;
  },

  async getById(id) {
    const { rows: prodRows } = await query(
      `SELECT p.*, c.nombre AS categoria_nombre, m.nombre AS marca_nombre
       FROM producto p
       INNER JOIN categoria c ON p.id_categoria = c.id_categoria
       INNER JOIN marca m ON p.id_marca = m.id_marca
       WHERE p.id_producto = $1`,
      [id]
    );

    if (prodRows.length === 0) {
      throw new AppError(404, 'Autoparte no encontrada');
    }

    const { rows: compatRows } = await query(
      `SELECT c.id_compatibilidad, c.id_vehiculo, c.observaciones,
              v.marca, v.modelo, v.anio, v.version, v.motorizacion
       FROM compatibilidad c
       INNER JOIN vehiculo v ON c.id_vehiculo = v.id_vehiculo
       WHERE c.id_producto = $1
       ORDER BY v.marca, v.modelo, v.anio`,
      [id]
    );

    return {
      ...prodRows[0],
      compatibilidades: compatRows,
    };
  },

  /** Crea nueva autoparte, asocia compatibilidades iniciales y registra stock inicial en Kardex si es > 0 (CU-07) */
  async create(dto, idUsuario) {
    const { rows: dupCode } = await query(
      'SELECT id_producto FROM producto WHERE LOWER(codigo) = LOWER($1)',
      [dto.codigo]
    );
    if (dupCode.length > 0) {
      throw new AppError(400, 'El código de autoparte ya está registrado.');
    }

    if (dto.codigo_barras) {
      const { rows: dupBar } = await query(
        'SELECT id_producto FROM producto WHERE LOWER(codigo_barras) = LOWER($1)',
        [dto.codigo_barras]
      );
      if (dupBar.length > 0) {
        throw new AppError(400, 'El código de barras ya está registrado.');
      }
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const { rows } = await client.query(
        `INSERT INTO producto
         (id_categoria, id_marca, codigo, codigo_barras, nombre, descripcion, precio_compra, precio_venta, stock_actual, stock_minimo, estado)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true)
         RETURNING *`,
        [
          dto.id_categoria,
          dto.id_marca,
          dto.codigo,
          dto.codigo_barras,
          dto.nombre,
          dto.descripcion,
          dto.precio_compra,
          dto.precio_venta,
          dto.stock_actual,
          dto.stock_minimo,
        ]
      );

      const newProd = rows[0];

      for (const comp of dto.vehiculos_compatibles) {
        if (comp.id_vehiculo) {
          await client.query(
            `INSERT INTO compatibilidad (id_producto, id_vehiculo, observaciones)
             VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
            [newProd.id_producto, comp.id_vehiculo, comp.observaciones || null]
          );
        }
      }

      if (newProd.stock_actual > 0) {
        await client.query(
          `INSERT INTO movimiento_inventario (id_producto, id_usuario, tipo_movimiento, cantidad, motivo, stock_anterior, stock_nuevo)
           VALUES ($1, $2, 'ENTRADA', $3, 'Inventario inicial de registro', 0, $3)`,
          [newProd.id_producto, idUsuario, newProd.stock_actual]
        );
      }

      await client.query('COMMIT');
      return newProd;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /** Actualiza datos, precios, código único/barras y compatibilidades de una autoparte (CU-07) */
  async update(id, dto) {
    const { rows: dupCode } = await query(
      'SELECT id_producto FROM producto WHERE LOWER(codigo) = LOWER($1) AND id_producto != $2',
      [dto.codigo, id]
    );
    if (dupCode.length > 0) {
      throw new AppError(400, 'El código de autoparte ya está en uso por otro repuesto.');
    }

    if (dto.codigo_barras) {
      const { rows: dupBar } = await query(
        'SELECT id_producto FROM producto WHERE LOWER(codigo_barras) = LOWER($1) AND id_producto != $2',
        [dto.codigo_barras, id]
      );
      if (dupBar.length > 0) {
        throw new AppError(400, 'El código de barras ya pertenece a otro producto.');
      }
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const { rows } = await client.query(
        `UPDATE producto SET
           id_categoria = $1,
           id_marca = $2,
           codigo = $3,
           codigo_barras = $4,
           nombre = $5,
           descripcion = $6,
           precio_compra = $7,
           precio_venta = $8,
           stock_minimo = $9
         WHERE id_producto = $10
         RETURNING *`,
        [
          dto.id_categoria,
          dto.id_marca,
          dto.codigo,
          dto.codigo_barras,
          dto.nombre,
          dto.descripcion,
          dto.precio_compra,
          dto.precio_venta,
          dto.stock_minimo,
          id,
        ]
      );

      if (rows.length === 0) {
        throw new AppError(404, 'Producto no encontrado');
      }

      if (Array.isArray(dto.vehiculos_compatibles)) {
        await client.query('DELETE FROM compatibilidad WHERE id_producto = $1', [id]);
        for (const comp of dto.vehiculos_compatibles) {
          if (comp.id_vehiculo) {
            await client.query(
              `INSERT INTO compatibilidad (id_producto, id_vehiculo, observaciones)
               VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
              [id, comp.id_vehiculo, comp.observaciones || null]
            );
          }
        }
      }

      await client.query('COMMIT');
      return rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  async updateStockMinimo(id, { stock_minimo }) {
    const { rows } = await query(
      'UPDATE producto SET stock_minimo = $1 WHERE id_producto = $2 RETURNING id_producto, nombre, stock_actual, stock_minimo',
      [stock_minimo, id]
    );
    if (rows.length === 0) {
      throw new AppError(404, 'Producto no encontrado');
    }
    return {
      message: 'Umbral de stock mínimo actualizado',
      producto: rows[0],
    };
  },

  async toggleEstado(id) {
    const { rows } = await query('UPDATE producto SET estado = NOT estado WHERE id_producto = $1 RETURNING *', [id]);
    if (rows.length === 0) {
      throw new AppError(404, 'Producto no encontrado');
    }
    return rows[0];
  },
};
