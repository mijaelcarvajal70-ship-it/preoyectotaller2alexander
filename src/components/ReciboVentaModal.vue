<script setup lang="ts">
// ============================================================================
// COMPONENTE COMPARTIDO: Modal de Emisión e Impresión de Recibo / Factura (CU-22)
// USADO EN: Carrito y registrar venta, Historial de transacciones,
//           Consultar flujo de caja diario, Gestionar clientes
// BOTONES: "Ticket Térmico (80mm)", "Hoja Carta / A4", "Imprimir Comprobante", "Cerrar"
// ============================================================================
import { computed, ref } from 'vue';

const props = defineProps<{
  show: boolean;
  venta: any;
}>();

const emit = defineEmits(['close']);
const formatoImpresion = ref<'ticket' | 'carta'>('ticket');

const subtotal = computed(() => {
  if (!props.venta?.detalles) return 0;
  return props.venta.detalles.reduce((acc: number, item: any) => acc + (Number(item.subtotal) || 0), 0);
});

function imprimir() {
  window.print();
}
</script>

<template>
  <!-- Recuadro modal: Vista previa e impresión del comprobante de venta (CU-22, RNF-17) -->
  <div v-if="show && venta" class="modal-overlay" @click.self="emit('close')">
    <div class="modal-content modal-lg">
      <!-- Cabecera del modal (no se imprime) con número de comprobante VTA-XXXXXX -->
      <div class="modal-header no-print">
        <h3 class="modal-title">Emitir Recibo o Factura — {{ venta.numero_comprobante || `VTA-${String(venta.id_venta).padStart(6, '0')}` }}</h3>
        <button class="btn btn-outline btn-sm" @click="emit('close')">✕</button>
      </div>

      <!-- Cuerpo imprimible del modal -->
      <div class="modal-body print-area">
        <!-- Barra superior no imprimible: permite elegir formato Ticket 80mm u Hoja Carta/A4 -->
        <div class="format-selector no-print">
          <span>Formato de impresión:</span>
          <!-- BOTÓN: "Ticket Térmico (80mm)" -->
          <button
            type="button"
            class="btn btn-sm"
            :class="formatoImpresion === 'ticket' ? 'btn-primary' : 'btn-outline'"
            @click="formatoImpresion = 'ticket'"
          >
            Ticket Térmico (80mm)
          </button>
          <!-- BOTÓN: "Hoja Carta / A4" -->
          <button
            type="button"
            class="btn btn-sm"
            :class="formatoImpresion === 'carta' ? 'btn-primary' : 'btn-outline'"
            @click="formatoImpresion = 'carta'"
          >
            Hoja Carta / A4
          </button>
        </div>

        <!-- Contenedor del comprobante / ticket -->
        <div class="ticket-container" :class="formatoImpresion === 'carta' ? 'format-carta' : 'format-ticket'">
          <!-- Encabezado de la tienda -->
          <div class="ticket-header">
            <h2>AUTOPARTES EL JAVI</h2>
            <p class="tagline">Comercializadora de Autopartes & Repuestos</p>
            <p>Tarija, Bolivia · Av. Principal Zona Comercial #100</p>
            <p>Teléfono: 78945612 / 71234567</p>
            <p>NIT: 1029384019</p>
            <div class="divider"></div>
            <h3>RECIBO DE VENTA / NOTA DE ENTREGA</h3>
            <p class="ticket-number">N° {{ venta.numero_comprobante || `VTA-${String(venta.id_venta).padStart(6, '0')}` }}</p>
            <p class="ticket-date">Fecha: {{ new Date(venta.fecha).toLocaleString() }}</p>
            <p>Atendido por: {{ venta.vendedor_nombre }} {{ venta.vendedor_apellido || '' }}</p>
            <p>Método de Pago: <strong>{{ venta.metodo_pago_nombre || venta.metodo_pago }}</strong></p>
            <p v-if="venta.estado === 'ANULADA'" class="ticket-anulado">*** VENTA ANULADA ***</p>
          </div>

          <div class="divider"></div>

          <!-- Datos del Cliente -->
          <div class="ticket-client">
            <p><strong>Cliente:</strong> {{ venta.cliente_nombre || 'Cliente Particular / Mostrador' }}</p>
            <p><strong>NIT / CI:</strong> {{ venta.cliente_nit_ci || '0000000' }}</p>
            <p v-if="venta.cliente_telefono"><strong>Tel:</strong> {{ venta.cliente_telefono }}</p>
          </div>

          <div class="divider"></div>

          <!-- Detalle de Productos -->
          <table class="ticket-table">
            <thead>
              <tr>
                <th style="text-align: left;">Cant.</th>
                <th style="text-align: left;">Descripción</th>
                <th style="text-align: right;">P.Unit</th>
                <th style="text-align: right;">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in venta.detalles" :key="d.id_detalle_venta">
                <td>{{ d.cantidad }}</td>
                <td>
                  <strong>{{ d.producto_nombre }}</strong>
                  <div class="item-code">Cód: {{ d.producto_codigo }}</div>
                </td>
                <td style="text-align: right;">Bs {{ Number(d.precio_unitario).toFixed(2) }}</td>
                <td style="text-align: right;">Bs {{ Number(d.subtotal).toFixed(2) }}</td>
              </tr>
            </tbody>
          </table>

          <div class="divider"></div>

          <!-- Totales -->
          <div class="ticket-totals">
            <div class="total-row">
              <span>Subtotal:</span>
              <span>Bs {{ subtotal.toFixed(2) }}</span>
            </div>
            <div v-if="Number(venta.descuento) > 0" class="total-row text-danger">
              <span>Descuento:</span>
              <span>- Bs {{ Number(venta.descuento).toFixed(2) }}</span>
            </div>
            <div class="total-row total-final">
              <span>TOTAL A PAGAR:</span>
              <span>Bs {{ Number(venta.total).toFixed(2) }}</span>
            </div>
          </div>

          <div class="divider"></div>

          <!-- Pie de página -->
          <div class="ticket-footer">
            <p>¡Gracias por su preferencia!</p>
            <p>Autopartes El Javi garantizando la calidad y compatibilidad de su vehículo.</p>
            <p class="legal">Documento válido para control de garantías y cambios dentro de los 7 días calendario presentando este comprobante.</p>
          </div>
        </div>
      </div>

      <!-- Pie del modal (no se imprime): botones para cerrar o mandar a imprimir -->
      <div class="modal-footer no-print">
        <!-- BOTÓN: "Cerrar" -->
        <button class="btn btn-secondary" @click="emit('close')">Cerrar</button>
        <!-- BOTÓN: "Imprimir Comprobante" -->
        <button class="btn btn-primary" @click="imprimir">
          <span>🖨️</span> Imprimir Comprobante
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.format-selector {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
  flex-wrap: wrap;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text-muted);
}

