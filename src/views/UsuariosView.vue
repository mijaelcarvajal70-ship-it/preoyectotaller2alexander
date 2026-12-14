<script setup lang="ts">

// SECCIÓN DEL MENÚ: SEGURIDAD Y ACCESO
// PANTALLA: Gestionar usuarios y roles (/usuarios)
// PESTAÑAS Y BOTONES: "Registrar usuario", "Gestionar usuarios", "Gestionar roles y permisos",
//                     "Editar", "Desactivar" / "Activar", "Guardar", "Cancelar"
// CONEXIÓN BACKEND: server/routes/usuarios.routes.js -> usuarios.controller.js -> usuarios.service.js

import { ref, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '@/services/api';
import { Plus, Edit, Shield, Users } from '@lucide/vue';

const route = useRoute();
const activeTab = ref<'usuarios' | 'roles'>('usuarios');

const usuarios = ref<any[]>([]);
const roles = ref<any[]>([]);
const loading = ref(false);

const showModal = ref(false);
const isEditing = ref(false);
const form = ref<any>({
  id_usuario: null,
  nombre: '',
  apellido: '',
  username: '',
  password: '',
  id_rol: 2,
});

const showRolModal = ref(false);
const rolForm = ref<any>({
  id_rol: null,
  nombre: '',
  descripcion: '',
});

const matrizPermisos = [
  { modulo: 'Seguridad: Gestionar usuarios y roles', admin: 'Sí', vendedor: 'No', almacenero: 'No' },
  { modulo: 'Catálogo: Categorías, vehículos y autopartes', admin: 'Sí', vendedor: 'Solo consulta', almacenero: 'Sí' },
  { modulo: 'Inventarios: Existencias, movimientos, Kardex y alertas', admin: 'Sí', vendedor: 'Solo consulta stock', almacenero: 'Sí' },
  { modulo: 'Proveedores: Gestionar proveedores, asociar e ingreso', admin: 'Sí', vendedor: 'No', almacenero: 'Sí' },
  { modulo: 'Clientes: Registrar, directorio e historial', admin: 'Sí', vendedor: 'Sí', almacenero: 'No' },
  { modulo: 'Ventas: Carrito, registrar venta, recibo y caja diaria', admin: 'Sí', vendedor: 'Sí', almacenero: 'No' },
  { modulo: 'Ventas: Anular venta', admin: 'Sí', vendedor: 'No', almacenero: 'No' },
  { modulo: 'Reportes: Inventario y exportar PDF/Excel', admin: 'Sí', vendedor: 'No', almacenero: 'Sí' },
  { modulo: 'Reportes: Ventas y rotación de productos', admin: 'Sí', vendedor: 'No', almacenero: 'No' },
];

async function loadData() {
  loading.value = true;
  try {
    const [uRes, rRes] = await Promise.all([
      api.get('/usuarios'),
      api.get('/roles'),
    ]);
    usuarios.value = uRes.data;
    roles.value = rRes.data;
  } catch (error) {
    console.error('Error al cargar usuarios:', error);
  } finally {
    loading.value = false;
  }
}

// [PANTALLA: Gestionar usuarios y roles] BOTÓN: "Registrar usuario" -> abre modal vacío
function openCreateModal() {
  isEditing.value = false;
  form.value = {
    id_usuario: null,
    nombre: '',
    apellido: '',
    username: '',
    password: '',
    id_rol: roles.value[1]?.id_rol || 2,
  };
  showModal.value = true;
}

// [PANTALLA: Gestionar usuarios y roles] BOTÓN: "Editar" (usuario) -> abre modal precargado
function openEditModal(u: any) {
  isEditing.value = true;
  form.value = {
    id_usuario: u.id_usuario,
    nombre: u.nombre,
    apellido: u.apellido,
    username: u.username,
    password: '',
    id_rol: u.id_rol,
  };
  showModal.value = true;
}

// [PANTALLA: Gestionar usuarios y roles] BOTÓN: "Guardar" (usuario) -> POST /api/usuarios o PUT /api/usuarios/:id
async function saveUsuario() {
  try {
    if (isEditing.value) {
      await api.put(`/usuarios/${form.value.id_usuario}`, form.value);
    } else {
      await api.post('/usuarios', form.value);
    }
    showModal.value = false;
    await loadData();
  } catch (error: any) {
    alert(error.response?.data?.error || 'Error al guardar usuario');
  }
}

// [PANTALLA: Gestionar usuarios y roles] BOTÓN: "Desactivar" / "Activar" -> PATCH /api/usuarios/:id/toggle
async function toggleEstado(u: any) {
  if (!confirm(`¿Desea cambiar el estado de la cuenta "${u.username}"?`)) return;
  try {
    await api.patch(`/usuarios/${u.id_usuario}/toggle`);
    await loadData();
  } catch (error: any) {
    alert(error.response?.data?.error || 'Error al cambiar estado');
  }
}

// [PANTALLA: Gestionar usuarios y roles] BOTÓN: "Editar" (rol) -> abre modal de descripción del rol
function openEditRol(r: any) {
  rolForm.value = { id_rol: r.id_rol, nombre: r.nombre, descripcion: r.descripcion || '' };
  showRolModal.value = true;
}

// [PANTALLA: Gestionar usuarios y roles] BOTÓN: "Guardar" (rol) -> PUT /api/roles/:id
async function saveRol() {
  try {
    await api.put(`/roles/${rolForm.value.id_rol}`, { descripcion: rolForm.value.descripcion });
    showRolModal.value = false;
    await loadData();
  } catch (error: any) {
    alert(error.response?.data?.error || 'Error al actualizar rol');
  }
}

watch(
  () => route.query.tab,
  (tab) => {
    if (tab === 'roles') activeTab.value = 'roles';
    else activeTab.value = 'usuarios';
  },
  { immediate: true }
);

onMounted(() => {
  loadData();
});
</script>

<template>
  <div class="page-container">
    <!-- Cabecera del módulo: título y botón para registrar una nueva cuenta de usuario -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Gestionar usuarios y roles</h2>
        <p class="subtitle">Administración de cuentas del personal, roles y control de permisos</p>
      </div>

      <!-- BOTÓN: "Registrar usuario" -->
      <button v-if="activeTab === 'usuarios'" class="btn btn-primary" @click="openCreateModal">
        <Plus :size="16" />
        <span>Registrar usuario</span>
      </button>
    </div>

    <!-- Recuadro de pestañas: Alternar entre Usuarios del personal y Roles/Permisos -->
    <div class="tabs-bar">
      <!-- PESTAÑA: "Gestionar usuarios" -->
      <button class="tab-btn" :class="{ active: activeTab === 'usuarios' }" @click="activeTab = 'usuarios'">
        <Users :size="16" />
        <span>Gestionar usuarios ({{ usuarios.length }})</span>
      </button>
      <!-- PESTAÑA: "Gestionar roles y permisos" -->
      <button class="tab-btn" :class="{ active: activeTab === 'roles' }" @click="activeTab = 'roles'">
        <Shield :size="16" />
        <span>Gestionar roles y permisos ({{ roles.length }})</span>
      </button>
    </div>

    <!-- Recuadro pestaña 1: Tabla de cuentas de usuarios con edición y activación/desactivación (CU-03) -->
    <div v-if="activeTab === 'usuarios'" class="card">
      <div class="card-body" style="padding: 0;">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Nombre Completo</th>
                <th>Usuario</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in usuarios" :key="u.id_usuario">
                <td><strong>{{ u.nombre }} {{ u.apellido }}</strong></td>
                <td><code>{{ u.username }}</code></td>
                <td>{{ u.rol_nombre }}</td>
                <td>
                  <span class="badge" :class="u.estado ? 'badge-success' : 'badge-danger'">
                    {{ u.estado ? 'Activo' : 'Inactivo' }}
                  </span>
                </td>
                <td>
                  <div style="display: flex; gap: 0.4rem;">
                    <!-- BOTÓN: "Editar" (usuario) -->
                    <button class="btn btn-sm btn-outline" @click="openEditModal(u)">
                      <Edit :size="14" /> Editar
                    </button>
                    <!-- BOTÓN: "Desactivar" / "Activar" (usuario) -->
                    <button
                      class="btn btn-sm"
                      :class="u.estado ? 'btn-danger' : 'btn-success'"
                      @click="toggleEstado(u)"
                    >
                      {{ u.estado ? 'Desactivar' : 'Activar' }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Recuadro pestaña 2: Tarjetas descriptivas de roles y tabla de matriz de permisos (CU-04) -->
    <div v-if="activeTab === 'roles'">
      <!-- Recuadros de los 3 roles del sistema (Administrador, Vendedor, Almacenero) -->
      <div class="grid grid-cols-3" style="margin-bottom: 1.25rem;">
        <div v-for="r in roles" :key="r.id_rol" class="card">
          <div class="card-header" style="padding: 0.75rem 1rem;">
            <h4 class="card-title">{{ r.nombre }}</h4>
            <button class="btn btn-sm btn-outline" @click="openEditRol(r)">
              <Edit :size="13" /> Editar
            </button>
          </div>
          <div class="card-body" style="padding: 0.9rem 1rem;">
            <p style="font-size: 0.83rem; color: #475569;">{{ r.descripcion || 'Sin descripción' }}</p>
          </div>
        </div>
      </div>

      <!-- Recuadro inferior: Tabla resumen de permisos permitidos por cada rol -->
      <div class="card">
        <div class="card-header">
          <h4 class="card-title">Permisos por rol</h4>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th>Módulo / Función</th>
                  <th>Administrador</th>
                  <th>Vendedor</th>
                  <th>Almacenero</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="fila in matrizPermisos" :key="fila.modulo">
                  <td><strong>{{ fila.modulo }}</strong></td>
                  <td>{{ fila.admin }}</td>
                  <td>{{ fila.vendedor }}</td>
                  <td>{{ fila.almacenero }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- Recuadro modal 1: Formulario para crear o modificar usuario y contraseña -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title">{{ isEditing ? 'Editar usuario' : 'Registrar usuario' }}</h3>
          <button class="btn btn-outline btn-sm" @click="showModal = false">✕</button>
        </div>
        <form @submit.prevent="saveUsuario">
          <div class="modal-body">
            <div class="grid grid-cols-2">
              <div class="form-group">
                <label class="form-label">Nombres *</label>
                <input v-model="form.nombre" type="text" class="form-control" required />
              </div>
              <div class="form-group">
                <label class="form-label">Apellidos *</label>
                <input v-model="form.apellido" type="text" class="form-control" required />
              </div>
            </div>
            <div class="grid grid-cols-2">
              <div class="form-group">
                <label class="form-label">Usuario *</label>
                <input v-model="form.username" type="text" class="form-control" required />
              </div>
              <div class="form-group">
                <label class="form-label">Rol *</label>
                <select v-model="form.id_rol" class="form-select" required>
                  <option v-for="r in roles" :key="r.id_rol" :value="r.id_rol">
                    {{ r.nombre }}
                  </option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">
                {{ isEditing ? 'Nueva contraseña (opcional)' : 'Contraseña *' }}
              </label>
              <input v-model="form.password" type="password" class="form-control" :required="!isEditing" />
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showModal = false">Cancelar</button>
            <button type="submit" class="btn btn-primary">Guardar</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Recuadro modal 2: Formulario para editar la descripción de un rol -->
    <div v-if="showRolModal" class="modal-overlay" @click.self="showRolModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title">Editar rol "{{ rolForm.nombre }}"</h3>
          <button class="btn btn-outline btn-sm" @click="showRolModal = false">✕</button>
        </div>
        <form @submit.prevent="saveRol">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Descripción</label>
              <textarea v-model="rolForm.descripcion" class="form-control" required></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showRolModal = false">Cancelar</button>
            <button type="submit" class="btn btn-primary">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
