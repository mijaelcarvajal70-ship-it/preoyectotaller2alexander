<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import {
  Shield,
  Tags,
  Car,
  Wrench,
  Boxes,
  History,
  Truck,
  PackagePlus,
  Users,
  ShoppingCart,
  Receipt,
  Wallet,
  BarChart3,
  LogOut,
} from '@lucide/vue';

const route = useRoute();
const authStore = useAuthStore();

const isLoginPage = computed(() => route.path === '/login');
const currentTitle = computed(() => (route.meta.title as string) || 'Autopartes El Javi');

// Control de inactividad de sesión (RNF-07: cierre automático tras 20 minutos sin actividad)
const INACTIVITY_TIMEOUT_MS = 20 * 60 * 1000;
const ACTIVITY_EVENTS = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'] as const;
let lastActivityAt = Date.now();
let inactivityCheckTimer: ReturnType<typeof setInterval> | null = null;

function registrarActividad() {
  lastActivityAt = Date.now();
}

onMounted(() => {
  ACTIVITY_EVENTS.forEach((evt) => window.addEventListener(evt, registrarActividad, { passive: true }));
  inactivityCheckTimer = setInterval(() => {
    if (authStore.isAuthenticated && !isLoginPage.value) {
      if (Date.now() - lastActivityAt >= INACTIVITY_TIMEOUT_MS) {
        authStore.logout('timeout');
      }
    }
  }, 30000);
});

onUnmounted(() => {
  ACTIVITY_EVENTS.forEach((evt) => window.removeEventListener(evt, registrarActividad));
  if (inactivityCheckTimer) {
    clearInterval(inactivityCheckTimer);
    inactivityCheckTimer = null;
  }
});

watch(
  () => [authStore.isAuthenticated, isLoginPage.value],
  () => {
    lastActivityAt = Date.now();
  }
);

function logout() {
  if (confirm('¿Desea cerrar la sesión activa?')) {
    authStore.logout();
  }
}
</script>

