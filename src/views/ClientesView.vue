<script setup lang="ts">

// SECCIÓN DEL MENÚ: CLIENTES
// PANTALLA: Gestionar clientes (/clientes)
// BOTONES: "Registrar cliente", "Historial de compras", "Editar", "Ver", "Guardar", "Cancelar", "Cerrar"
// CONEXIÓN BACKEND: server/routes/clientes.routes.js -> clientes.controller.js -> clientes.service.js

import { ref, onMounted } from 'vue';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import ReciboVentaModal from '@/components/ReciboVentaModal.vue';
import { Plus, Edit, History, Search, Printer } from '@lucide/vue';

const authStore = useAuthStore();
const clientes = ref<any[]>([]);
const search = ref('');
const loading = ref(false);

const showModal = ref(false);
const isEditing = ref(false);
const form = ref<any>({
  id_cliente: null,
  nombre: '',
  nit_ci: '',
  telefono: '',
  direccion: '',
  correo: '',
});

const showHistorialModal = ref(false);
const clienteSeleccionado = ref<any>(null);
const historialCompras = ref<any[]>([]);

const showReciboModal = ref(false);
const ventaSeleccionada = ref<any>(null);

async function loadClientes() {
  loading.value = true;
  try {
    const res = await api.get('/clientes', {
      params: { search: search.value },
    });
    clientes.value = res.data;
  } catch (error) {
    console.error('Error al listar clientes:', error);
  } finally {
    loading.value = false;
  }
}

// [PANTALLA: Gestionar clientes] BOTÓN: "Registrar cliente" -> abre modal vacío
function openCreateModal() {
  isEditing.value = false;
  form.value = {
    id_cliente: null,
    nombre: '',
    nit_ci: '',
    telefono: '',
    direccion: '',
    correo: '',
  };
  showModal.value = true;
}

// [PANTALLA: Gestionar clientes] BOTÓN: "Editar" (cliente) -> abre modal precargado
function openEditModal(c: any) {
  isEditing.value = true;
  form.value = { ...c };
  showModal.value = true;
}

// [PANTALLA: Gestionar clientes] BOTÓN: "Guardar" -> POST /api/clientes o PUT /api/clientes/:id
async function saveCliente() {
  try {
    if (isEditing.value) {
      await api.put(`/clientes/${form.value.id_cliente}`, form.value);
    } else {
      await api.post('/clientes', form.value);
    }
    showModal.value = false;
    await loadClientes();
  } catch (error: any) {
    alert(error.response?.data?.error || 'Error al guardar cliente');
  }
}

// [PANTALLA: Gestionar clientes] BOTÓN: "Historial de compras" -> GET /api/clientes/:id
async function verHistorial(c: any) {
  try {
    const res = await api.get(`/clientes/${c.id_cliente}`);
    clienteSeleccionado.value = res.data.cliente;
    historialCompras.value = res.data.historial_compras;
    showHistorialModal.value = true;
  } catch {
    alert('Error al consultar historial del cliente');
  }
}

// [PANTALLA: Gestionar clientes] BOTÓN: "Ver" (recibo desde historial) -> GET /api/ventas/:id
async function verRecibo(id_venta: number) {
  try {
    const res = await api.get(`/ventas/${id_venta}`);
    ventaSeleccionada.value = res.data;
    showReciboModal.value = true;
  } catch {
    alert('Error al cargar comprobante');
  }
}

onMounted(() => {
  loadClientes();
});
</script>

