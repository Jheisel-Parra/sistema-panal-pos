// ============================================================================
// TIPOS DE DATOS CENTRALES - SISTEMA PANAL (Alineados 1:1 con schema.prisma)
// ============================================================================

export type NombreRol = 'ADMIN' | 'VENDEDOR' | 'AUDITOR';

export type MonedaMetodoPago = 'USD' | 'VES' | 'USDT' | 'OTRA';

export type ModalidadVenta = 'CONTADO' | 'APARTADO' | 'CREDITO';

export type EstadoVenta = 'COMPLETADA' | 'PENDIENTE_PAGO' | 'ENTREGADA_CREDITO' | 'ANULADA';

export type CategoriaGasto =
  | 'DELIVERY'
  | 'ENVIO_NACIONAL'
  | 'EMPAQUE_EXTRA'
  | 'SERVICIOS'
  | 'ALQUILER'
  | 'COMISION_BANCARIA'
  | 'OTRO';

export type MotivoBajaInventario =
  | 'DANADO_ROTURA'
  | 'MAL_CONTEO'
  | 'VENCIMIENTO_MERMA'
  | 'EXTRAVIO_HURTO'
  | 'USO_INTERNO_TESTER'
  | 'OTRO';

export interface BajaInventario {
  id: number;
  variante_id: number;
  sku: string;
  producto_nombre: string;
  nombre_variante: string;
  motivo: MotivoBajaInventario;
  cantidad: number;
  costo_unitario_usdt: number;
  perdida_total_usdt: number;
  observacion: string;
  usuario_nombre: string;
  fecha_baja: string;
}

export interface Usuario {
  id: number;
  rol: NombreRol;
  nombre_completo: string;
  correo: string;
  usuario_login: string;
  totp_habilitado: boolean;
}

export interface TasaCambio {
  id: number;
  tasa_bcv_ves: number;
  tasa_dolar_bcv_oficial_ves?: number;
  tasa_usdt_ves: number;
  tasa_euro_bcv_ves?: number;
  tasa_euro_paralelo_ves?: number;
  brecha_porcentaje: number;
  fuente: 'API_AUTOMATICA' | 'MANUAL';
  observacion?: string;
  creado_en: string;
  usuario_nombre: string;
}

export interface RegistroHistoricoDivisaDia {
  fecha: string; // YYYY-MM-DD
  usd_bcv: number;
  usdt_paralelo: number;
  euro_bcv: number;
  euro_paralelo: number;
  brecha_usd_porcentaje: number;
}

export interface MetodoPago {
  id: number;
  nombre: string;
  moneda: MonedaMetodoPago;
  codigo_moneda_personalizada?: string;
  tasa_respecto_usd?: number;
  requiere_referencia: boolean;
  comision_porcentaje: number;
  activo: boolean;
}

export interface CampoAtributoCategoria {
  clave: string;
  etiqueta: string;
  tipo: 'text' | 'select' | 'number';
  opciones?: string[];
  requerido: boolean;
}

export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string;
  icono: string;
  esquema_atributos: CampoAtributoCategoria[];
  activo?: boolean;
}

export interface Marca {
  id: number;
  nombre: string;
  categoria_id?: number; // ID del rubro al que pertenece (o undefined si es general)
  activo?: boolean;
}

export interface VarianteProducto {
  id: number;
  producto_id: number;
  sku: string;
  codigo_barras?: string;
  nombre_variante: string;
  imagen_url?: string;
  atributos: Record<string, string | number>;
  stock_actual: number;
  stock_reservado: number;
  stock_minimo: number;
  costo_unitario_usdt: number;
  precio_nominal_usd: number;
  precio_base_original_usd?: number;
  descuento_tipo?: 'PORCENTAJE' | 'MONTO_USD';
  descuento_valor?: number;
  descuento_porcentaje?: number;
  activo?: boolean;
}

export interface Producto {
  id: number;
  categoria_id: number;
  nombre: string;
  marca: string;
  proveedor_id?: number;
  proveedor_nombre?: string;
  descripcion: string;
  imagen_url?: string;
  admite_apartado: boolean;
  admite_credito: boolean;
  activo?: boolean;
  variantes: VarianteProducto[];
}

export interface Insumo {
  id: number;
  codigo: string;
  nombre: string;
  unidad_medida: string;
  stock_actual: number;
  stock_minimo: number;
  costo_unitario_usdt: number;
  activo?: boolean;
}