.ticket-container {
  max-width: 340px;
  margin: 0 auto;
  padding: 1.25rem;
  background: #ffffff;
  border: 1px dashed #cbd5e1;
  font-family: 'Courier New', Courier, monospace, sans-serif;
  color: #0f172a;
}

.ticket-container.format-carta {
  max-width: 680px;
  padding: 2rem;
  border: 1px solid #cbd5e1;
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
}

.ticket-header {
  text-align: center;
  font-size: 0.825rem;
}

.ticket-header h2 {
  font-size: 1.35rem;
  font-weight: 800;
  margin-bottom: 0.2rem;
  letter-spacing: 0.05em;
}

.tagline {
  font-size: 0.75rem;
  color: #475569;
  margin-bottom: 0.5rem;
}

.ticket-number {
  font-weight: 800;
  font-size: 1.05rem;
  margin: 0.3rem 0;
}

.ticket-anulado {
  color: #dc2626;
  font-weight: 800;
  font-size: 1rem;
  margin-top: 0.5rem;
}

.divider {
  border-top: 1px dashed #94a3b8;
  margin: 0.75rem 0;
}

.ticket-client {
  font-size: 0.85rem;
  line-height: 1.4;
}

.ticket-table {
  width: 100%;
  font-size: 0.8rem;
  border-collapse: collapse;
}

.ticket-table th {
  padding: 0.35rem 0;
  border-bottom: 1px dashed #94a3b8;
  font-weight: 700;
}

.ticket-table td {
  padding: 0.4rem 0;
  vertical-align: top;
}

.item-code {
  font-size: 0.7rem;
  color: #64748b;
}

.ticket-totals {
  font-size: 0.875rem;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.total-row {
  display: flex;
  justify-content: space-between;
}

.total-final {
  font-size: 1.15rem;
  font-weight: 800;
  border-top: 1px solid #0f172a;
  padding-top: 0.4rem;
  margin-top: 0.2rem;
}

.ticket-footer {
  text-align: center;
  font-size: 0.75rem;
  color: #475569;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.legal {
  font-size: 0.65rem;
  color: #94a3b8;
  margin-top: 0.3rem;
}

@media print {
  .ticket-container {
    border: none;
    padding: 0;
  }

  .ticket-container.format-ticket {
    width: 80mm;
    max-width: 80mm;
  }

  .ticket-container.format-carta {
    width: 100%;
    max-width: 100%;
  }
}
</style>
