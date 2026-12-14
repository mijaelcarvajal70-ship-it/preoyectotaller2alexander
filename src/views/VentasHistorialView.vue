<script setup lang="ts">

// SECCIÓN DEL MENÚ: VENTAS, FACTURACIÓN Y CAJA
// PANTALLA: Historial de transacciones (/ventas)
// BOTONES: "Registrar venta", "Limpiar", "Emitir recibo", "Anular venta",
//          "Confirmar anulación", "Cancelar"
// CONEXIÓN BACKEND: server/routes/ventas.routes.js -> ventas.controller.js -> ventas.service.js

import { ref, onMounted } from 'vue';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import ReciboVentaModal from '@/components/ReciboVentaModal.vue';
import { Plus, Printer, XCircle } from '@lucide/vue';

const authStore = useAuthStore();
const ventas = ref<any[]>([]);
const loading = ref(false);

const filterComprobante = ref('');
const filterFechaInicio = ref('');
const filterFechaFin = ref('');
const filterEstado = ref('');

const showReciboModal = ref(false);
const ventaSeleccionada = ref<any>(null);

const showAnularModal = ref(false);
const ventaAAnular = ref<any>(null);
const motivoAnulacion = ref('');

async function loadVentas() {
  loading.value = true;
  try {
    const res = await api.get('/ventas', {
      params: {
        comprobante: filterComprobante.value,
        fecha_inicio: filterFechaInicio.value,
        fecha_fin: filterFechaFin.value,
        estado: filterEstado.value,
      },
    });
    ventas.value = res.data;
  } catch (error) {
    console.error('Error al listar ventas:', error);
  } finally {
    loading.value = false;
  }
}

// [PANTALLA: Historial de transacciones] BOTÓN: "Limpiar" -> reinicia filtros
function clearFilters() {
  filterComprobante.value = '';
  filterFechaInicio.value = '';
  filterFechaFin.value = '';
  filterEstado.value = '';
  loadVentas();
}

// [PANTALLA: Historial de transacciones] BOTÓN: "Emitir recibo" -> GET /api/ventas/:id
async function verRecibo(id_venta: number) {
  try {
    const res = await api.get(`/ventas/${id_venta}`);
    ventaSeleccionada.value = res.data;
    showReciboModal.value = true;
  } catch {
    alert('Error al obtener comprobante');
  }
}

// [PANTALLA: Historial de transacciones] BOTÓN: "Anular venta" -> abre modal de motivo
function openAnularModal(v: any) {
  ventaAAnular.value = v;
  motivoAnulacion.value = '';
  showAnularModal.value = true;
}

// [PANTALLA: Historial de transacciones] BOTÓN: "Confirmar anulación" -> POST /api/ventas/:id/anular (solo Admin)
async function confirmarAnulacion() {
  if (!motivoAnulacion.value.trim()) {
    alert('Debe ingresar un motivo obligatorio para anular la venta.');
    return;
  }
  try {
    await api.post(`/ventas/${ventaAAnular.value.id_venta}/anular`, {
      motivo: motivoAnulacion.value.trim(),
    });
    showAnularModal.value = false;
    await loadVentas();
  } catch (error: any) {
    alert(error.response?.data?.error || 'Error al anular venta');
  }
}

onMounted(() => {
  loadVentas();
});
</script>

