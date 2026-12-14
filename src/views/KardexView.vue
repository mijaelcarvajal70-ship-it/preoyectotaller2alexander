<script setup lang="ts">

// SECCIÓN DEL MENÚ: INVENTARIOS Y ALMACÉN
// PANTALLA: Historial de movimientos (Kardex) (/kardex)
// CONTROLES Y BOTONES: Selector "Seleccionar Autoparte", "Exportar Excel", "Exportar PDF"
// CONEXIÓN BACKEND: server/routes/inventario.routes.js -> GET /api/inventario/kardex/:id_producto

import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '@/services/api';
import { exportService } from '@/services/exportService';
import { Download } from '@lucide/vue';

const route = useRoute();
const productos = ref<any[]>([]);
const selectedProductoId = ref<any>('');
const selectedProducto = ref<any>(null);
const movimientos = ref<any[]>([]);
const loading = ref(false);

async function loadProductos() {
  try {
    const res = await api.get('/productos');
    productos.value = res.data;

    if (route.query.producto) {
      selectedProductoId.value = route.query.producto;
      loadKardex();
    } else if (productos.value.length > 0) {
      selectedProductoId.value = productos.value[0].id_producto;
      loadKardex();
    }
  } catch (error) {
    console.error('Error cargando productos para Kardex:', error);
  }
}

// [PANTALLA: Historial de movimientos (Kardex)] Carga movimientos del producto -> GET /api/inventario/kardex/:id
async function loadKardex() {
  if (!selectedProductoId.value) return;
  loading.value = true;
  try {
    const res = await api.get(`/inventario/kardex/${selectedProductoId.value}`);
    selectedProducto.value = res.data.producto;
    movimientos.value = res.data.movimientos;
  } catch (error) {
    console.error('Error cargando Kardex:', error);
  } finally {
    loading.value = false;
  }
}

// [PANTALLA: Historial de movimientos (Kardex)] BOTÓN: "Exportar Excel"
function exportarExcel() {
  if (!selectedProducto.value || movimientos.value.length === 0) return;
  const rows = movimientos.value.map((m) => ({
    Fecha: new Date(m.fecha).toLocaleString(),
    'Tipo Movimiento': m.tipo_movimiento,
    Cantidad: m.cantidad,
    'Stock Anterior': m.stock_anterior,
    'Saldo Resultante': m.stock_nuevo,
    Motivo: m.motivo,
    Responsable: `${m.usuario_nombre} ${m.usuario_apellido} (${m.username})`,
  }));
  exportService.exportToExcel(rows, `Kardex_${selectedProducto.value.codigo}`, 'Kardex');
}

// [PANTALLA: Historial de movimientos (Kardex)] BOTÓN: "Exportar PDF"
function exportarPdf() {
  if (!selectedProducto.value || movimientos.value.length === 0) return;
  const headers = ['Fecha', 'Tipo', 'Cant.', 'Anterior', 'Saldo', 'Motivo', 'Responsable'];
  const rows = movimientos.value.map((m) => [
    new Date(m.fecha).toLocaleDateString(),
    m.tipo_movimiento,
    m.cantidad,
    m.stock_anterior,
    m.stock_nuevo,
    m.motivo || '-',
    m.username,
  ]);
  exportService.exportToPdf(
    `Historial de Movimientos (Kardex) — ${selectedProducto.value.nombre} (${selectedProducto.value.codigo})`,
    headers,
    rows,
    `Kardex_${selectedProducto.value.codigo}`,
    `Stock actual: ${selectedProducto.value.stock_actual} | Mínimo: ${selectedProducto.value.stock_minimo}`
  );
}

onMounted(() => {
  loadProductos();
});
</script>

