<script setup lang="ts">

// PANTALLA: Iniciar sesión (/login)
// BOTONES: "Iniciar sesión", "Administrador", "Vendedor", "Almacenero"
// CONEXIÓN BACKEND: server/routes/auth.routes.js -> auth.controller.js -> auth.service.js (POST /api/auth/login)

import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { getHomeRouteForRole } from '@/router';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const username = ref('');
const password = ref('');
const errorMsg = ref('');
const isSubmitting = ref(false);

const sessionNotice = computed(() => {
  if (route.query.timeout === '1') {
    return 'Su sesión se cerró automáticamente por inactividad (20 minutos). Por favor, inicie sesión nuevamente.';
  }
  if (route.query.expired === '1') {
    return 'Su sesión ha expirado o su cuenta fue desactivada. Por favor, inicie sesión nuevamente.';
  }
  return '';
});

// [PANTALLA: Iniciar sesión] BOTÓN: "Iniciar sesión" -> valida credenciales con POST /api/auth/login
async function handleLogin() {
  if (!username.value || !password.value) {
    errorMsg.value = 'Por favor ingrese su usuario y contraseña.';
    return;
  }

  isSubmitting.value = true;
  errorMsg.value = '';

  const success = await authStore.login(username.value, password.value);
  isSubmitting.value = false;

  if (success) {
    router.push(getHomeRouteForRole(authStore.roleName));
  } else {
    errorMsg.value = authStore.error || 'Credenciales inválidas.';
  }
}

// [PANTALLA: Iniciar sesión] BOTONES: "Administrador", "Vendedor", "Almacenero" -> acceso rápido por rol
function setDemoUser(u: string, p: string) {
  username.value = u;
  password.value = p;
  handleLogin();
}
</script>

<template>
  <!-- Pantalla completa de inicio de sesión (CU-01) -->
  <div class="login-wrapper">
    <!-- Recuadro principal de autenticación -->
    <div class="login-card">
      <!-- Recuadro superior: Marca e identidad de la tienda -->
      <div class="login-brand">
        <div class="brand-badge">AJ</div>
        <h1>AUTOPARTES EL JAVI</h1>
        <p class="brand-desc">Iniciar sesión · Tarija, Bolivia</p>
      </div>

      <!-- Recuadro de aviso si la sesión caducó o se cerró por inactividad -->
      <div v-if="sessionNotice && !errorMsg" class="alert alert-warning">
        <span>{{ sessionNotice }}</span>
      </div>

      <!-- Recuadro de error cuando las credenciales son incorrectas o la cuenta está inactiva -->
      <div v-if="errorMsg" class="alert alert-danger">
        <span>{{ errorMsg }}</span>
      </div>

      <!-- Recuadro del formulario de ingreso (usuario y contraseña) -->
      <form @submit.prevent="handleLogin" class="login-form">
        <div class="form-group">
          <label class="form-label" for="username">Usuario</label>
          <input
            id="username"
            v-model="username"
            type="text"
            class="form-control"
            placeholder="admin, vendedor o almacenero"
            required
            autocomplete="username"
          />
        </div>

        <div class="form-group">
          <label class="form-label" for="password">Contraseña</label>
          <input
            id="password"
            v-model="password"
            type="password"
            class="form-control"
            placeholder="••••••••"
            required
            autocomplete="current-password"
          />
        </div>

        <!-- BOTÓN: "Iniciar sesión" -->
        <button type="submit" class="btn btn-primary btn-lg" :disabled="isSubmitting" style="width: 100%; margin-top: 0.4rem;">
          {{ isSubmitting ? 'Verificando...' : 'Iniciar sesión' }}
        </button>
      </form>

      <!-- Recuadro inferior: Botones de acceso rápido por rol para pruebas/demostración -->
      <div class="demo-accounts">
        <p class="demo-title">Acceso rápido por rol:</p>
        <div class="demo-buttons">
          <!-- BOTÓN: "Administrador" -->
          <button type="button" class="btn btn-outline btn-sm" @click="setDemoUser('admin', 'admin')">
            Administrador
          </button>
          <!-- BOTÓN: "Vendedor" -->
          <button type="button" class="btn btn-outline btn-sm" @click="setDemoUser('vendedor', 'vendedor123')">
            Vendedor
          </button>
          <!-- BOTÓN: "Almacenero" -->
          <button type="button" class="btn btn-outline btn-sm" @click="setDemoUser('almacenero', 'almacen123')">
            Almacenero
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-wrapper {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  padding: 1.5rem;
}

.login-card {
  width: 100%;
  max-width: 400px;
  background: #ffffff;
  border-radius: var(--radius-lg);
  padding: 2rem;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
}

.login-brand {
  text-align: center;
  margin-bottom: 1.5rem;
}

.brand-badge {
  width: 50px;
  height: 50px;
  margin: 0 auto 0.65rem;
  background: linear-gradient(135deg, #0284c7, #38bdf8);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 1.3rem;
  font-weight: 800;
}

.login-brand h1 {
  font-size: 1.35rem;
  color: #0f172a;
}

.brand-desc {
  font-size: 0.9rem;
  font-weight: 600;
  color: #475569;
  margin-top: 0.25rem;
}

.login-form {
  margin-bottom: 1.25rem;
}

.demo-accounts {
  background-color: #f8fafc;
  border: 1px dashed #cbd5e1;
  border-radius: var(--radius-sm);
  padding: 0.8rem;
  text-align: center;
}

.demo-title {
  font-size: 0.74rem;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 0.5rem;
}

.demo-buttons {
  display: flex;
  justify-content: center;
  gap: 0.45rem;
  flex-wrap: wrap;
}
</style>
