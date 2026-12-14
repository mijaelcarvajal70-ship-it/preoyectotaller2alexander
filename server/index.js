// Punto de entrada principal del servidor Backend (Express + PostgreSQL)
import express from 'express';
import cors from 'cors';
import { runSeed } from './seed.js';

// Importación de enrutadores modulares (cada ruta conecta con su Controller -> DTO -> Service)
import authRouter from './routes/auth.routes.js';
import usuariosRouter, { rolesRouter } from './routes/usuarios.routes.js';
import categoriasRouter from './routes/categorias.routes.js';
import marcasRouter from './routes/marcas.routes.js';
import vehiculosRouter from './routes/vehiculos.routes.js';
import productosRouter from './routes/productos.routes.js';
import compatibilidadesRouter from './routes/compatibilidades.routes.js';
import inventarioRouter from './routes/inventario.routes.js';
import proveedoresRouter from './routes/proveedores.routes.js';
import comprasRouter from './routes/compras.routes.js';
import clientesRouter from './routes/clientes.routes.js';
import ventasRouter, { metodosPagoRouter } from './routes/ventas.routes.js';
import cajaRouter from './routes/caja.routes.js';
import reportesRouter from './routes/reportes.routes.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares globales: habilita CORS y lectura automática de cuerpos JSON (req.body)
app.use(cors());
app.use(express.json());

// Verificación de estado del servidor
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    tienda: 'Autopartes El Javi',
    sistema: 'Sistema para la Gestión Automatizada de Ventas y Control de Inventarios de Autopartes',
    ubicacion: 'Tarija, Bolivia',
    timestamp: new Date().toISOString(),
  });
});

// Registro de rutas de la API agrupadas por las pantallas del menú lateral
app.use('/api/auth', authRouter); // PANTALLA: Iniciar sesión / Cerrar sesión
app.use('/api/roles', rolesRouter); // SECCIÓN: SEGURIDAD Y ACCESO -> PANTALLA: Gestionar usuarios y roles
app.use('/api/usuarios', usuariosRouter); // SECCIÓN: SEGURIDAD Y ACCESO -> PANTALLA: Gestionar usuarios y roles
app.use('/api/categorias', categoriasRouter); // SECCIÓN: CATÁLOGO Y VEHÍCULOS -> PANTALLA: Gestionar categorías de productos
app.use('/api/marcas', marcasRouter); // SECCIÓN: CATÁLOGO Y VEHÍCULOS -> PANTALLA: Gestionar categorías de productos (Marcas)
app.use('/api/vehiculos', vehiculosRouter); // SECCIÓN: CATÁLOGO Y VEHÍCULOS -> PANTALLA: Gestionar catálogo de vehículos
app.use('/api/productos', productosRouter); // SECCIÓN: CATÁLOGO Y VEHÍCULOS -> PANTALLA: Autopartes y compatibilidad
app.use('/api/compatibilidades', compatibilidadesRouter); // SECCIÓN: CATÁLOGO Y VEHÍCULOS -> PANTALLA: Autopartes y compatibilidad
app.use('/api/inventario', inventarioRouter); // SECCIÓN: INVENTARIOS Y ALMACÉN -> Existencias y movimientos / Kardex
app.use('/api/proveedores', proveedoresRouter); // SECCIÓN: PROVEEDORES Y ABASTECIMIENTO -> Proveedores y autopartes
app.use('/api/compras', comprasRouter); // SECCIÓN: PROVEEDORES Y ABASTECIMIENTO -> Ingreso de mercadería
app.use('/api/clientes', clientesRouter); // SECCIÓN: CLIENTES -> PANTALLA: Gestionar clientes
app.use('/api/metodos-pago', metodosPagoRouter); // SECCIÓN: VENTAS, FACTURACIÓN Y CAJA -> Carrito y registrar venta
app.use('/api/ventas', ventasRouter); // SECCIÓN: VENTAS, FACTURACIÓN Y CAJA -> Carrito / Historial de transacciones
app.use('/api/caja', cajaRouter); // SECCIÓN: VENTAS, FACTURACIÓN Y CAJA -> Consultar flujo de caja diario
app.use('/api/reportes', reportesRouter); // SECCIÓN: REPORTES Y EXPORTACIÓN -> Generar y exportar reportes

// Manejador global de errores
app.use((err, req, res, _next) => {
  if (err?.statusCode) {
    return res.status(err.statusCode).json({ error: err.message });
  }
  console.error('Error interno en API:', err);
  return res.status(500).json({ error: 'Error interno del servidor' });
});

// Inicializar seed si está vacía la BD y arrancar servidor
runSeed()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Backend de Autopartes El Javi ejecutándose en http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Error al inicializar seed de la BD:', err);
    app.listen(PORT, () => {
      console.log(`Backend corriendo en http://localhost:${PORT} (sin seed automática)`);
    });
  });