export interface Cliente {
  id: number;
  cedula_rif: string;
  nombre_completo: string;
  telefono_whatsapp: string;
  direccion: string;
  limite_credito_usd: number;
  saldo_deudor_usd: number;
  es_cliente_general: boolean;
  activo?: boolean;
}

export type TipoProveedor = 'MERCANCIA' | 'INSUMOS_GASTOS' | 'AMBOS';

export interface Proveedor {
  id: number;
  rif_cedula: string;
  nombre_empresa: string;
  contacto_nombre: string;
  telefono: string;
  tipo?: TipoProveedor;
  activo?: boolean;
}

export interface CompraRegistrada {
  id: number;
  codigo_compra: string;
  proveedor_nombre: string;
  numero_factura?: string;
  sku: string;
  producto_nombre: string;
  nombre_variante: string;
  cantidad: number;
  costo_unitario_usdt: number;
  total_compra_usdt: number;
  tasa_bcv_snapshot: number;
  tasa_usdt_snapshot: number;
  usuario_nombre: string;
  fecha_compra: string;
}

export interface PagoVenta {
  id: string;
  metodo_pago_id: number;
  metodo_nombre: string;
  moneda: MonedaMetodoPago;
  es_abono_posterior: boolean;
  tasa_bcv_snapshot: number;
  tasa_usdt_snapshot: number;
  monto_nominal_usd: number;
  monto_recibido_ves?: number;
  equivalente_real_usdt: number;
  perdida_diferencial_usdt: number;
  referencia_bancaria?: string;
  fecha_pago: string;
}

export interface DetalleVentaItem {
  variante_id: number;
  sku: string;
  producto_nombre: string;
  nombre_variante: string;
  cantidad: number;
  precio_nominal_usd: number;
  costo_unitario_usdt: number;
  subtotal_nominal_usd: number;
  subtotal_costo_usdt: number;
}

export interface InsumoVentaItem {
  insumo_id: number;
  nombre: string;
  cantidad: number;
  costo_unitario_usdt: number;
  subtotal_costo_usdt: number;
}

export interface Venta {
  id: number;
  numero_control: string;
  cliente_id: number;
  cliente_nombre: string;
  usuario_nombre: string;
  modalidad: ModalidadVenta;
  estado: EstadoVenta;
  tasa_bcv_snapshot: number;
  tasa_usdt_snapshot: number;
  subtotal_nominal_usd: number;
  descuento_nominal_usd: number;
  total_nominal_usd: number;
  total_equivalente_ves: number;
  monto_abonado_usd: number;
  saldo_pendiente_usd: number;
  fecha_vencimiento?: string;
  // Espejo de Rentabilidad Real (Privado para ADMIN / AUDITOR)
  ingreso_real_usdt: number;
  costo_productos_total_usdt: number;
  costo_insumos_total_usdt: number;
  gastos_asociados_usdt: number;
  perdida_diferencial_usdt: number;
  ganancia_neta_real_usdt: number;
  detalles: DetalleVentaItem[];
  pagos: PagoVenta[];
  insumos_utilizados: InsumoVentaItem[];
  notas?: string;
  motivo_anulacion?: string;
  fecha_anulacion?: string;
  historial_cambios?: string[];
  fecha_venta: string;
}

export interface GastoOperativo {
  id: number;
  venta_numero_control?: string;
  metodo_pago_nombre: string;
  categoria: CategoriaGasto;
  descripcion: string;
  tasa_bcv_snapshot: number;
  tasa_usdt_snapshot: number;
  monto_pagado_ves?: number;
  equivalente_real_usdt: number;
  referencia?: string;
  fecha_gasto: string;
}

export interface BitacoraAuditoria {
  id: number;
  usuario_nombre: string;
  rol: NombreRol;
  accion: string;
  entidad: string;
  entidad_id: string;
  valores_anteriores?: Record<string, unknown>;
  valores_nuevos?: Record<string, unknown>;
  creado_en: string;
}

export type FormatoFacturaPdf = 'TICKET_80MM' | 'CARTA_A4';

export type MonedaBasePrecios = 'USD_BCV' | 'EUR_BCV' | 'USDT';

export interface DatosEmpresa {
  nombre_comercial: string;
  rif: string;
  direccion_fiscal: string;
  telefono_contacto: string;
  correo_instagram: string;
  logo_url?: string;
  mensaje_pie_factura: string;
  formato_predeterminado: FormatoFacturaPdf;
  moneda_base_precios?: MonedaBasePrecios;
}
