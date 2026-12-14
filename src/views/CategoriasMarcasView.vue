<script setup lang="ts">
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS
// PANTALLA: Gestionar categorías de productos (/categorias-marcas)
// PESTAÑAS Y BOTONES: "Registrar categoría", "Registrar marca", "Categorías de productos",
//                     "Marcas de repuestos", "Editar", "Desactivar" / "Activar", "Guardar", "Cancelar"
// CONEXIÓN BACKEND:
//   - server/routes/categorias.routes.js -> categorias.controller.js -> categorias.service.js
//   - server/routes/marcas.routes.js -> marcas.controller.js -> marcas.service.js

import { ref, onMounted } from "vue";
import { api } from "@/services/api";
import { useAuthStore } from "@/stores/auth";
import { Plus, Edit, Tags } from "@lucide/vue";

const authStore = useAuthStore();
const activeTab = ref<"categorias" | "marcas">("categorias");

const categorias = ref<any[]>([]);
const marcas = ref<any[]>([]);
const loading = ref(false);

const showModal = ref(false);
const isEditing = ref(false);
const form = ref<any>({
  id: null,
  nombre: "",
  descripcion: "",
});

async function loadData() {
  loading.value = true;
  try {
    const [catRes, marRes] = await Promise.all([
      api.get("/categorias?todos=true"),
      api.get("/marcas?todos=true"),
    ]);
    categorias.value = catRes.data;
    marcas.value = marRes.data;
  } catch (error) {
    console.error("Error cargando categorías y marcas:", error);
  } finally {
    loading.value = false;
  }
}

// [PANTALLA: Gestionar categorías de productos] BOTÓN: "Registrar categoría" / "Registrar marca" -> abre modal vacío
function openCreateModal() {
  isEditing.value = false;
  form.value = { id: null, nombre: "", descripcion: "" };
  showModal.value = true;
}

// [PANTALLA: Gestionar categorías de productos] BOTÓN: "Editar" -> abre modal precargado
function openEditModal(item: any, isCat: boolean) {
  isEditing.value = true;
  form.value = {
    id: isCat ? item.id_categoria : item.id_marca,
    nombre: item.nombre,
    descripcion: item.descripcion || "",
  };
  showModal.value = true;
}

// [PANTALLA: Gestionar categorías de productos] BOTÓN: "Guardar" -> POST o PUT /api/categorias o /api/marcas
async function saveItem() {
  const endpoint = activeTab.value === "categorias" ? "/categorias" : "/marcas";
  try {
    if (isEditing.value) {
      await api.put(`${endpoint}/${form.value.id}`, form.value);
    } else {
      await api.post(endpoint, form.value);
    }
    showModal.value = false;
    await loadData();
  } catch (error: any) {
    alert(error.response?.data?.error || "Error al guardar");
  }
}

// [PANTALLA: Gestionar categorías de productos] BOTÓN: "Desactivar" / "Activar" -> PATCH /:id/toggle
async function toggleEstado(id: number, isCat: boolean) {
  const endpoint = isCat ? "/categorias" : "/marcas";
  try {
    await api.patch(`${endpoint}/${id}/toggle`);
    await loadData();
  } catch {
    alert("Error al cambiar estado");
  }
}

onMounted(() => {
  loadData();
});
</script>

