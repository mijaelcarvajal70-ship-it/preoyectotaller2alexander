// ============================================================================
// SECCIÓN DEL MENÚ: VENTAS, FACTURACIÓN Y CAJA
// PANTALLA DEL FRONTEND: Consultar flujo de caja diario (/caja-diaria -> CajaDiariaView.vue)
// CONTROLES Y BOTONES: Selector de fecha, "Imprimir resumen", "Ver" (recibo)
// CAPA: Servicio -> calcula totales del día y desglose por forma de pago desde PostgreSQL
// ============================================================================
import { query } from '../db.js';

/** Servicio de flujo de caja diario (CU-25) */
export const cajaService = {
  /** Calcula los totales del día, desglose por método de pago y listado de ventas usando la fecha local de PostgreSQL */
  async getDiario({ fecha }) {
    const { rows: dateRows } = await query(
      `SELECT TO_CHAR(COALESCE($1::date, CURRENT_DATE), 'YYYY-MM-DD') AS fecha_objetivo`,
      [fecha]
    );
    const targetDate = dateRows[0].fecha_objetivo;

    const { rows: general } = await query(
      `SELECT
         COUNT(CASE WHEN estado = 'REGISTRADA' THEN 1 END) AS ventas_activas,
         COUNT(CASE WHEN estado = 'ANULADA' THEN 1 END) AS ventas_anuladas,
         COALESCE(SUM(CASE WHEN estado = 'REGISTRADA' THEN total ELSE 0 END), 0) AS total_ingresos,
         COALESCE(SUM(CASE WHEN estado = 'REGISTRADA' THEN descuento ELSE 0 END), 0) AS total_descuentos,
         COALESCE(SUM(CASE WHEN estado = 'ANULADA' THEN total ELSE 0 END), 0) AS total_anulado
       FROM venta
       WHERE DATE(fecha) = $1`,
      [targetDate]
    );

    const { rows: porMetodo } = await query(
      `SELECT mp.id_metodo_pago, mp.nombre AS metodo_pago,
              COUNT(v.id_venta) AS cantidad_transacciones,
              COALESCE(SUM(v.total), 0) AS total_recaudado
       FROM metodo_pago mp
       LEFT JOIN venta v ON mp.id_metodo_pago = v.id_metodo_pago
                         AND DATE(v.fecha) = $1
                         AND v.estado = 'REGISTRADA'
       GROUP BY mp.id_metodo_pago, mp.nombre
       ORDER BY mp.id_metodo_pago ASC`,
      [targetDate]
    );

    const { rows: ventasDetalladas } = await query(
      `SELECT v.id_venta, v.fecha, v.total, v.estado,
              c.nombre AS cliente_nombre,
              u.nombre AS vendedor_nombre,
              mp.nombre AS metodo_pago
       FROM venta v
       LEFT JOIN cliente c ON v.id_cliente = c.id_cliente
       INNER JOIN usuario u ON v.id_usuario = u.id_usuario
       INNER JOIN metodo_pago mp ON v.id_metodo_pago = mp.id_metodo_pago
       WHERE DATE(v.fecha) = $1
       ORDER BY v.fecha DESC`,
      [targetDate]
    );

    return {
      fecha: targetDate,
      resumen: general[0],
      desglose_metodos: porMetodo,
      ventas: ventasDetalladas,
    };
  },
};
