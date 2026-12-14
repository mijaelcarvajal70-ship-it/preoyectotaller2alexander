<script setup lang="ts">

// SECCIÓN DEL MENÚ: REPORTES Y EXPORTACIÓN
// PANTALLA: Generar y exportar reportes (/reportes)
// PESTAÑAS Y BOTONES: "Generar reporte de ventas", "Generar reporte de inventarios",
//                     "Generar reporte de flujo y rotación de productos",
//                     "Filtrar", "Actualizar", "Calcular", "Exportar Excel (.xlsx)", "Exportar PDF"
// CONEXIÓN BACKEND: server/routes/reportes.routes.js -> reportes.controller.js -> reportes.service.js

import { ref, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { exportService } from '@/services/exportService';
import { Download, BarChart3, Boxes, ArrowLeftRight } from '@lucide/vue';

const route = useRoute();
const authStore = useAuthStore();

const activeTab = ref<'ventas' | 'inventarios' | 'rotacion'>(authStore.isAdmin ? 'ventas' : 'inventarios');
const loading = ref(false);

const categorias = ref<any[]>([]);
const clientes = ref<any[]>([]);
const usuarios = ref<any[]>([]);

const rVentasFechaInicio = ref('');
const rVentasFechaFin = ref('');
const rVentasUsuario = ref('');
const rVentasCliente = ref('');
const reporteVentas = ref<any>(null);

const rInvFiltroEstado = ref('');
const rInvCategoria = ref('');
const reporteInventarios = ref<any>(null);

const rRotFechaInicio = ref('');
const rRotFechaFin = ref('');
const reporteRotacion = ref<any>(null);

async function loadFilterOptions() {
  try {
    const reqs: Promise<any>[] = [api.get('/categorias')];
    if (authStore.isAdmin) {
      reqs.push(api.get('/clientes'));
      reqs.push(api.get('/usuarios'));
    }
    const [catRes, cliRes, usrRes] = await Promise.all(reqs);
    categorias.value = catRes.data;
    if (cliRes) clientes.value = cliRes.data;
    if (usrRes) usuarios.value = usrRes.data;
  } catch (error) {
    console.error('Error al cargar filtros de reportes:', error);
  }
}

// [PANTALLA: Generar y exportar reportes] PESTAÑA/BOTÓN: "Generar reporte de ventas" -> GET /api/reportes/ventas
async function loadReporteVentas() {
  if (!authStore.isAdmin) return;
  loading.value = true;
  try {
    const res = await api.get('/reportes/ventas', {
      params: {
        fecha_inicio: rVentasFechaInicio.value,
        fecha_fin: rVentasFechaFin.value,
        id_usuario: rVentasUsuario.value || undefined,
        id_cliente: rVentasCliente.value || undefined,
      },
    });
    reporteVentas.value = res.data;
  } catch (error) {
    console.error('Error reporte ventas:', error);
  } finally {
    loading.value = false;
  }
}

// [PANTALLA: Generar y exportar reportes] PESTAÑA/BOTÓN: "Generar reporte de inventarios" -> GET /api/reportes/inventarios
async function loadReporteInventarios() {
  loading.value = true;
  try {
    const res = await api.get('/reportes/inventarios', {
      params: {
        filtro_estado: rInvFiltroEstado.value,
        id_categoria: rInvCategoria.value,
      },
    });
    reporteInventarios.value = res.data;
  } catch (error) {
    console.error('Error reporte inventarios:', error);
  } finally {
    loading.value = false;
  }
}

// [PANTALLA: Generar y exportar reportes] PESTAÑA/BOTÓN: "Generar reporte de flujo y rotación de productos" -> GET /api/reportes/rotacion
async function loadReporteRotacion() {
  if (!authStore.isAdmin) return;
  loading.value = true;
  try {
    const res = await api.get('/reportes/rotacion', {
      params: {
        fecha_inicio: rRotFechaInicio.value,
        fecha_fin: rRotFechaFin.value,
      },
    });
    reporteRotacion.value = res.data;
  } catch (error) {
    console.error('Error reporte rotación:', error);
  } finally {
    loading.value = false;
  }
}

function exportVentasExcel() {
  if (!reporteVentas.value?.ventas) return;
  const data = reporteVentas.value.ventas.map((v: any) => ({
    Comprobante: `VTA-${String(v.id_venta).padStart(6, '0')}`,
    Fecha: new Date(v.fecha).toLocaleString(),
    Cliente: v.cliente_nombre || 'Mostrador',
    'NIT / CI': v.cliente_nit_ci || '-',
    Vendedor: `${v.vendedor_nombre} ${v.vendedor_apellido}`,
    'Método Pago': v.metodo_pago,
    Descuento: v.descuento,
    Total: v.total,
    Estado: v.estado,
  }));
  exportService.exportToExcel(data, 'Reporte_Ventas_AutopartesJavi', 'Ventas');
}

function exportVentasPdf() {
  if (!reporteVentas.value?.ventas) return;
  const headers = ['Comprobante', 'Fecha', 'Cliente', 'Vendedor', 'Método', 'Total (Bs)', 'Estado'];
  const rows = reporteVentas.value.ventas.map((v: any) => [
    `VTA-${String(v.id_venta).padStart(6, '0')}`,
    new Date(v.fecha).toLocaleDateString(),
    v.cliente_nombre || 'Mostrador',
    v.vendedor_nombre,
    v.metodo_pago,
    `Bs ${Number(v.total).toFixed(2)}`,
    v.estado,
  ]);
  const extra = `Total Ingresos Válidos: Bs ${reporteVentas.value.resumen?.total_ingresos.toFixed(2)} | Ventas: ${reporteVentas.value.resumen?.ventas_validas}`;
  exportService.exportToPdf('Reporte de Ventas', headers, rows, 'Reporte_Ventas', extra);
}

function exportInventariosExcel() {
  if (!reporteInventarios.value?.productos) return;
  const data = reporteInventarios.value.productos.map((p: any) => ({
    Código: p.codigo,
    Repuesto: p.nombre,
    Categoría: p.categoria_nombre,
    Marca: p.marca_nombre,
    'Costo Unitario (Bs)': p.precio_compra,
    'Precio Venta (Bs)': p.precio_venta,
    'Stock Actual': p.stock_actual,
    'Stock Mínimo': p.stock_minimo,
    'Valor Venta Total': p.valor_venta_total,
    Estado: p.estado_existencia,
  }));
  exportService.exportToExcel(data, 'Reporte_Inventarios_AutopartesJavi', 'Inventario');
}

function exportInventariosPdf() {
  if (!reporteInventarios.value?.productos) return;
  const headers = ['Código', 'Repuesto', 'Categoría', 'P. Venta', 'Stock', 'Mínimo', 'Valor Total', 'Estado'];
  const rows = reporteInventarios.value.productos.map((p: any) => [
    p.codigo,
    p.nombre,
    p.categoria_nombre,
    `Bs ${Number(p.precio_venta).toFixed(2)}`,
    `${p.stock_actual} un.`,
    `${p.stock_minimo} un.`,
    `Bs ${Number(p.valor_venta_total).toFixed(2)}`,
    p.estado_existencia,
  ]);
  const extra = `Valorización Venta: Bs ${reporteInventarios.value.resumen?.valor_total_venta.toFixed(2)} | Unidades: ${reporteInventarios.value.resumen?.total_unidades_fisicas}`;
  exportService.exportToPdf('Reporte de Inventarios', headers, rows, 'Reporte_Inventario', extra);
}

function exportRotacionExcel() {
  if (!reporteRotacion.value?.mas_vendidos) return;
  const data = [
    ...reporteRotacion.value.mas_vendidos.map((p: any) => ({
      Clasificación: 'Mayor Salida',
      Código: p.codigo,
      Producto: p.nombre,
      Categoría: p.categoria,
      'Unidades Vendidas': p.unidades_vendidas,
      'Ingresos (Bs)': p.ingresos_generados,
      'Stock Actual': p.stock_actual,
    })),
    ...reporteRotacion.value.menos_vendidos.map((p: any) => ({
      Clasificación: 'Menor Movimiento',
      Código: p.codigo,
      Producto: p.nombre,
      Categoría: p.categoria,
      'Unidades Vendidas': p.unidades_vendidas,
      'Ingresos (Bs)': p.ingresos_generados,
      'Stock Actual': p.stock_actual,
    })),
  ];
  exportService.exportToExcel(data, 'Reporte_Rotacion_AutopartesJavi', 'Rotacion');
}

function exportRotacionPdf() {
  if (!reporteRotacion.value?.mas_vendidos) return;
  const headers = ['Código', 'Repuesto', 'Categoría', 'Vendidos', 'Total Generado', 'Stock Actual'];
  const rows = reporteRotacion.value.mas_vendidos.map((p: any) => [
    p.codigo,
    p.nombre,
    p.categoria,
    `${p.unidades_vendidas} un.`,
    `Bs ${Number(p.ingresos_generados).toFixed(2)}`,
    `${p.stock_actual} un.`,
  ]);
  exportService.exportToPdf('Reporte de Flujo y Rotación de Productos', headers, rows, 'Reporte_Rotacion');
}

function selectTab(tab: 'ventas' | 'inventarios' | 'rotacion') {
  activeTab.value = tab;
  if (tab === 'ventas') loadReporteVentas();
  else if (tab === 'inventarios') loadReporteInventarios();
  else loadReporteRotacion();
}

watch(
  () => route.query.tab,
  (tab) => {
    if (tab === 'inventarios') selectTab('inventarios');
    else if (tab === 'rotacion' && authStore.isAdmin) selectTab('rotacion');
    else if (tab === 'ventas' && authStore.isAdmin) selectTab('ventas');
  },
  { immediate: true }
);

onMounted(() => {
  loadFilterOptions();
  selectTab(activeTab.value);
});
</script>

<template>
  <div class="page-container">
    <!-- Cabecera del módulo de Reportes y Exportación (CU-26 a CU-29) -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Reportes y exportación</h2>
        <p class="subtitle">Generación de reportes de ventas, inventarios, rotación y exportación en PDF y Excel</p>
      </div>
    </div>

    <!-- Recuadro de pestañas: Alternar entre reporte de Ventas, Inventarios y Rotación -->
    <div class="tabs-bar">
      <!-- PESTAÑA: "Generar reporte de ventas" -->
      <button
        v-if="authStore.isAdmin"
        class="tab-btn"
        :class="{ active: activeTab === 'ventas' }"
        @click="selectTab('ventas')"
      >
        <BarChart3 :size="16" />
        <span>Generar reporte de ventas</span>
      </button>
      <!-- PESTAÑA: "Generar reporte de inventarios" -->
      <button
        class="tab-btn"
        :class="{ active: activeTab === 'inventarios' }"
        @click="selectTab('inventarios')"
      >
        <Boxes :size="16" />
        <span>Generar reporte de inventarios</span>
      </button>
      <!-- PESTAÑA: "Generar reporte de flujo y rotación de productos" -->
      <button
        v-if="authStore.isAdmin"
        class="tab-btn"
        :class="{ active: activeTab === 'rotacion' }"
        @click="selectTab('rotacion')"
      >
        <ArrowLeftRight :size="16" />
        <span>Generar reporte de flujo y rotación de productos</span>
      </button>
    </div>

    <!-- Recuadro pestaña 1: Reporte consolidado de ventas (CU-26, solo Administrador) -->
    <div v-if="activeTab === 'ventas' && authStore.isAdmin">
      <!-- Recuadro de filtros de ventas: fechas, vendedor y cliente -->
      <div class="card" style="margin-bottom: 1.25rem;">
        <div class="card-body" style="padding: 0.9rem 1.15rem;">
          <div class="grid" style="grid-template-columns: 1fr 1fr 1fr 1fr auto; gap: 0.65rem; align-items: flex-end;">
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label">Fecha Inicial</label>
              <input v-model="rVentasFechaInicio" type="date" class="form-control" />
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label">Fecha Final</label>
              <input v-model="rVentasFechaFin" type="date" class="form-control" />
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label">Vendedor</label>
              <select v-model="rVentasUsuario" class="form-select">
                <option value="">Todos</option>
                <option v-for="u in usuarios" :key="u.id_usuario" :value="u.id_usuario">
                  {{ u.nombre }} {{ u.apellido }}
                </option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label">Cliente</label>
              <select v-model="rVentasCliente" class="form-select">
                <option value="">Todos</option>
                <option v-for="c in clientes" :key="c.id_cliente" :value="c.id_cliente">
                  {{ c.nombre }}
                </option>
              </select>
            </div>
            <button class="btn btn-primary" @click="loadReporteVentas">Filtrar</button>
          </div>
        </div>
      </div>

      <!-- Recuadros de resumen de ventas (Ingresos, Ventas válidas, Descuentos, Anuladas) -->
      <div class="grid grid-cols-4" style="margin-bottom: 1.25rem;">
        <div class="card" style="padding: 0.9rem 1rem;">
          <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">INGRESOS TOTALES</p>
          <h3 style="font-size: 1.35rem; font-weight: 800; color: #0284c7;">
            Bs {{ Number(reporteVentas?.resumen?.total_ingresos || 0).toFixed(2) }}
          </h3>
        </div>
        <div class="card" style="padding: 0.9rem 1rem;">
          <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">VENTAS VÁLIDAS</p>
          <h3 style="font-size: 1.35rem; font-weight: 800; color: #059669;">
            {{ reporteVentas?.resumen?.ventas_validas || 0 }}
          </h3>
        </div>
        <div class="card" style="padding: 0.9rem 1rem;">
          <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">DESCUENTOS</p>
          <h3 style="font-size: 1.35rem; font-weight: 800; color: #d97706;">
            Bs {{ Number(reporteVentas?.resumen?.total_descuentos || 0).toFixed(2) }}
          </h3>
        </div>
        <div class="card" style="padding: 0.9rem 1rem;">
          <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">ANULADAS</p>
          <h3 style="font-size: 1.35rem; font-weight: 800; color: #dc2626;">
            {{ reporteVentas?.resumen?.ventas_anuladas || 0 }}
          </h3>
        </div>
      </div>

      <!-- Recuadro de tabla detallada de ventas con exportación a Excel y PDF -->
      <div class="card">
        <div class="card-header">
          <h4 class="card-title">Reporte de ventas</h4>
          <div style="display: flex; gap: 0.45rem;">
            <button class="btn btn-sm btn-outline" @click="exportVentasExcel">
              <Download :size="14" /> Exportar Excel (.xlsx)
            </button>
            <button class="btn btn-sm btn-primary" @click="exportVentasPdf">
              <Download :size="14" /> Exportar PDF
            </button>
          </div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th>Comprobante</th>
                  <th>Fecha</th>
                  <th>Cliente</th>
                  <th>Vendedor</th>
                  <th>Pago</th>
                  <th>Total</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="v in reporteVentas?.ventas" :key="v.id_venta">
                  <td><strong>VTA-{{ String(v.id_venta).padStart(6, '0') }}</strong></td>
                  <td>{{ new Date(v.fecha).toLocaleString() }}</td>
                  <td>{{ v.cliente_nombre || 'Mostrador' }}</td>
                  <td>{{ v.vendedor_nombre }} {{ v.vendedor_apellido }}</td>
                  <td>{{ v.metodo_pago }}</td>
                  <td><strong>Bs {{ Number(v.total).toFixed(2) }}</strong></td>
                  <td>
                    <span class="badge" :class="v.estado === 'REGISTRADA' ? 'badge-success' : 'badge-danger'">
                      {{ v.estado }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- Recuadro pestaña 2: Reporte y valorización de inventarios (CU-27) -->
    <div v-if="activeTab === 'inventarios'">
      <!-- Recuadro de filtros de inventario: categoría y nivel de existencias -->
      <div class="card" style="margin-bottom: 1.25rem;">
        <div class="card-body" style="padding: 0.9rem 1.15rem;">
          <div class="grid grid-cols-3" style="align-items: flex-end; gap: 0.75rem;">
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label">Categoría</label>
              <select v-model="rInvCategoria" class="form-select" @change="loadReporteInventarios">
                <option value="">Todas</option>
                <option v-for="c in categorias" :key="c.id_categoria" :value="c.id_categoria">
                  {{ c.nombre }}
                </option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label">Nivel de Existencias</label>
              <select v-model="rInvFiltroEstado" class="form-select" @change="loadReporteInventarios">
                <option value="">Todos</option>
                <option value="bajo_minimo">Bajo Mínimo</option>
                <option value="agotados">Agotados (Stock 0)</option>
              </select>
            </div>
            <button class="btn btn-primary" @click="loadReporteInventarios">Actualizar</button>
          </div>
        </div>
      </div>

      <!-- Recuadros resumen de inventario (Artículos, Unidades físicas, Valor al costo, Valor a la venta) -->
      <div class="grid grid-cols-4" style="margin-bottom: 1.25rem;">
        <div class="card" style="padding: 0.9rem 1rem;">
          <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">ARTÍCULOS</p>
          <h3 style="font-size: 1.35rem; font-weight: 800;">{{ reporteInventarios?.resumen?.total_items || 0 }}</h3>
        </div>
        <div class="card" style="padding: 0.9rem 1rem;">
          <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">UNIDADES FÍSICAS</p>
          <h3 style="font-size: 1.35rem; font-weight: 800; color: #0284c7;">
            {{ reporteInventarios?.resumen?.total_unidades_fisicas || 0 }} un.
          </h3>
        </div>
        <div class="card" style="padding: 0.9rem 1rem;">
          <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">VALOR AL COSTO</p>
          <h3 style="font-size: 1.35rem; font-weight: 800; color: #475569;">
            Bs {{ Number(reporteInventarios?.resumen?.valor_total_costo || 0).toFixed(2) }}
          </h3>
        </div>
        <div class="card" style="padding: 0.9rem 1rem;">
          <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">VALOR A LA VENTA</p>
          <h3 style="font-size: 1.35rem; font-weight: 800; color: #059669;">
            Bs {{ Number(reporteInventarios?.resumen?.valor_total_venta || 0).toFixed(2) }}
          </h3>
        </div>
      </div>

      <!-- Recuadro tabla de existencias valorizadas con exportación a Excel y PDF -->
      <div class="card">
        <div class="card-header">
          <h4 class="card-title">Reporte de inventarios</h4>
          <div style="display: flex; gap: 0.45rem;">
            <button class="btn btn-sm btn-outline" @click="exportInventariosExcel">
              <Download :size="14" /> Exportar Excel (.xlsx)
            </button>
            <button class="btn btn-sm btn-primary" @click="exportInventariosPdf">
              <Download :size="14" /> Exportar PDF
            </button>
          </div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Autoparte</th>
                  <th>Categoría</th>
                  <th>P. Venta</th>
                  <th>Stock</th>
                  <th>Mínimo</th>
                  <th>Valor Venta</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="p in reporteInventarios?.productos" :key="p.id_producto">
                  <td><strong>{{ p.codigo }}</strong></td>
                  <td>{{ p.nombre }}</td>
                  <td>{{ p.categoria_nombre }}</td>
                  <td>Bs {{ Number(p.precio_venta).toFixed(2) }}</td>
                  <td><strong>{{ p.stock_actual }} un.</strong></td>
                  <td>{{ p.stock_minimo }} un.</td>
                  <td><strong style="color: #0284c7;">Bs {{ Number(p.valor_venta_total).toFixed(2) }}</strong></td>
                  <td>
                    <span
                      class="badge"
                      :class="{
                        'badge-danger': p.estado_existencia === 'Agotado',
                        'badge-warning': p.estado_existencia === 'Bajo Mínimo',
                        'badge-success': p.estado_existencia === 'Normal',
                      }"
                    >
                      {{ p.estado_existencia }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- Recuadro pestaña 3: Reporte de flujo y rotación de productos (CU-28, solo Administrador) -->
    <div v-if="activeTab === 'rotacion' && authStore.isAdmin">
      <!-- Recuadro superior: filtro por periodo y botones de exportación Excel/PDF -->
      <div class="card" style="margin-bottom: 1.25rem;">
        <div class="card-body" style="padding: 0.9rem 1.15rem;">
          <div class="grid grid-cols-3" style="align-items: flex-end; gap: 0.75rem;">
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label">Periodo Desde</label>
              <input v-model="rRotFechaInicio" type="date" class="form-control" />
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label">Periodo Hasta</label>
              <input v-model="rRotFechaFin" type="date" class="form-control" />
            </div>
            <div style="display: flex; gap: 0.45rem;">
              <button class="btn btn-primary" style="flex: 1;" @click="loadReporteRotacion">Calcular</button>
              <button class="btn btn-outline" @click="exportRotacionExcel">
                <Download :size="14" /> Excel
              </button>
              <button class="btn btn-primary" @click="exportRotacionPdf">
                <Download :size="14" /> PDF
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Dos recuadros paralelos: Productos de mayor salida (izquierda) vs menor salida (derecha) -->
      <div class="grid grid-cols-2" style="gap: 1.25rem;">
        <!-- Recuadro izquierdo: Autopartes más vendidas -->
        <div class="card">
          <div class="card-header" style="background-color: #f0fdf4;">
            <h4 class="card-title" style="color: #15803d;">Autopartes de mayor salida</h4>
          </div>
          <div class="card-body" style="padding: 0;">
            <div class="table-container">
              <table class="table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Autoparte</th>
                    <th>Vendidos</th>
                    <th>Ingresos</th>
                    <th>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="p in reporteRotacion?.mas_vendidos" :key="p.id_producto">
                    <td><strong>{{ p.codigo }}</strong></td>
                    <td>{{ p.nombre }}</td>
                    <td><span class="badge badge-success">{{ p.unidades_vendidas }} un.</span></td>
                    <td><strong>Bs {{ Number(p.ingresos_generados).toFixed(2) }}</strong></td>
                    <td>{{ p.stock_actual }} un.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Recuadro derecho: Autopartes con menos movimiento -->
        <div class="card">
          <div class="card-header" style="background-color: #fff7ed;">
            <h4 class="card-title" style="color: #c2410c;">Autopartes de menor salida</h4>
          </div>
          <div class="card-body" style="padding: 0;">
            <div class="table-container">
              <table class="table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Autoparte</th>
                    <th>Vendidos</th>
                    <th>Ingresos</th>
                    <th>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="p in reporteRotacion?.menos_vendidos" :key="p.id_producto">
                    <td><strong>{{ p.codigo }}</strong></td>
                    <td>{{ p.nombre }}</td>
                    <td><span class="badge badge-secondary">{{ p.unidades_vendidas }} un.</span></td>
                    <td>Bs {{ Number(p.ingresos_generados).toFixed(2) }}</td>
                    <td><span class="badge badge-warning">{{ p.stock_actual }} un.</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