<template>
  <div v-if="isLoginPage">
    <RouterView />
  </div>

  <div v-else class="app-layout">
    <!-- Barra Lateral -->
    <aside class="sidebar no-print">
      <div class="sidebar-brand">
        <div class="sidebar-brand-icon">AJ</div>
        <div class="sidebar-brand-text">
          <h1>AUTOPARTES EL JAVI</h1>
          <p>Ventas e Inventarios</p>
        </div>
      </div>

      <!-- Recuadro de navegación lateral: Agrupado por módulos y filtrado según el rol del usuario -->
      <nav class="sidebar-nav">
        <!-- SECCIÓN: SEGURIDAD Y ACCESO (solo Administrador) -->
        <template v-if="authStore.isAdmin">
          <div class="nav-section-title">Seguridad y Acceso</div>
          <!-- MENÚ / PANTALLA: Gestionar usuarios y roles (/usuarios -> UsuariosView.vue) -->
          <router-link to="/usuarios" class="nav-link">
            <Shield :size="17" />
            <span class="nav-link-text">Gestionar usuarios y roles</span>
          </router-link>
        </template>

        <!-- SECCIÓN: CATÁLOGO Y VEHÍCULOS -->
        <div class="nav-section-title">Catálogo y Vehículos</div>
        <template v-if="authStore.isAlmacenero">
          <!-- MENÚ / PANTALLA: Gestionar categorías de productos (/categorias-marcas -> CategoriasMarcasView.vue) -->
          <router-link to="/categorias-marcas" class="nav-link">
            <Tags :size="17" />
            <span class="nav-link-text">Gestionar categorías de productos</span>
          </router-link>
          <!-- MENÚ / PANTALLA: Gestionar catálogo de vehículos (/vehiculos -> VehiculosView.vue) -->
          <router-link to="/vehiculos" class="nav-link">
            <Car :size="17" />
            <span class="nav-link-text">Gestionar catálogo de vehículos</span>
          </router-link>
        </template>
        <!-- MENÚ / PANTALLA: Autopartes y compatibilidad (/catalogo -> CatalogoView.vue) -->
        <router-link to="/catalogo" class="nav-link">
          <Wrench :size="17" />
          <span class="nav-link-text">
            {{ authStore.isAlmacenero ? 'Autopartes y compatibilidad' : 'Buscar repuestos por compatibilidad' }}
          </span>
        </router-link>

        <!-- SECCIÓN: INVENTARIOS Y ALMACÉN + PROVEEDORES Y ABASTECIMIENTO (Administrador y Almacenero) -->
        <template v-if="authStore.isAlmacenero">
          <div class="nav-section-title">Inventarios y Almacén</div>
          <!-- MENÚ / PANTALLA: Existencias y movimientos (/inventario -> InventarioView.vue) -->
          <router-link to="/inventario" class="nav-link">
            <Boxes :size="17" />
            <span class="nav-link-text">Existencias y movimientos</span>
          </router-link>
          <!-- MENÚ / PANTALLA: Historial de movimientos (Kardex) (/kardex -> KardexView.vue) -->
          <router-link to="/kardex" class="nav-link">
            <History :size="17" />
            <span class="nav-link-text">Historial de movimientos (Kardex)</span>
          </router-link>

          <div class="nav-section-title">Proveedores y Abastecimiento</div>
          <!-- MENÚ / PANTALLA: Proveedores y autopartes (/proveedores -> ProveedoresView.vue) -->
          <router-link to="/proveedores" class="nav-link">
            <Truck :size="17" />
            <span class="nav-link-text">Proveedores y autopartes</span>
          </router-link>
          <!-- MENÚ / PANTALLA: Ingreso de mercadería (/compras -> ComprasView.vue) -->
          <router-link to="/compras" class="nav-link">
            <PackagePlus :size="17" />
            <span class="nav-link-text">Ingreso de mercadería</span>
          </router-link>
        </template>

        <!-- SECCIÓN: CLIENTES + VENTAS, FACTURACIÓN Y CAJA (Administrador y Vendedor) -->
        <template v-if="authStore.isVendedor">
          <div class="nav-section-title">Clientes</div>
          <!-- MENÚ / PANTALLA: Gestionar clientes (/clientes -> ClientesView.vue) -->
          <router-link to="/clientes" class="nav-link">
            <Users :size="17" />
            <span class="nav-link-text">Gestionar clientes</span>
          </router-link>

          <div class="nav-section-title">Ventas, Facturación y Caja</div>
          <!-- MENÚ / PANTALLA: Carrito y registrar venta (/punto-venta -> PuntoVentaView.vue) -->
          <router-link to="/punto-venta" class="nav-link">
            <ShoppingCart :size="17" />
            <span class="nav-link-text">Carrito y registrar venta</span>
          </router-link>
          <!-- MENÚ / PANTALLA: Historial de transacciones (/ventas -> VentasHistorialView.vue) -->
          <router-link to="/ventas" class="nav-link">
            <Receipt :size="17" />
            <span class="nav-link-text">Historial de transacciones</span>
          </router-link>
          <!-- MENÚ / PANTALLA: Consultar flujo de caja diario (/caja-diaria -> CajaDiariaView.vue) -->
          <router-link to="/caja-diaria" class="nav-link">
            <Wallet :size="17" />
            <span class="nav-link-text">Consultar flujo de caja diario</span>
          </router-link>
        </template>

        <!-- SECCIÓN: REPORTES Y EXPORTACIÓN (Administrador y Almacenero) -->
        <template v-if="authStore.isAlmacenero || authStore.isAdmin">
          <div class="nav-section-title">Reportes y Exportación</div>
          <!-- MENÚ / PANTALLA: Generar y exportar reportes (/reportes -> ReportesView.vue) -->
          <router-link to="/reportes" class="nav-link">
            <BarChart3 :size="17" />
            <span class="nav-link-text">Generar y exportar reportes</span>
          </router-link>
        </template>
      </nav>

      <!-- Recuadro inferior del menú lateral: Nombre del usuario activo, rol y botón de cierre de sesión -->
      <div class="sidebar-footer">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;">
          <div style="display: flex; align-items: center; gap: 0.55rem; min-width: 0;">
            <div class="user-avatar">
              {{ authStore.user?.nombre?.[0] || 'U' }}
            </div>
            <div style="min-width: 0;">
              <div style="font-size: 0.78rem; font-weight: 700; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                {{ authStore.userName }}
              </div>
              <div style="font-size: 0.68rem; color: #38bdf8;">{{ authStore.roleName }}</div>
            </div>
          </div>
          <button
            class="btn btn-sm btn-outline"
            style="background: transparent; color: #cbd5e1; border-color: #334155; padding: 0.35rem 0.5rem;"
            title="Cerrar sesión"
            @click="logout"
          >
            <LogOut :size="15" />
          </button>
        </div>
      </div>
    </aside>

    <!-- Área principal derecha: Barra superior fija + vista de la ruta actual -->
    <main class="main-content">
      <!-- Barra superior: Muestra el título de la pantalla actual, usuario activo y botón cerrar sesión -->
      <header class="topbar no-print">
        <div class="topbar-context">
          <span>{{ currentTitle }}</span>
        </div>

        <div class="topbar-actions">
          <div class="user-badge">
            <div class="user-avatar">
              {{ authStore.user?.nombre?.[0] || 'U' }}
            </div>
            <div style="font-size: 0.8rem; font-weight: 600;">
              {{ authStore.userName }} · <span style="color: var(--primary);">{{ authStore.roleName }}</span>
            </div>
          </div>

          <button class="btn btn-sm btn-outline" @click="logout">
            <LogOut :size="14" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </header>

      <RouterView />
    </main>
  </div>
</template>