<template>
  <div class="page-container">
    <!-- Cabecera del módulo: título y botón de acceso directo a registrar una nueva venta -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Consultar historial de transacciones</h2>
        <p class="subtitle">Revisión de ventas, emisión de recibos y anulación de transacciones</p>
      </div>

      <!-- BOTÓN: "Registrar venta" (navega a Carrito y registrar venta) -->
      <router-link to="/punto-venta" class="btn btn-primary">
        <Plus :size="16" />
        <span>Registrar venta</span>
      </router-link>
    </div>

    <!-- Recuadro de filtros: buscar por N° comprobante, rango de fechas (Desde/Hasta) y estado -->
    <div class="card" style="margin-bottom: 1.25rem;">
      <div class="card-body" style="padding: 0.9rem 1.15rem;">
        <div class="grid" style="grid-template-columns: 1fr 1fr 1fr 1fr auto; gap: 0.65rem; align-items: flex-end;">
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label">Comprobante</label>
            <input
              v-model="filterComprobante"
              type="text"
              class="form-control"
              placeholder="Ej: VTA-000001"
              @input="loadVentas"
            />
          </div>
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label">Desde</label>
            <input v-model="filterFechaInicio" type="date" class="form-control" @change="loadVentas" />
          </div>
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label">Hasta</label>
            <input v-model="filterFechaFin" type="date" class="form-control" @change="loadVentas" />
          </div>
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label">Estado</label>
            <select v-model="filterEstado" class="form-select" @change="loadVentas">
              <option value="">Todos</option>
              <option value="REGISTRADA">REGISTRADA</option>
              <option value="ANULADA">ANULADA</option>
            </select>
          </div>
          <button class="btn btn-outline" @click="clearFilters">Limpiar</button>
        </div>
      </div>
    </div>

    <!-- Recuadro principal: Tabla con el historial de ventas, recibo imprimible y botón de anulación (solo Admin) -->
    <div class="card">
      <div class="card-header">
        <h4 class="card-title">Transacciones ({{ ventas.length }})</h4>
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
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="ventas.length === 0">
                <td colspan="8" style="text-align: center; padding: 2rem; color: #64748b;">
                  No se encontraron ventas con los filtros indicados.
                </td>
              </tr>
              <tr v-for="v in ventas" :key="v.id_venta">
                <td><strong>VTA-{{ String(v.id_venta).padStart(6, '0') }}</strong></td>
                <td>{{ new Date(v.fecha).toLocaleString() }}</td>
                <td>{{ v.cliente_nombre || 'Cliente Mostrador' }}</td>
                <td>{{ v.vendedor_nombre }} {{ v.vendedor_apellido }}</td>
                <td>{{ v.metodo_pago_nombre }}</td>
                <td><strong style="color: #0284c7;">Bs {{ Number(v.total).toFixed(2) }}</strong></td>
                <td>
                  <span class="badge" :class="v.estado === 'REGISTRADA' ? 'badge-success' : 'badge-danger'">
                    {{ v.estado }}
                  </span>
                </td>
                <td>
                  <div style="display: flex; gap: 0.4rem;">
                    <!-- BOTÓN: "Emitir recibo" -->
                    <button class="btn btn-sm btn-outline" @click="verRecibo(v.id_venta)">
                      <Printer :size="13" /> Emitir recibo
                    </button>
                    <!-- BOTÓN: "Anular venta" (solo Administrador) -->
                    <button
                      v-if="authStore.isAdmin && v.estado === 'REGISTRADA'"
                      class="btn btn-sm btn-danger"
                      @click="openAnularModal(v)"
                    >
                      <XCircle :size="13" /> Anular venta
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Recuadro modal 1: Emisión e impresión de recibo/comprobante de venta (CU-22) -->
    <ReciboVentaModal :show="showReciboModal" :venta="ventaSeleccionada" @close="showReciboModal = false" />

    <!-- Recuadro modal 2: Confirmación y motivo obligatorio para anular una venta (CU-24, solo Administrador) -->
    <div v-if="showAnularModal && ventaAAnular" class="modal-overlay" @click.self="showAnularModal = false">
      <div class="modal-content">
        <div class="modal-header" style="background-color: #fee2e2;">
          <h3 class="modal-title" style="color: #991b1b;">
            Anular venta VTA-{{ String(ventaAAnular.id_venta).padStart(6, '0') }}
          </h3>
          <button class="btn btn-outline btn-sm" @click="showAnularModal = false">✕</button>
        </div>
        <form @submit.prevent="confirmarAnulacion">
          <div class="modal-body">
            <div class="alert alert-warning">
              Al anular la venta, las unidades se devolverán automáticamente al inventario y se registrará en el Kardex.
            </div>
            <p style="margin-bottom: 0.85rem; font-size: 0.88rem;">
              <strong>Cliente:</strong> {{ ventaAAnular.cliente_nombre || 'Mostrador' }} ·
              <strong>Total:</strong> Bs {{ Number(ventaAAnular.total).toFixed(2) }}
            </p>
            <div class="form-group">
              <label class="form-label">Motivo Obligatorio de Anulación *</label>
              <textarea
                v-model="motivoAnulacion"
                class="form-control"
                placeholder="Ej: Error de facturación o devolución"
                required
              ></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showAnularModal = false">Cancelar</button>
            <button type="submit" class="btn btn-danger">Confirmar anulación</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
