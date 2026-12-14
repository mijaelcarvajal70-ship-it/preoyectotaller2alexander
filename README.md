# Autopartes El Javi - Sistema de Gestión Automatizada de Ventas y Control de Inventarios

Sistema de información integral y modular desarrollado para la comercializadora de autopartes **"Autopartes El Javi"** (Tarija, Bolivia), diseñado según las especificaciones técnicas, requerimientos funcionales (RF-01 a RF-30), no funcionales (RNF-01 a RNF-20), casos de uso (CU-01 a CU-29) y modelo entidad-relación del proyecto.

---

## 🚀 Arquitectura y Tecnologías

- **Frontend:** Vue 3 (Composition API) + TypeScript + Vite + Pinia + Vue Router (`src/views/`, `src/components/`, `src/services/`, `src/dto/`, `src/stores/`).
- **Backend:** Node.js + Express (ES Modules) en arquitectura por capas (`server/routes/`, `server/controllers/`, `server/services/`, `server/dto/`) + Transacciones ACID con `pg` (node-postgres).
- **Seguridad:** Cifrado de credenciales con `bcryptjs`, tokens de sesión `jsonwebtoken` y control de acceso basado en roles (RBAC).
- **Base de Datos:** PostgreSQL 17 (conectado a pgAdmin 4).
  - **Base de datos:** `autopartes_javi`
  - **Usuario:** `postgres`
  - **Contraseña:** `admin`
  - **Puerto:** `5432`
- **Reportes:** Exportación nativa a **Excel (.xlsx)** y **PDF** con membrete comercial oficial.
- **Entorno de Red:** Diseñado para operación continua en red local (**LAN**), 100% operativo sin dependencia de internet.

---

## 👥 Cuentas de Acceso Preconfiguradas (Demostración)

El sistema incluye sembrado automático de datos iniciales (`seed.js`) con los tres roles del proyecto:

| Rol | Usuario | Contraseña | Alcances y Permisos |
| :--- | :--- | :--- | :--- |
| **Administrador** | `admin` | `admin` | Control total del sistema: usuarios, roles, catálogo, ventas, caja, anulaciones y reportes completos. |
| **Vendedor** | `vendedor` | `vendedor123` | Búsqueda por compatibilidad vehicular, carrito POS, facturación/recibos, clientes y flujo de caja diario. |
| **Almacenero** | `almacenero` | `almacen123` | Catálogo de autopartes, categorías, marcas, vehículos, proveedores, reposición/compras, inventario, alertas y Kardex. |

---

## 📋 Módulos del Sistema y Casos de Uso Implementados

### 1. Seguridad y Control de Acceso (CU-01 a CU-04)
- **CU-01:** Inicio de sesión con validación de credenciales seguras (bcrypt) y estado activo de cuenta.
- **CU-02:** Cierre de sesión seguro con limpieza de almacenamiento local y tokens de sesión.
- **CU-03:** Gestión de usuarios (Crear, editar, consultar y activar/desactivar cuentas del personal).
- **CU-04:** Control de roles y permisos segregados (Administrador, Vendedor, Almacenero) tanto en interfaz como en API.

### 2. Catálogo de Autopartes y Compatibilidad Vehicular (CU-05 a CU-08)
- **CU-05:** Gestión de categorías de repuestos (Frenos, Suspensión, Motor, Filtros, Embrague, Eléctrico).
- **CU-06:** Catálogo estandarizado de vehículos (Marca, Modelo, Año, Versión y Motorización).
- **CU-07:** Registro y gestión de autopartes (Código único, código de barras, precios de compra/venta, stocks y compatibilidades asociadas).
- **CU-08:** Buscador reactivo en tiempo real por compatibilidad vehicular (Marca, Modelo, Año) o código/nombre.

### 3. Control de Inventarios y Almacén (CU-09 a CU-13)
- **CU-09:** Consulta de existencias físicas actualizadas en tiempo real con badges de estado (Disponible, Bajo Mínimo, Agotado).
- **CU-10:** Registro de movimientos manuales de inventario (Entrada, Salida, Ajuste y Devolución) con motivo obligatorio y responsable.
- **CU-11:** Libro Kardex cronológico por autoparte para auditoría completa y trazabilidad.
- **CU-12:** Configuración de umbral individual de stock mínimo por producto.
- **CU-13:** Panel y alertas visuales automáticas cuando el stock es igual o inferior al mínimo.

### 4. Gestión de Proveedores y Abastecimiento (CU-14 a CU-16)
- **CU-14:** Directorio de distribuidores y empresas mayoristas de repuestos.
- **CU-15:** Vinculación de autopartes con proveedores y costos de adquisición.
- **CU-16:** Registro de lotes de reposición de mercadería (aumenta existencias automáticamente y asienta en Kardex).

### 5. Gestión de Clientes (CU-17 a CU-19)
- **CU-17:** Registro y edición de clientes particulares y talleres mecánicos aliados.
- **CU-18:** Búsqueda rápida por nombre, razón social o CI/NIT.
- **CU-19:** Historial detallado de compras por cliente para gestión de garantías.

### 6. Ventas, Facturación y Caja (CU-20 a CU-25)
- **CU-20:** Carrito de compras en mostrador con validación estricta de stock disponible en tiempo real.
- **CU-21:** Registro de venta con cálculo de subtotales, descuentos, formas de pago (Efectivo, QR, Transferencia, Tarjeta) y descuento automático de stock en transacción ACID.
- **CU-22:** Emisión de comprobante/recibo imprimible en formato de ticket térmico o carta con numeración correlativa (`VTA-000001`).
- **CU-23:** Historial de ventas filtrable por comprobante, fechas, cliente, vendedor o estado.
- **CU-24:** Anulación de venta (exclusivo Administrador) con motivo obligatorio y reintegro inmediato de productos al inventario.
- **CU-25:** Flujo de caja diario consolidado con arqueo por medio de pago.

### 7. Reportes y Exportación (CU-26 a CU-29)
- **CU-26:** Reporte consolidado de ventas e ingresos por rango de fechas.
- **CU-27:** Reporte de existencias y valorización total de inventario (a precio de costo y venta).
- **CU-28:** Reporte de rotación de productos (clasifica autopartes de mayor demanda vs. lento movimiento).
- **CU-29:** Exportación de cualquier reporte generado a **PDF** y **Excel (.xlsx)**.

---

## ⚙️ Instrucciones de Ejecución

### 1. Iniciar el Sistema Completo (Servidor Backend + Frontend Vite)
En la terminal de la carpeta del proyecto, ejecute:

```bash
npm run dev
```

Esto iniciará concurrentemente:
- **Servidor Backend:** `http://localhost:3000` (Conexión a PostgreSQL `autopartes_javi`)
- **Aplicación Web:** `http://localhost:5173`

### 2. Solo Servidor Backend
```bash
npm run server
```

### 3. Solo Frontend
```bash
npm run client
```

### 4. Reinicializar Datos de Prueba en PostgreSQL (Seed)
```bash
npm run seed
```
