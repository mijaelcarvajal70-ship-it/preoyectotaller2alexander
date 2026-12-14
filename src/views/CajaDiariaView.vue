<script setup lang="ts">

// SECCIÓN DEL MENÚ: VENTAS, FACTURACIÓN Y CAJA
// PANTALLA: Consultar flujo de caja diario (/caja-diaria)
// CONTROLES Y BOTONES: Selector de fecha, "Imprimir resumen", "Ver" (recibo de venta)
// CONEXIÓN BACKEND: server/routes/caja.routes.js -> caja.controller.js -> caja.service.js (GET /api/caja/diario)

import { ref, onMounted } from 'vue';
import { api } from '@/services/api';
import ReciboVentaModal from '@/components/ReciboVentaModal.vue';
import { Printer } from '@lucide/vue';

function getLocalDateIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const selectedFecha = ref(getLocalDateIso());
const caja = ref<any>(null);
const loading = ref(false);

const showReciboModal = ref(false);
const ventaSeleccionada = ref<any>(null);

// [PANTALLA: Consultar flujo de caja diario] Consulta arqueo del día -> GET /api/caja/diario
async function loadCaja() {
  loading.value = true;
  try {
    const res = await api.get('/caja/diario', {
      params: { fecha: selectedFecha.value },
    });
    caja.value = res.data;
  } catch (error) {
    console.error('Error al cargar caja diaria:', error);
  } finally {
    loading.value = false;
  }
}

// [PANTALLA: Consultar flujo de caja diario] BOTÓN: "Ver" (recibo) -> GET /api/ventas/:id
async function verRecibo(id_venta: number) {
  try {
    const res = await api.get(`/ventas/${id_venta}`);
    ventaSeleccionada.value = res.data;
    showReciboModal.value = true;
  } catch {
    alert('Error al consultar comprobante');
  }
}

// [PANTALLA: Consultar flujo de caja diario] BOTÓN: "Imprimir resumen"
function imprimirCierre() {
  window.print();
}

onMounted(() => {
  loadCaja();
});
</script>

