// ============================================================================
// SECCIÓN DEL MENÚ: INVENTARIOS Y ALMACÉN
// PANTALLAS DEL FRONTEND:
//   - Existencias y movimientos (/inventario -> InventarioView.vue)
//   - Historial de movimientos (Kardex) (/kardex -> KardexView.vue)
// BOTONES: "Visualizar alertas de stock mínimo", "Registrar movimiento" -> "Guardar", "Kardex"
// CAPA: Servicio -> actualiza stock_actual con bloqueo FOR UPDATE y asienta en movimiento_inventario
// ============================================================================
import { pool, query } from '../db.js';
import { AppError } from '../utils/http.js';

/** Servicio de control de inventario, alertas y Kardex (CU-09, CU-10, CU-11, CU-13) */
export const inventarioService = {
  /** Resumen numérico del inventario activo (normal, bajo mínimo, agotados y valorización) */
  async getResumen() {
    const { rows } = await query(`
      SELECT
        COUNT(*) AS total_productos,
        COUNT(CASE WHEN stock_actual = 0 THEN 1 END) AS productos_agotados,
        COUNT(CASE WHEN stock_actual > 0 AND stock_actual <= stock_minimo THEN 1 END) AS productos_bajo_minimo,
        COUNT(CASE WHEN stock_actual > stock_minimo THEN 1 END) AS productos_stock_normal,
        COALESCE(SUM(stock_actual * precio_compra), 0) AS valor_inventario_costo,
        COALESCE(SUM(stock_actual * precio_venta), 0) AS valor_inventario_venta
      FROM producto
      WHERE estado = true
    `);
    return rows[0];
  },

  /** Lista de autopartes cuya existencia está en 0 o igual/debajo del stock mínimo (CU-13) */
  async getAlertas() {
    const { rows } = await query(`
      SELECT p.id_producto, p.codigo, p.codigo_barras, p.nombre, p.stock_actual, p.stock_minimo, p.precio_venta,
             c.nombre AS categoria_nombre, m.nombre AS marca_nombre,
             (p.stock_minimo - p.stock_actual) AS faltante_reposicion,
             CASE
               WHEN p.stock_actual = 0 THEN 'AGOTADO'
               WHEN p.stock_actual <= p.stock_minimo THEN 'BAJO_MINIMO'
               ELSE 'NORMAL'
             END AS nivel_alerta
      FROM producto p
      INNER JOIN categoria c ON p.id_categoria = c.id_categoria
      INNER JOIN marca m ON p.id_marca = m.id_marca
      WHERE p.estado = true AND p.stock_actual <= p.stock_minimo
      ORDER BY p.stock_actual ASC, (p.stock_minimo - p.stock_actual) DESC
    `);
    return rows;
  },

  /**
   * Registra un movimiento manual de inventario en transacción ACID (CU-10):
   * - ENTRADA / DEVOLUCION: suma unidades al stock actual.
   * - SALIDA: resta unidades validando disponibilidad.
   * - AJUSTE: fija el conteo físico exacto (permite 0) y guarda la diferencia positiva en Kardex.
   */
  async registrarMovimiento({ id_producto, tipo_movimiento, cantidad, motivo }, idUsuario) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const { rows: prodRows } = await client.query(
        'SELECT id_producto, nombre, stock_actual, stock_minimo FROM producto WHERE id_producto = $1 FOR UPDATE',
        [id_producto]
      );
      if (prodRows.length === 0) {
        throw new AppError(404, 'Producto no encontrado');
      }

      const prod = prodRows[0];
      const stockAnterior = prod.stock_actual;
      let stockNuevo = stockAnterior;
      let cantidadMovimiento = cantidad;

      if (tipo_movimiento === 'ENTRADA' || tipo_movimiento === 'DEVOLUCION') {
        stockNuevo = stockAnterior + cantidad;
      } else if (tipo_movimiento === 'SALIDA') {
        if (cantidad > stockAnterior) {
          throw new AppError(400, `Stock insuficiente. Disponible actual: ${stockAnterior}, salida solicitada: ${cantidad}`);
        }
        stockNuevo = stockAnterior - cantidad;
      } else if (tipo_movimiento === 'AJUSTE') {
        if (cantidad === stockAnterior) {
          throw new AppError(400, `El stock físico ingresado (${cantidad}) es igual al stock actual en sistema.`);
        }
        stockNuevo = cantidad;
        cantidadMovimiento = Math.abs(stockNuevo - stockAnterior);
      }

      await client.query('UPDATE producto SET stock_actual = $1 WHERE id_producto = $2', [stockNuevo, id_producto]);

      const { rows: movRows } = await client.query(
        `INSERT INTO movimiento_inventario
         (id_producto, id_usuario, tipo_movimiento, cantidad, motivo, stock_anterior, stock_nuevo)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [id_producto, idUsuario, tipo_movimiento, cantidadMovimiento, motivo, stockAnterior, stockNuevo]
      );

      await client.query('COMMIT');
      return {
        message: 'Movimiento registrado con éxito.',
        movimiento: movRows[0],
        producto: {
          id_producto: prod.id_producto,
          nombre: prod.nombre,
          stock_anterior: stockAnterior,
          stock_actual: stockNuevo,
          es_alerta_minimo: stockNuevo <= prod.stock_minimo,
        },
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /** Consulta el libro Kardex cronológico completo de una autoparte (CU-11) */
  async getKardex(idProducto) {
    const { rows: prod } = await query(
      'SELECT id_producto, codigo, nombre, stock_actual, stock_minimo FROM producto WHERE id_producto = $1',
      [idProducto]
    );
    if (prod.length === 0) {
      throw new AppError(404, 'Producto no encontrado');
    }

    const { rows: movimientos } = await query(
      `SELECT m.*, u.nombre AS usuario_nombre, u.apellido AS usuario_apellido, u.username
       FROM movimiento_inventario m
       INNER JOIN usuario u ON m.id_usuario = u.id_usuario
       WHERE m.id_producto = $1
       ORDER BY m.fecha DESC, m.id_movimiento DESC`,
      [idProducto]
    );

    return {
      producto: prod[0],
      movimientos,
    };
  },
};