<template>
  <div class="page-container">
    <!-- Cabecera del módulo: título y botones para exportar el Kardex a Excel o PDF -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Consultar historial de movimientos (Kardex)</h2>
        <p class="subtitle">Auditoría cronológica de entradas, salidas y ajustes por autoparte</p>
      </div>

      <div v-if="movimientos.length > 0" style="display: flex; gap: 0.45rem;">
        <!-- BOTÓN: "Exportar Excel" -->
        <button class="btn btn-outline" @click="exportarExcel">
          <Download :size="15" /> Exportar Excel
        </button>
        <!-- BOTÓN: "Exportar PDF" -->
        <button class="btn btn-primary" @click="exportarPdf">
          <Download :size="15" /> Exportar PDF
        </button>
      </div>
    </div>

    <!-- Recuadro selector: Lista desplegable para elegir qué autoparte auditar en el Kardex -->
    <div class="card" style="margin-bottom: 1.25rem;">
      <div class="card-body" style="padding: 0.9rem 1.15rem;">
        <div class="form-group" style="margin-bottom: 0;">
          <label class="form-label">Seleccionar Autoparte</label>
          <select v-model="selectedProductoId" class="form-select" @change="loadKardex">
            <option v-for="p in productos" :key="p.id_producto" :value="p.id_producto">
              [{{ p.codigo }}] {{ p.nombre }} — Stock: {{ p.stock_actual }} un.
            </option>
          </select>
        </div>
      </div>
    </div>

    <!-- Recuadros resumen de la autoparte seleccionada (nombre/código, stock actual y mínimo) -->
    <div v-if="selectedProducto" class="grid grid-cols-3" style="margin-bottom: 1.25rem;">
      <div class="card" style="padding: 0.9rem 1rem;">
        <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">AUTOPARTE</p>
        <h4 style="margin-top: 0.2rem; font-size: 0.95rem;">{{ selectedProducto.nombre }}</h4>
        <small style="color: #0284c7; font-weight: 700;">{{ selectedProducto.codigo }}</small>
      </div>
      <div class="card" style="padding: 0.9rem 1rem;">
        <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">STOCK ACTUAL</p>
        <h3 style="font-size: 1.35rem; font-weight: 800; color: #0284c7;">{{ selectedProducto.stock_actual }} un.</h3>
      </div>
      <div class="card" style="padding: 0.9rem 1rem;">
        <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">STOCK MÍNIMO</p>
        <h3 style="font-size: 1.35rem; font-weight: 800; color: #d97706;">{{ selectedProducto.stock_minimo }} un.</h3>
      </div>
    </div>

    <!-- Recuadro principal: Tabla histórica de entradas, salidas y ajustes con saldo anterior/nuevo y responsable -->
    <div class="card">
      <div class="card-header">
        <h4 class="card-title">Movimientos cronológicos ({{ movimientos.length }})</h4>
      </div>
      <div class="card-body" style="padding: 0;">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Fecha y Hora</th>
                <th>Operación</th>
                <th>Cantidad</th>
                <th>Stock Anterior</th>
                <th>Saldo Resultante</th>
                <th>Motivo</th>
                <th>Responsable</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="movimientos.length === 0">
                <td colspan="7" style="text-align: center; padding: 2rem; color: #64748b;">
                  Sin movimientos registrados para esta autoparte.
                </td>
              </tr>
              <tr v-for="m in movimientos" :key="m.id_movimiento">
                <td>{{ new Date(m.fecha).toLocaleString() }}</td>
                <td>
                  <span
                    class="badge"
                    :class="{
                      'badge-success': m.tipo_movimiento === 'ENTRADA' || m.tipo_movimiento === 'DEVOLUCION',
                      'badge-danger': m.tipo_movimiento === 'SALIDA',
                      'badge-warning': m.tipo_movimiento === 'AJUSTE',
                    }"
                  >
                    {{ m.tipo_movimiento }}
                  </span>
                </td>
                <td>
                  <strong
                    :style="{
                      color:
                        m.tipo_movimiento === 'SALIDA' ||
                        (m.tipo_movimiento === 'AJUSTE' && Number(m.stock_nuevo) < Number(m.stock_anterior))
                          ? '#dc2626'
                          : '#059669',
                    }"
                  >
                    {{
                      m.tipo_movimiento === 'SALIDA' ||
                      (m.tipo_movimiento === 'AJUSTE' && Number(m.stock_nuevo) < Number(m.stock_anterior))
                        ? '-'
                        : '+'
                    }}{{ m.cantidad }} un.
                  </strong>
                </td>
                <td>{{ m.stock_anterior }} un.</td>
                <td><strong>{{ m.stock_nuevo }} un.</strong></td>
                <td>{{ m.motivo || '-' }}</td>
                <td>{{ m.usuario_nombre }} {{ m.usuario_apellido }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