<template>
  <div class="page-container">
    <!-- Cabecera del módulo: título y botón para registrar nuevo cliente -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Gestionar clientes</h2>
        <p class="subtitle">Registrar y actualizar clientes, consultar directorio e historial de compras</p>
      </div>

      <!-- BOTÓN: "Registrar cliente" -->
      <button v-if="authStore.isVendedor" class="btn btn-primary" @click="openCreateModal">
        <Plus :size="16" />
        <span>Registrar cliente</span>
      </button>
    </div>

    <!-- Recuadro de búsqueda: Filtrar clientes en tiempo real por nombre, CI/NIT o teléfono -->
    <div class="card" style="margin-bottom: 1.25rem;">
      <div class="card-body" style="padding: 0.9rem 1.15rem;">
        <div style="display: flex; align-items: center; gap: 0.65rem;">
          <Search :size="18" style="color: #64748b;" />
          <input
            v-model="search"
            type="text"
            class="form-control"
            placeholder="Consultar directorio de clientes por nombre, CI o NIT..."
            @input="loadClientes"
          />
        </div>
      </div>
    </div>

    <!-- Recuadro principal: Tabla del directorio de clientes con botones de historial y edición -->
    <div class="card">
      <div class="card-header">
        <h4 class="card-title">Directorio de clientes ({{ clientes.length }})</h4>
      </div>
      <div class="card-body" style="padding: 0;">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Nombre / Razón Social</th>
                <th>CI / NIT</th>
                <th>Teléfono</th>
                <th>Dirección</th>
                <th>Correo</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="clientes.length === 0">
                <td colspan="6" style="text-align: center; padding: 2rem; color: #64748b;">
                  No se encontraron clientes registrados.
                </td>
              </tr>
              <tr v-for="c in clientes" :key="c.id_cliente">
                <td><strong>{{ c.nombre }}</strong></td>
                <td>{{ c.nit_ci || '-' }}</td>
                <td>{{ c.telefono || '-' }}</td>
                <td>{{ c.direccion || '-' }}</td>
                <td>{{ c.correo || '-' }}</td>
                <td>
                  <div style="display: flex; gap: 0.4rem;">
                    <!-- BOTÓN: "Historial de compras" -->
                    <button class="btn btn-sm btn-secondary" @click="verHistorial(c)">
                      <History :size="13" /> Historial de compras
                    </button>
                    <!-- BOTÓN: "Editar" (cliente) -->
                    <button v-if="authStore.isVendedor" class="btn btn-sm btn-outline" @click="openEditModal(c)">
                      <Edit :size="13" /> Editar
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Recuadro modal 1: Formulario para registrar o actualizar los datos del cliente (CU-17) -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title">{{ isEditing ? 'Actualizar cliente' : 'Registrar cliente' }}</h3>
          <button class="btn btn-outline btn-sm" @click="showModal = false">✕</button>
        </div>
        <form @submit.prevent="saveCliente">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Nombre Completo o Razón Social *</label>
              <input v-model="form.nombre" type="text" class="form-control" required />
            </div>
            <div class="grid grid-cols-2">
              <div class="form-group">
                <label class="form-label">CI / NIT</label>
                <input v-model="form.nit_ci" type="text" class="form-control" />
              </div>
              <div class="form-group">
                <label class="form-label">Teléfono</label>
                <input v-model="form.telefono" type="text" class="form-control" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Dirección</label>
              <input v-model="form.direccion" type="text" class="form-control" />
            </div>
            <div class="form-group">
              <label class="form-label">Correo Electrónico</label>
              <input v-model="form.correo" type="email" class="form-control" />
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showModal = false">Cancelar</button>
            <button type="submit" class="btn btn-primary">Guardar</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Recuadro modal 2: Historial de compras realizadas por el cliente seleccionado (CU-19) -->
    <div v-if="showHistorialModal && clienteSeleccionado" class="modal-overlay" @click.self="showHistorialModal = false">
      <div class="modal-content modal-lg">
        <div class="modal-header">
          <h3 class="modal-title">Historial de compras — {{ clienteSeleccionado.nombre }}</h3>
          <button class="btn btn-outline btn-sm" @click="showHistorialModal = false">✕</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-info">
            <strong>{{ clienteSeleccionado.nombre }}</strong> · CI/NIT: {{ clienteSeleccionado.nit_ci || 'S/N' }} · Tel: {{ clienteSeleccionado.telefono || '-' }}
          </div>

          <table class="table">
            <thead>
              <tr>
                <th>Comprobante</th>
                <th>Fecha</th>
                <th>Vendedor</th>
                <th>Método</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Recibo</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="historialCompras.length === 0">
                <td colspan="7" style="text-align: center; padding: 2rem; color: #64748b;">
                  Sin compras registradas para este cliente.
                </td>
              </tr>
              <tr v-for="v in historialCompras" :key="v.id_venta">
                <td><strong>VTA-{{ String(v.id_venta).padStart(6, '0') }}</strong></td>
                <td>{{ new Date(v.fecha).toLocaleString() }}</td>
                <td>{{ v.vendedor_nombre }} {{ v.vendedor_apellido }}</td>
                <td>{{ v.metodo_pago }}</td>
                <td><strong style="color: #0284c7;">Bs {{ Number(v.total).toFixed(2) }}</strong></td>
                <td>
                  <span class="badge" :class="v.estado === 'REGISTRADA' ? 'badge-success' : 'badge-danger'">
                    {{ v.estado }}
                  </span>
                </td>
                <td>
                  <button class="btn btn-sm btn-outline" @click="verRecibo(v.id_venta)">
                    <Printer :size="13" /> Ver
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="showHistorialModal = false">Cerrar</button>
        </div>
      </div>
    </div>

    <!-- Recuadro modal 3: Impresión de recibo desde el historial del cliente -->
    <ReciboVentaModal :show="showReciboModal" :venta="ventaSeleccionada" @close="showReciboModal = false" />
  </div>
</template>