<template>
  <div class="page-container">
    <!-- Cabecera del módulo: título, selector de fecha local e impresión del resumen -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Consultar flujo de caja diario</h2>
        <p class="subtitle">Resumen de ingresos del día y desglose por forma de pago</p>
      </div>

      <div style="display: flex; gap: 0.5rem;" class="no-print">
        <input
          v-model="selectedFecha"
          type="date"
          class="form-control"
          style="width: 170px;"
          @change="loadCaja"
        />
        <!-- BOTÓN: "Imprimir resumen" -->
        <button class="btn btn-outline" @click="imprimirCierre">
          <Printer :size="15" /> Imprimir resumen
        </button>
      </div>
    </div>

    <!-- Recuadros de resumen rápido del día (ingresos, ventas, descuentos y anulaciones) -->
    <div class="grid grid-cols-4" style="margin-bottom: 1.25rem;">
      <!-- Recuadro 1: Total recaudado de ventas válidas -->
      <div class="card" style="padding: 1rem; border-left: 4px solid #10b981;">
        <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">TOTAL INGRESOS</p>
        <h3 style="font-size: 1.4rem; font-weight: 800; color: #059669;">
          Bs {{ Number(caja?.resumen?.total_ingresos || 0).toFixed(2) }}
        </h3>
        <small style="color: #64748b;">{{ caja?.resumen?.ventas_activas || 0 }} ventas válidas</small>
      </div>

      <!-- Recuadro 2: Cantidad de ventas registradas en la fecha -->
      <div class="card" style="padding: 1rem; border-left: 4px solid #0284c7;">
        <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">VENTAS REGISTRADAS</p>
        <h3 style="font-size: 1.4rem; font-weight: 800; color: #0284c7;">
          {{ caja?.resumen?.ventas_activas || 0 }}
        </h3>
      </div>

      <!-- Recuadro 3: Suma de descuentos otorgados en el día -->
      <div class="card" style="padding: 1rem; border-left: 4px solid #f59e0b;">
        <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">DESCUENTOS</p>
        <h3 style="font-size: 1.4rem; font-weight: 800; color: #d97706;">
          Bs {{ Number(caja?.resumen?.total_descuentos || 0).toFixed(2) }}
        </h3>
      </div>

      <!-- Recuadro 4: Monto y cantidad de ventas anuladas -->
      <div class="card" style="padding: 1rem; border-left: 4px solid #ef4444;">
        <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">VENTAS ANULADAS</p>
        <h3 style="font-size: 1.4rem; font-weight: 800; color: #dc2626;">
          Bs {{ Number(caja?.resumen?.total_anulado || 0).toFixed(2) }}
        </h3>
        <small style="color: #64748b;">{{ caja?.resumen?.ventas_anuladas || 0 }} anuladas</small>
      </div>
    </div>

    <!-- Recuadro de desglose: Ingresos agrupados por forma de pago (Efectivo, QR, Transferencia, Tarjeta) -->
    <div class="card" style="margin-bottom: 1.25rem;">
      <div class="card-header">
        <h4 class="card-title">Ingresos por forma de pago ({{ selectedFecha }})</h4>
      </div>
      <div class="card-body" style="padding: 0;">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Forma de Pago</th>
                <th>Transacciones</th>
                <th>Total Recaudado</th>
                <th>Participación</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="mp in caja?.desglose_metodos" :key="mp.id_metodo_pago">
                <td><strong>{{ mp.metodo_pago }}</strong></td>
                <td>{{ mp.cantidad_transacciones }} ventas</td>
                <td><strong style="color: #0284c7;">Bs {{ Number(mp.total_recaudado).toFixed(2) }}</strong></td>
                <td>
                  <span v-if="Number(caja?.resumen?.total_ingresos) > 0">
                    {{ ((Number(mp.total_recaudado) / Number(caja?.resumen?.total_ingresos)) * 100).toFixed(1) }}%
                  </span>
                  <span v-else>0.0%</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Recuadro de detalle: Tabla cronológica de todas las ventas del día seleccionado -->
    <div class="card">
      <div class="card-header">
        <h4 class="card-title">Ventas del día</h4>
      </div>
      <div class="card-body" style="padding: 0;">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Comprobante</th>
                <th>Hora</th>
                <th>Cliente</th>
                <th>Vendedor</th>
                <th>Método</th>
                <th>Total</th>
                <th>Estado</th>
                <th class="no-print">Recibo</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!caja?.ventas || caja.ventas.length === 0">
                <td colspan="8" style="text-align: center; padding: 2rem; color: #64748b;">
                  No hay operaciones registradas en esta fecha.
                </td>
              </tr>
              <tr v-for="v in caja?.ventas" :key="v.id_venta">
                <td><strong>VTA-{{ String(v.id_venta).padStart(6, '0') }}</strong></td>
                <td>{{ new Date(v.fecha).toLocaleTimeString() }}</td>
                <td>{{ v.cliente_nombre || 'Mostrador' }}</td>
                <td>{{ v.vendedor_nombre }}</td>
                <td>{{ v.metodo_pago }}</td>
                <td><strong>Bs {{ Number(v.total).toFixed(2) }}</strong></td>
                <td>
                  <span class="badge" :class="v.estado === 'REGISTRADA' ? 'badge-success' : 'badge-danger'">
                    {{ v.estado }}
                  </span>
                </td>
                <td class="no-print">
                  <button class="btn btn-sm btn-outline" @click="verRecibo(v.id_venta)">
                    <Printer :size="13" /> Ver
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Recuadro modal: Vista previa e impresión del recibo de una venta específica -->
    <ReciboVentaModal :show="showReciboModal" :venta="ventaSeleccionada" @close="showReciboModal = false" />
  </div>
</template>