<template>
  <div class="page-container">
    <!-- Cabecera del módulo: título y botón dinámico para crear categoría o marca según la pestaña activa -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Gestionar categorías de productos</h2>
        <p class="subtitle">Clasificación de repuestos por categoría y marca</p>
      </div>

      <!-- BOTÓN: "Registrar categoría" / "Registrar marca" -->
      <button v-if="authStore.isAlmacenero" class="btn btn-primary" @click="openCreateModal">
        <Plus :size="16" />
        <span>{{ activeTab === "categorias" ? "Registrar categoria" : "Registrar marca" }}</span>
      </button>
    </div>

    <!-- Recuadro de pestañas: Alternar entre la lista de Categorías y la lista de Marcas -->
    <div class="tabs-bar">
      <!-- PESTAÑA: "Categorías de productos" -->
      <button
        class="tab-btn"
        :class="{ active: activeTab === 'categorias' }"
        @click="activeTab = 'categorias'"
      >
        <Tags :size="16" />
        <span>Categorias de productos ({{ categorias.length }})</span>
      </button>
      <!-- PESTAÑA: "Marcas de repuestos" -->
      <button
        class="tab-btn"
        :class="{ active: activeTab === 'marcas' }"
        @click="activeTab = 'marcas'"
      >
        <span>Marcas de repuestos ({{ marcas.length }})</span>
      </button>
    </div>

    <!-- Recuadro pestaña 1: Tabla de categorías de autopartes con edición y baja lógica (Activar/Desactivar) -->
    <div v-if="activeTab === 'categorias'" class="card">
      <div class="card-body" style="padding: 0">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Descripción</th>
                <th>Estado</th>
                <th v-if="authStore.isAlmacenero">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="c in categorias" :key="c.id_categoria">
                <td>
                  <strong>{{ c.nombre }}</strong>
                </td>
                <td>{{ c.descripcion || "-" }}</td>
                <td>
                  <span class="badge" :class="c.estado ? 'badge-success' : 'badge-danger'">
                    {{ c.estado ? "Activo" : "Inactivo" }}
                  </span>
                </td>
                <td v-if="authStore.isAlmacenero">
                  <div style="display: flex; gap: 0.4rem">
                    <button class="btn btn-sm btn-outline" @click="openEditModal(c, true)">
                      <Edit :size="14" /> Editar
                    </button>
                    <button
                      class="btn btn-sm"
                      :class="c.estado ? 'btn-danger' : 'btn-success'"
                      @click="toggleEstado(c.id_categoria, true)"
                    >
                      {{ c.estado ? "Desactivar" : "Activar" }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Recuadro pestaña 2: Tabla de marcas comerciales de repuestos con edición y cambio de estado -->
    <div v-if="activeTab === 'marcas'" class="card">
      <div class="card-body" style="padding: 0">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Nombre de Marca</th>
                <th>Descripción</th>
                <th>Estado</th>
                <th v-if="authStore.isAlmacenero">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="m in marcas" :key="m.id_marca">
                <td>
                  <strong>{{ m.nombre }}</strong>
                </td>
                <td>{{ m.descripcion || "-" }}</td>
                <td>
                  <span class="badge" :class="m.estado ? 'badge-success' : 'badge-danger'">
                    {{ m.estado ? "Activo" : "Inactivo" }}
                  </span>
                </td>
                <td v-if="authStore.isAlmacenero">
                  <div style="display: flex; gap: 0.4rem">
                    <button class="btn btn-sm btn-outline" @click="openEditModal(m, false)">
                      <Edit :size="14" /> Editar
                    </button>
                    <button
                      class="btn btn-sm"
                      :class="m.estado ? 'btn-danger' : 'btn-success'"
                      @click="toggleEstado(m.id_marca, false)"
                    >
                      {{ m.estado ? "Desactivar" : "Activar" }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Recuadro modal: Formulario para registrar o editar una categoría o marca -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title">
            {{ isEditing ? "Editar" : "Registrar" }}
            {{ activeTab === "categorias" ? "categoría" : "marca" }}
          </h3>
          <button class="btn btn-outline btn-sm" @click="showModal = false">✕</button>
        </div>
        <form @submit.prevent="saveItem">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Nombre *</label>
              <input v-model="form.nombre" type="text" class="form-control" required />
            </div>
            <div class="form-group">
              <label class="form-label">Descripción</label>
              <textarea v-model="form.descripcion" class="form-control"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showModal = false">
              Cancelar
            </button>
            <button type="submit" class="btn btn-primary">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
