import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  BajaInventario,
  BitacoraAuditoria,
  Categoria,
  Cliente,
  CompraRegistrada,
  DatosEmpresa,
  GastoOperativo,
  Insumo,
  Marca,
  MetodoPago,
  ModalidadVenta,
  MonedaBasePrecios,
  MotivoBajaInventario,
  NombreRol,
  PagoVenta,
  Producto,
  Proveedor,
  TasaCambio,
  Usuario,
  VarianteProducto,
  Venta,
} from '../types/panal';
import {
  BAJAS_INICIALES,
  BITACORA_INICIAL,
  CATEGORIAS_INICIALES,
  CLIENTES_INICIALES,
  COMPRAS_INICIALES,
  EMPRESA_INICIAL,
  GASTOS_INICIALES,
  INSUMOS_INICIALES,
  MARCAS_INICIALES,
  METODOS_PAGO_INICIALES,
  PRODUCTOS_INICIALES,
  PROVEEDORES_INICIALES,
  TASAS_INICIALES,
  VENTAS_INICIALES,
} from '../data/seedData';
import {
  calcularBrechaPorcentaje,
  calcularImpactoPago,
  configurarMonedaActivaFormateador,
  redondear2,
} from '../utils/finanzas';

interface NuevaVentaInput {
  clienteId: number;
  modalidad: ModalidadVenta;
  descuentoNominalUsd: number;
  fechaVencimiento?: string;
  notas?: string;
  items: { varianteId: number; cantidad: number }[];
  insumos: { insumoId: number; cantidad: number }[];
  pagos: { metodoPagoId: number; montoNominalUsd: number; referenciaBancaria?: string }[];
}

interface NuevoProductoInput {
  categoriaId: number;
  nombre: string;
  marca: string;
  proveedorId?: number;
  proveedorNombre?: string;
  descripcion: string;
  imagenUrl?: string;
  admiteApartado: boolean;
  admiteCredito: boolean;
  sku: string;
  nombreVariante: string;
  atributos: Record<string, string | number>;
  stockActual: number;
  stockMinimo: number;
  costoUnitarioUsdt: number;
  precioNominalUsd: number;
}

interface PanalContextType {
  usuarioActual: Usuario;
  puedeVerCostosReales: boolean;
  tasaActiva: TasaCambio;
  historialTasas: TasaCambio[];
  actualizarTasas: (
    bcv: number,
    usdt: number,
    fuente: 'API_AUTOMATICA' | 'MANUAL',
    observacion?: string,
    euroBcv?: number,
    euroParalelo?: number
  ) => void;
  sincronizarTasasConApiReal: () => Promise<boolean>;
  metodosPago: MetodoPago[];
  categorias: Categoria[];
  marcas: Marca[];
  productos: Producto[];
  insumos: Insumo[];
  clientes: Cliente[];
  proveedores: Proveedor[];
  compras: CompraRegistrada[];
  ventas: Venta[];
  gastos: GastoOperativo[];
  bajasInventario: BajaInventario[];
  bitacora: BitacoraAuditoria[];
  datosEmpresa: DatosEmpresa;
  monedaBasePrecios: MonedaBasePrecios;
  cambiarMonedaBasePrecios: (moneda: MonedaBasePrecios) => void;
  actualizarDatosEmpresa: (nuevosDatos: DatosEmpresa) => void;
  registrarVenta: (input: NuevaVentaInput) => Venta;
  registrarAbono: (
    ventaId: number,
    metodoPagoId: number,
    montoNominalUsd: number,
    referenciaBancaria?: string
  ) => { ventaActualizada: Venta; pagoRegistrado: PagoVenta; saldoAnteriorUsd: number } | undefined;
  anularVenta: (ventaId: number, motivo: string) => void;
  procesarCambioDevolucionVenta: (params: {
    ventaId: number;
    varianteOriginalId: number;
    cantidadDevolver: number;
    esCambioPorOtro: boolean;
    varianteNuevaId?: number;
    metodoPagoDiferenciaId?: number;
    observacion?: string;
  }) => void;
  crearProductoConVariante: (input: NuevoProductoInput) => void;
  editarProductoConVariante: (
    productoId: number,
    varianteId: number,
    input: NuevoProductoInput
  ) => void;
  alternarEstadoVarianteProducto: (varianteId: number) => void;
  eliminarVarianteProducto: (varianteId: number) => void;
  aplicarDescuentoVariante: (
    varianteId: number,
    tipo: 'PORCENTAJE' | 'MONTO_USD',
    valor: number
  ) => void;
  quitarDescuentoVariante: (varianteId: number) => void;
  agregarCategoria: (cat: Omit<Categoria, 'id'>) => void;
  alternarEstadoCategoria: (id: number) => void;
  eliminarCategoria: (id: number) => void;
  agregarMarca: (marca: Omit<Marca, 'id'>) => Marca;
  alternarEstadoMarca: (id: number) => void;
  eliminarMarca: (id: number) => void;
  registrarEntradaCompra: (
    varianteId: number,
    cantidad: number,
    nuevoCostoUsdt: number,
    proveedorNombre: string,
    numeroFactura?: string
  ) => CompraRegistrada;
  registrarEntradaInsumo: (
    insumoId: number,
    cantidad: number,
    nuevoCostoUnitarioUsdt: number,
    proveedorNombre: string,
    numeroFactura?: string
  ) => CompraRegistrada;
  crearInsumo: (
    nombre: string,
    codigo: string,
    cantidadInicial: number,
    costoUnitarioUsdt: number,
    unidadMedida?: string
  ) => Insumo;
  alternarEstadoInsumo: (id: number) => void;
  eliminarInsumo: (id: number) => void;
  agregarMetodoPago: (metodo: Omit<MetodoPago, 'id'>) => MetodoPago;
  alternarEstadoMetodoPago: (id: number) => void;
  eliminarMetodoPago: (id: number) => void;
  agregarProveedor: (prov: Omit<Proveedor, 'id'>) => Proveedor;
  alternarEstadoProveedor: (id: number) => void;
  eliminarProveedor: (id: number) => void;
  registrarBajaInventario: (
    varianteId: number,
    cantidad: number,
    motivo: MotivoBajaInventario,
    observacion: string
  ) => void;
  registrarGastoOperativo: (gasto: Omit<GastoOperativo, 'id' | 'tasa_bcv_snapshot' | 'tasa_usdt_snapshot' | 'fecha_gasto'>) => void;
  agregarCliente: (cliente: Omit<Cliente, 'id' | 'saldo_deudor_usd' | 'es_cliente_general'>) => Cliente;
  editarCliente: (
    id: number,
    cliente: Omit<Cliente, 'id' | 'saldo_deudor_usd' | 'es_cliente_general'>
  ) => void;
  alternarEstadoCliente: (id: number) => void;
  eliminarCliente: (id: number) => void;
  actualizarFotoVariante: (varianteId: number, nuevaImagenUrl: string) => void;
  exportarRespaldoJson: () => void;
  restaurarRespaldoJson: (contenidoJson: string) => { ok: boolean; error?: string };
  restablecerDemo: () => void;
}

const PanalContext = createContext<PanalContextType | undefined>(undefined);

const STORAGE_KEY = 'panal_erp_state_v3';

export const PanalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [usuarioActual] = useState<Usuario>({
    id: 1,
    rol: 'ADMIN',
    nombre_completo: 'Jheisel Parra',
    correo: 'jheisel@panal.ve',
    usuario_login: 'jheisel_parra',
    totp_habilitado: false,
  });

  const [historialTasas, setHistorialTasas] = useState<TasaCambio[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).historialTasas || TASAS_INICIALES;
      } catch {
        return TASAS_INICIALES;
      }
    }
    return TASAS_INICIALES;
  });

  const [metodosPago, setMetodosPago] = useState<MetodoPago[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).metodosPago || METODOS_PAGO_INICIALES;
      } catch {
        return METODOS_PAGO_INICIALES;
      }
    }
    return METODOS_PAGO_INICIALES;
  });

  const [categorias, setCategorias] = useState<Categoria[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).categorias || CATEGORIAS_INICIALES;
      } catch {
        return CATEGORIAS_INICIALES;
      }
    }
    return CATEGORIAS_INICIALES;
  });

  const [marcas, setMarcas] = useState<Marca[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).marcas || MARCAS_INICIALES;
      } catch {
        return MARCAS_INICIALES;
      }
    }
    return MARCAS_INICIALES;
  });

  const [productos, setProductos] = useState<Producto[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).productos || PRODUCTOS_INICIALES;
      } catch {
        return PRODUCTOS_INICIALES;
      }
    }
    return PRODUCTOS_INICIALES;
  });

  const [insumos, setInsumos] = useState<Insumo[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).insumos || INSUMOS_INICIALES;
      } catch {
        return INSUMOS_INICIALES;
      }
    }
    return INSUMOS_INICIALES;
  });

  const [clientes, setClientes] = useState<Cliente[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).clientes || CLIENTES_INICIALES;
      } catch {
        return CLIENTES_INICIALES;
      }
    }
    return CLIENTES_INICIALES;
  });

  const [proveedores, setProveedores] = useState<Proveedor[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).proveedores || PROVEEDORES_INICIALES;
      } catch {
        return PROVEEDORES_INICIALES;
      }
    }
    return PROVEEDORES_INICIALES;
  });

  const [compras, setCompras] = useState<CompraRegistrada[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).compras || COMPRAS_INICIALES;
      } catch {
        return COMPRAS_INICIALES;
      }
    }
    return COMPRAS_INICIALES;
  });

  const [ventas, setVentas] = useState<Venta[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).ventas || VENTAS_INICIALES;
      } catch {
        return VENTAS_INICIALES;
      }
    }
    return VENTAS_INICIALES;
  });

  const [gastos, setGastos] = useState<GastoOperativo[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).gastos || GASTOS_INICIALES;
      } catch {
        return GASTOS_INICIALES;
      }
    }
    return GASTOS_INICIALES;
  });

  const [bajasInventario, setBajasInventario] = useState<BajaInventario[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).bajasInventario || BAJAS_INICIALES;
      } catch {
        return BAJAS_INICIALES;
      }
    }
    return BAJAS_INICIALES;
  });

  const [bitacora, setBitacora] = useState<BitacoraAuditoria[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).bitacora || BITACORA_INICIAL;
      } catch {
        return BITACORA_INICIAL;
      }
    }
    return BITACORA_INICIAL;
  });

  const [datosEmpresa, setDatosEmpresa] = useState<DatosEmpresa>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).datosEmpresa || EMPRESA_INICIAL;
      } catch {
        return EMPRESA_INICIAL;
      }
    }
    return EMPRESA_INICIAL;
  });

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        historialTasas,
        metodosPago,
        categorias,
        marcas,
        productos,
        insumos,
        clientes,
        proveedores,
        compras,
        ventas,
        gastos,
        bajasInventario,
        bitacora,
        datosEmpresa,
      })
    );
  }, [historialTasas, metodosPago, categorias, marcas, productos, insumos, clientes, proveedores, compras, ventas, gastos, bajasInventario, bitacora, datosEmpresa]);

  const tasaBaseRaw = historialTasas[0];
  const monedaBasePrecios: MonedaBasePrecios = datosEmpresa.moneda_base_precios || 'USD_BCV';
  configurarMonedaActivaFormateador(monedaBasePrecios);

  const euroBcvVigente = redondear2(
    tasaBaseRaw.tasa_euro_bcv_ves || tasaBaseRaw.tasa_bcv_ves * 1.08
  );
  const tasaEfectivaVentaVes =
    monedaBasePrecios === 'EUR_BCV'
      ? euroBcvVigente
      : monedaBasePrecios === 'USDT'
      ? tasaBaseRaw.tasa_usdt_ves
      : tasaBaseRaw.tasa_bcv_ves;

  const tasaActiva: TasaCambio = {
    ...tasaBaseRaw,
    tasa_dolar_bcv_oficial_ves: tasaBaseRaw.tasa_bcv_ves,
    tasa_euro_bcv_ves: euroBcvVigente,
    tasa_bcv_ves: tasaEfectivaVentaVes,
    brecha_porcentaje: calcularBrechaPorcentaje(tasaEfectivaVentaVes, tasaBaseRaw.tasa_usdt_ves),
  };

  // Regla de seguridad E: VENDEDOR nunca debe ver costos en USDT ni margenes reales
  const puedeVerCostosReales = usuarioActual.rol === 'ADMIN' || usuarioActual.rol === 'AUDITOR';

  const registrarAuditoria = (
    accion: string,
    entidad: string,
    entidad_id: string,
    valores_anteriores?: Record<string, unknown>,
    valores_nuevos?: Record<string, unknown>
  ) => {
    const nuevoRegistro: BitacoraAuditoria = {
      id: Date.now(),
      usuario_nombre: usuarioActual.nombre_completo,
      rol: usuarioActual.rol,
      accion,
      entidad,
      entidad_id,
      valores_anteriores,
      valores_nuevos,
      creado_en: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    setBitacora((prev) => [nuevoRegistro, ...prev]);
  };

  const actualizarTasas = (
    bcv: number,
    usdt: number,
    fuente: 'API_AUTOMATICA' | 'MANUAL',
    observacion?: string,
    euroBcv?: number,
    euroParalelo?: number
  ) => {
    const bcvRed = redondear2(bcv);
    const usdtRed = redondear2(usdt);
    const euroBcvRed = euroBcv
      ? redondear2(euroBcv)
      : tasaBaseRaw.tasa_euro_bcv_ves
      ? redondear2(tasaBaseRaw.tasa_euro_bcv_ves * (bcvRed / (tasaBaseRaw.tasa_bcv_ves || bcvRed)))
      : redondear2(bcvRed * 1.08);
    const euroParRed = euroParalelo
      ? redondear2(euroParalelo)
      : tasaBaseRaw.tasa_euro_paralelo_ves
      ? redondear2(tasaBaseRaw.tasa_euro_paralelo_ves * (usdtRed / (tasaBaseRaw.tasa_usdt_ves || usdtRed)))
      : redondear2(usdtRed * 1.08);

    if (
      fuente === 'API_AUTOMATICA' &&
      bcvRed === tasaBaseRaw.tasa_bcv_ves &&
      usdtRed === tasaBaseRaw.tasa_usdt_ves
    ) {
      // Si ya teníamos la misma tasa BCV y USDT pero faltaba el Euro, actualizamos silenciosamente el registro activo
      if (!tasaBaseRaw.tasa_euro_bcv_ves && euroBcv) {
        setHistorialTasas((prev) =>
          prev.map((t, idx) =>
            idx === 0
              ? { ...t, tasa_euro_bcv_ves: euroBcvRed, tasa_euro_paralelo_ves: euroParRed }
              : t
          )
        );
      }
      return;
    }

    const brecha = calcularBrechaPorcentaje(bcvRed, usdtRed);
    const nuevaTasa: TasaCambio = {
      id: historialTasas.length + 1,
      tasa_bcv_ves: bcvRed,
      tasa_usdt_ves: usdtRed,
      tasa_euro_bcv_ves: euroBcvRed,
      tasa_euro_paralelo_ves: euroParRed,
      brecha_porcentaje: brecha,
      fuente,
      observacion: observacion || 'Actualización de tasa cambiaria',
      creado_en: new Date().toISOString().slice(0, 16).replace('T', ' '),
      usuario_nombre: usuarioActual.nombre_completo,
    };

    registrarAuditoria(
      fuente === 'MANUAL' ? 'CAMBIO_TASA_MANUAL' : 'SINCRONIZACION_API_TASAS',
      'tasas_cambio',
      String(nuevaTasa.id),
      {
        tasa_bcv_ves: tasaBaseRaw.tasa_bcv_ves,
        tasa_usdt_ves: tasaBaseRaw.tasa_usdt_ves,
        tasa_euro_bcv_ves: tasaBaseRaw.tasa_euro_bcv_ves,
      },
      {
        tasa_bcv_ves: nuevaTasa.tasa_bcv_ves,
        tasa_usdt_ves: nuevaTasa.tasa_usdt_ves,
        tasa_euro_bcv_ves: nuevaTasa.tasa_euro_bcv_ves,
        brecha_porcentaje: brecha,
      }
    );

    setHistorialTasas((prev) => [nuevaTasa, ...prev]);
  };

  const sincronizarTasasConApiReal = async (): Promise<boolean> => {
    try {
      const apiBase =
        import.meta.env.VITE_DOLAR_API_URL || 'https://ve.dolarapi.com/v1';
      const [respDolares, respEuros] = await Promise.all([
        fetch(`${apiBase}/dolares`),
        fetch(`${apiBase}/euros`).catch(() => null),
      ]);
      if (!respDolares.ok) return false;
      const dataDolares: { fuente: string; promedio: number; fechaActualizacion?: string }[] =
        await respDolares.json();
      const oficial = dataDolares.find((d) => d.fuente === 'oficial');
      const paralelo = dataDolares.find((d) => d.fuente === 'paralelo');

      let euroBcvReal: number | undefined;
      let euroParaleloReal: number | undefined;
      if (respEuros && respEuros.ok) {
        const dataEuros: { fuente: string; promedio: number }[] = await respEuros.json();
        const eurOficial = dataEuros.find((e) => e.fuente === 'oficial');
        const eurParalelo = dataEuros.find((e) => e.fuente === 'paralelo');
        if (eurOficial?.promedio) euroBcvReal = redondear2(eurOficial.promedio);
        if (eurParalelo?.promedio) euroParaleloReal = redondear2(eurParalelo.promedio);
      }

      if (oficial?.promedio && paralelo?.promedio) {
        const bcvReal = redondear2(oficial.promedio);
        const usdtReal = redondear2(paralelo.promedio);
        actualizarTasas(
          bcvReal,
          usdtReal,
          'API_AUTOMATICA',
          'Sincronización en vivo con API Oficial ve.dolarapi.com (USD BCV + USDT + EUR BCV)',
          euroBcvReal,
          euroParaleloReal
        );
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  // Al iniciar la aplicacion, consulta la API real de Venezuela automaticamente
  useEffect(() => {
    sincronizarTasasConApiReal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const registrarVenta = (input: NuevaVentaInput): Venta => {
    const cliente = clientes.find((c) => c.id === input.clienteId) || clientes[0];
    const bcvSnap = tasaActiva.tasa_bcv_ves;
    const usdtSnap = tasaActiva.tasa_usdt_ves;

    // 1. Armar detalles de producto y actualizar stock
    const detalles = input.items.map((item) => {
      let varianteEncontrada: VarianteProducto | undefined;
      let nombreProd = '';
      productos.forEach((p) => {
        const v = p.variantes.find((va) => va.id === item.varianteId);
        if (v) {
          varianteEncontrada = v;
          nombreProd = p.nombre;
        }
      });

      if (!varianteEncontrada) {
        throw new Error('Variante no encontrada');
      }

      return {
        variante_id: varianteEncontrada.id,
        sku: varianteEncontrada.sku,
        producto_nombre: nombreProd,
        nombre_variante: varianteEncontrada.nombre_variante,
        cantidad: item.cantidad,
        precio_nominal_usd: varianteEncontrada.precio_nominal_usd,
        costo_unitario_usdt: varianteEncontrada.costo_unitario_usdt,
        subtotal_nominal_usd: redondear2(varianteEncontrada.precio_nominal_usd * item.cantidad),
        subtotal_costo_usdt: redondear2(varianteEncontrada.costo_unitario_usdt * item.cantidad),
      };
    });

    // 2. Insumos de empaque utilizados
    const insumosUtilizados = input.insumos.map((ins) => {
      const insumoObj = insumos.find((i) => i.id === ins.insumoId)!;
      return {
        insumo_id: insumoObj.id,
        nombre: insumoObj.nombre,
        cantidad: ins.cantidad,
        costo_unitario_usdt: insumoObj.costo_unitario_usdt,
        subtotal_costo_usdt: redondear2(insumoObj.costo_unitario_usdt * ins.cantidad),
      };
    });

    const subtotalNominalUsd = redondear2(detalles.reduce((acc, d) => acc + d.subtotal_nominal_usd, 0));
    const totalNominalUsd = redondear2(Math.max(0, subtotalNominalUsd - input.descuentoNominalUsd));
    const totalEquivalenteVes = redondear2(totalNominalUsd * bcvSnap);

    // 3. Procesar pagos mixtos con su impacto en USDT (limitando para nunca superar totalNominalUsd)
    let acumuladoUsd = 0;
    const pagosProcesados = input.pagos
      .map((p, idx) => {
        const disponible = redondear2(Math.max(0, totalNominalUsd - acumuladoUsd));
        const montoAjustado = redondear2(Math.min(Math.max(0, p.montoNominalUsd), disponible));
        acumuladoUsd = redondear2(acumuladoUsd + montoAjustado);

        const metodo = metodosPago.find((m) => m.id === p.metodoPagoId)!;
        const impacto = calcularImpactoPago(montoAjustado, metodo.moneda, bcvSnap, usdtSnap);

        return {
          id: `PAG-${Date.now()}-${idx}`,
          metodo_pago_id: metodo.id,
          metodo_nombre: metodo.nombre,
          moneda: metodo.moneda,
          es_abono_posterior: false,
          tasa_bcv_snapshot: bcvSnap,
          tasa_usdt_snapshot: usdtSnap,
          monto_nominal_usd: impacto.montoNominalUsd,
          monto_recibido_ves: impacto.montoRecibidoVes,
          equivalente_real_usdt: impacto.equivalenteRealUsdt,
          perdida_diferencial_usdt: impacto.perdidaDiferencialUsdt,
          referencia_bancaria: p.referenciaBancaria,
          fecha_pago: new Date().toISOString().slice(0, 16).replace('T', ' '),
        };
      })
      .filter((p) => p.monto_nominal_usd > 0);

    const montoAbonadoUsd = redondear2(pagosProcesados.reduce((acc, p) => acc + p.monto_nominal_usd, 0));
    const saldoPendienteUsd =
      input.modalidad === 'CONTADO' ? 0 : redondear2(Math.max(0, totalNominalUsd - montoAbonadoUsd));

    const ingresoRealUsdt = redondear2(pagosProcesados.reduce((acc, p) => acc + p.equivalente_real_usdt, 0));
    const costoProductosTotalUsdt = redondear2(detalles.reduce((acc, d) => acc + d.subtotal_costo_usdt, 0));
    const costoInsumosTotalUsdt = redondear2(insumosUtilizados.reduce((acc, i) => acc + i.subtotal_costo_usdt, 0));
    const perdidaDiferencialUsdt = redondear2(
      pagosProcesados.reduce((acc, p) => acc + p.perdida_diferencial_usdt, 0)
    );
    const gananciaNetaRealUsdt = redondear2(
      ingresoRealUsdt - costoProductosTotalUsdt - costoInsumosTotalUsdt
    );

    const numeroControl = `PNL-000${ventas.length + 101}`;
    const nuevaVenta: Venta = {
      id: Date.now(),
      numero_control: numeroControl,
      cliente_id: cliente.id,
      cliente_nombre: cliente.nombre_completo,
      usuario_nombre: usuarioActual.nombre_completo,
      modalidad: input.modalidad,
      estado:
        input.modalidad === 'CONTADO'
          ? 'COMPLETADA'
          : input.modalidad === 'APARTADO'
          ? 'PENDIENTE_PAGO'
          : 'ENTREGADA_CREDITO',
      tasa_bcv_snapshot: bcvSnap,
      tasa_usdt_snapshot: usdtSnap,
      subtotal_nominal_usd: subtotalNominalUsd,
      descuento_nominal_usd: input.descuentoNominalUsd,
      total_nominal_usd: totalNominalUsd,
      total_equivalente_ves: totalEquivalenteVes,
      monto_abonado_usd: montoAbonadoUsd,
      saldo_pendiente_usd: saldoPendienteUsd,
      fecha_vencimiento: input.fechaVencimiento,
      ingreso_real_usdt: ingresoRealUsdt,
      costo_productos_total_usdt: costoProductosTotalUsdt,
      costo_insumos_total_usdt: costoInsumosTotalUsdt,
      gastos_asociados_usdt: 0,
      perdida_diferencial_usdt: perdidaDiferencialUsdt,
      ganancia_neta_real_usdt: gananciaNetaRealUsdt,
      detalles,
      pagos: pagosProcesados,
      insumos_utilizados: insumosUtilizados,
      notas: input.notas,
      fecha_venta: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    // Actualizar stock de productos (Si es APARTADO pasa de stock_actual a stock_reservado)
    setProductos((prev) =>
      prev.map((prod) => ({
        ...prod,
        variantes: prod.variantes.map((varItem) => {
          const vendido = input.items.find((i) => i.varianteId === varItem.id);
          if (!vendido) return varItem;
          return {
            ...varItem,
            stock_actual: Math.max(0, varItem.stock_actual - vendido.cantidad),
            stock_reservado:
              input.modalidad === 'APARTADO'
                ? varItem.stock_reservado + vendido.cantidad
                : varItem.stock_reservado,
          };
        }),
      }))
    );

    // Descontar stock de insumos de empaque
    if (input.insumos.length > 0) {
      setInsumos((prev) =>
        prev.map((ins) => {
          const usado = input.insumos.find((u) => u.insumoId === ins.id);
          if (!usado) return ins;
          return {
            ...ins,
            stock_actual: Math.max(0, ins.stock_actual - usado.cantidad),
          };
        })
      );
    }

    // Actualizar saldo deudor del cliente si es APARTADO o CREDITO
    if (saldoPendienteUsd > 0) {
      setClientes((prev) =>
        prev.map((c) =>
          c.id === cliente.id
            ? { ...c, saldo_deudor_usd: redondear2(c.saldo_deudor_usd + saldoPendienteUsd) }
            : c
        )
      );
    }

    setVentas((prev) => [nuevaVenta, ...prev]);

    registrarAuditoria(
      `REGISTRO_VENTA_${input.modalidad}`,
      'ventas',
      numeroControl,
      undefined,
      {
        total_nominal_usd: totalNominalUsd,
        ingreso_real_usdt: ingresoRealUsdt,
        ganancia_neta_real_usdt: gananciaNetaRealUsdt,
        tasa_bcv_snapshot: bcvSnap,
        tasa_usdt_snapshot: usdtSnap,
      }
    );

    return nuevaVenta;
  };

  const registrarAbono = (
    ventaId: number,
    metodoPagoId: number,
    montoNominalUsd: number,
    referenciaBancaria?: string
  ) => {
    const metodo = metodosPago.find((m) => m.id === metodoPagoId)!;
    // Regla C: Los abonos posteriores se calculan a la tasa BCV y USDT del dia en que se realiza el abono
    const bcvHoy = tasaActiva.tasa_bcv_ves;
    const usdtHoy = tasaActiva.tasa_usdt_ves;
    const impacto = calcularImpactoPago(montoNominalUsd, metodo.moneda, bcvHoy, usdtHoy);

    const ventaObjetivo = ventas.find((v) => v.id === ventaId);
    if (!ventaObjetivo) return undefined;

    const saldoAnteriorUsd = ventaObjetivo.saldo_pendiente_usd;

    const nuevoPago: PagoVenta = {
      id: `ABONO-${Date.now()}`,
      metodo_pago_id: metodo.id,
      metodo_nombre: metodo.nombre,
      moneda: metodo.moneda,
      es_abono_posterior: true,
      tasa_bcv_snapshot: bcvHoy,
      tasa_usdt_snapshot: usdtHoy,
      monto_nominal_usd: impacto.montoNominalUsd,
      monto_recibido_ves: impacto.montoRecibidoVes,
      equivalente_real_usdt: impacto.equivalenteRealUsdt,
      perdida_diferencial_usdt: impacto.perdidaDiferencialUsdt,
      referencia_bancaria: referenciaBancaria,
      fecha_pago: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    const nuevoAbonado = redondear2(ventaObjetivo.monto_abonado_usd + impacto.montoNominalUsd);
    const nuevoSaldo = redondear2(Math.max(0, ventaObjetivo.saldo_pendiente_usd - impacto.montoNominalUsd));
    const nuevoIngresoReal = redondear2(ventaObjetivo.ingreso_real_usdt + impacto.equivalenteRealUsdt);
    const nuevaPerdida = redondear2(ventaObjetivo.perdida_diferencial_usdt + impacto.perdidaDiferencialUsdt);
    const nuevaGananciaNeta = redondear2(
      nuevoIngresoReal -
        ventaObjetivo.costo_productos_total_usdt -
        ventaObjetivo.costo_insumos_total_usdt -
        ventaObjetivo.gastos_asociados_usdt
    );

    const liquidada = nuevoSaldo <= 0.01;

    const ventaActualizada: Venta = {
      ...ventaObjetivo,
      estado: liquidada ? 'COMPLETADA' : ventaObjetivo.estado,
      monto_abonado_usd: nuevoAbonado,
      saldo_pendiente_usd: nuevoSaldo,
      ingreso_real_usdt: nuevoIngresoReal,
      perdida_diferencial_usdt: nuevaPerdida,
      ganancia_neta_real_usdt: nuevaGananciaNeta,
      pagos: [...ventaObjetivo.pagos, nuevoPago],
    };

    if (ventaObjetivo.modalidad === 'APARTADO' && liquidada && ventaObjetivo.estado !== 'COMPLETADA') {
      setProductos((prods) =>
        prods.map((p) => ({
          ...p,
          variantes: p.variantes.map((va) => {
            const det = ventaObjetivo.detalles.find((d) => d.variante_id === va.id);
            if (!det) return va;
            return {
              ...va,
              stock_reservado: Math.max(0, va.stock_reservado - det.cantidad),
            };
          }),
        }))
      );
    }

    setVentas((prev) => prev.map((v) => (v.id === ventaId ? ventaActualizada : v)));

    setClientes((prev) =>
      prev.map((c) =>
        c.id === ventaObjetivo.cliente_id
          ? { ...c, saldo_deudor_usd: redondear2(Math.max(0, c.saldo_deudor_usd - impacto.montoNominalUsd)) }
          : c
      )
    );

    registrarAuditoria(
      'ABONO_CUENTA_POR_COBRAR',
      'pagos_venta',
      ventaObjetivo.numero_control,
      { saldo_pendiente_usd: ventaObjetivo.saldo_pendiente_usd },
      {
        abono_nominal_usd: impacto.montoNominalUsd,
        equivalente_real_usdt: impacto.equivalenteRealUsdt,
        tasa_bcv_dia_abono: bcvHoy,
        tasa_usdt_dia_abono: usdtHoy,
      }
    );

    return {
      ventaActualizada,
      pagoRegistrado: nuevoPago,
      saldoAnteriorUsd,
    };
  };

  const anularVenta = (ventaId: number, motivo: string) => {
    const ventaObjetivo = ventas.find((v) => v.id === ventaId);
    if (!ventaObjetivo || ventaObjetivo.estado === 'ANULADA') return;

    const esPendienteCreditoApartado =
      (ventaObjetivo.modalidad === 'APARTADO' || ventaObjetivo.modalidad === 'CREDITO') &&
      (ventaObjetivo.estado === 'PENDIENTE_PAGO' ||
        ventaObjetivo.estado === 'ENTREGADA_CREDITO');
    const fechaMs = Date.parse(ventaObjetivo.fecha_venta.trim().replace(' ', 'T'));
    const supero24h =
      !Number.isNaN(fechaMs) && (Date.now() - fechaMs) / (1000 * 60 * 60) > 24;
    if (!esPendienteCreditoApartado && supero24h) return;

    // 1. Devolver unidades al stock_actual (y liberar stock_reservado si era un apartado pendiente)
    setProductos((prev) =>
      prev.map((prod) => ({
        ...prod,
        variantes: prod.variantes.map((va) => {
          const det = ventaObjetivo.detalles.find(
            (d) => d.variante_id === va.id || d.sku === va.sku
          );
          if (!det) return va;
          const esApartadoPendiente =
            ventaObjetivo.modalidad === 'APARTADO' && ventaObjetivo.estado === 'PENDIENTE_PAGO';
          return {
            ...va,
            stock_actual: va.stock_actual + det.cantidad,
            stock_reservado: esApartadoPendiente
              ? Math.max(0, va.stock_reservado - det.cantidad)
              : va.stock_reservado,
          };
        }),
      }))
    );

    // 2. Devolver insumos de empaque utilizados
    if (ventaObjetivo.insumos_utilizados.length > 0) {
      setInsumos((prev) =>
        prev.map((ins) => {
          const usado = ventaObjetivo.insumos_utilizados.find((u) => u.insumo_id === ins.id);
          if (!usado) return ins;
          return { ...ins, stock_actual: ins.stock_actual + usado.cantidad };
        })
      );
    }

    // 3. Revertir deuda pendiente del cliente si era a Crédito o Apartado
    if (ventaObjetivo.saldo_pendiente_usd > 0) {
      setClientes((prev) =>
        prev.map((c) =>
          c.id === ventaObjetivo.cliente_id
            ? {
                ...c,
                saldo_deudor_usd: redondear2(
                  Math.max(0, c.saldo_deudor_usd - ventaObjetivo.saldo_pendiente_usd)
                ),
              }
            : c
        )
      );
    }

    const fechaHoy = new Date().toISOString().slice(0, 16).replace('T', ' ');

    setVentas((prev) =>
      prev.map((v) =>
        v.id === ventaId
          ? {
              ...v,
              estado: 'ANULADA',
              saldo_pendiente_usd: 0,
              motivo_anulacion: motivo.trim(),
              fecha_anulacion: fechaHoy,
            }
          : v
      )
    );

    registrarAuditoria(
      'ANULACION_VENTA',
      'ventas',
      ventaObjetivo.numero_control,
      {
        estado: ventaObjetivo.estado,
        total_nominal_usd: ventaObjetivo.total_nominal_usd,
        saldo_pendiente_usd: ventaObjetivo.saldo_pendiente_usd,
      },
      {
        estado: 'ANULADA',
        motivo: motivo.trim(),
        stock_restaurado: true,
      }
    );
  };

  const procesarCambioDevolucionVenta = (params: {
    ventaId: number;
    varianteOriginalId: number;
    cantidadDevolver: number;
    esCambioPorOtro: boolean;
    varianteNuevaId?: number;
    metodoPagoDiferenciaId?: number;
    observacion?: string;
  }) => {
    const {
      ventaId,
      varianteOriginalId,
      cantidadDevolver,
      esCambioPorOtro,
      varianteNuevaId,
      metodoPagoDiferenciaId,
      observacion,
    } = params;

    const ventaObjetivo = ventas.find((v) => v.id === ventaId);
    if (!ventaObjetivo || ventaObjetivo.estado === 'ANULADA') return;

    const detalleOrig = ventaObjetivo.detalles.find(
      (d) => d.variante_id === varianteOriginalId
    );
    if (!detalleOrig || cantidadDevolver <= 0 || cantidadDevolver > detalleOrig.cantidad) return;

    // Si es una devolución sin cambio y devuelve el 100% de los artículos de la factura, anulamos la venta completa
    const totalUnidadesFactura = ventaObjetivo.detalles.reduce((acc, d) => acc + d.cantidad, 0);
    if (!esCambioPorOtro && cantidadDevolver >= totalUnidadesFactura) {
      anularVenta(ventaId, observacion?.trim() || 'Devolución total de productos');
      return;
    }

    // Buscar datos de la variante nueva si es un cambio
    let varianteNuevaObj: VarianteProducto | undefined;
    let prodNuevoNombre = '';
    if (esCambioPorOtro && varianteNuevaId) {
      productos.forEach((p) => {
        const v = p.variantes.find((va) => va.id === varianteNuevaId);
        if (v) {
          varianteNuevaObj = v;
          prodNuevoNombre = p.nombre;
        }
      });
      if (!varianteNuevaObj || varianteNuevaObj.stock_actual < cantidadDevolver) return;
    }

    const esApartadoPendiente =
      ventaObjetivo.modalidad === 'APARTADO' && ventaObjetivo.estado === 'PENDIENTE_PAGO';

    // 1. Actualizar stock en inventario (entra el devuelto, sale el nuevo si hubo cambio)
    setProductos((prev) =>
      prev.map((prod) => ({
        ...prod,
        variantes: prod.variantes.map((va) => {
          let nuevoStock = va.stock_actual;
          let nuevoReservado = va.stock_reservado;

          if (va.id === varianteOriginalId) {
            nuevoStock += cantidadDevolver;
            if (esApartadoPendiente) {
              nuevoReservado = Math.max(0, nuevoReservado - cantidadDevolver);
            }
          }
          if (esCambioPorOtro && varianteNuevaObj && va.id === varianteNuevaObj.id) {
            nuevoStock = Math.max(0, nuevoStock - cantidadDevolver);
            if (esApartadoPendiente) {
              nuevoReservado += cantidadDevolver;
            }
          }
          return {
            ...va,
            stock_actual: nuevoStock,
            stock_reservado: nuevoReservado,
          };
        }),
      }))
    );

    // 2. Reconstruir detalles de la venta
    const nuevosDetalles = ventaObjetivo.detalles
      .map((d) => {
        if (d.variante_id !== varianteOriginalId) return d;
        const cantRestante = d.cantidad - cantidadDevolver;
        if (cantRestante <= 0) return null;
        return {
          ...d,
          cantidad: cantRestante,
          subtotal_nominal_usd: redondear2(d.precio_nominal_usd * cantRestante),
          subtotal_costo_usdt: redondear2(d.costo_unitario_usdt * cantRestante),
        };
      })
      .filter((d): d is NonNullable<typeof d> => d !== null);

    if (esCambioPorOtro && varianteNuevaObj) {
      const idxExistente = nuevosDetalles.findIndex(
        (d) => d.variante_id === varianteNuevaObj!.id
      );
      if (idxExistente !== -1) {
        const ex = nuevosDetalles[idxExistente];
        const cantTotal = ex.cantidad + cantidadDevolver;
        nuevosDetalles[idxExistente] = {
          ...ex,
          cantidad: cantTotal,
          subtotal_nominal_usd: redondear2(ex.precio_nominal_usd * cantTotal),
          subtotal_costo_usdt: redondear2(ex.costo_unitario_usdt * cantTotal),
        };
      } else {
        nuevosDetalles.push({
          variante_id: varianteNuevaObj.id,
          sku: varianteNuevaObj.sku,
          producto_nombre: prodNuevoNombre,
          nombre_variante: varianteNuevaObj.nombre_variante,
          cantidad: cantidadDevolver,
          precio_nominal_usd: varianteNuevaObj.precio_nominal_usd,
          costo_unitario_usdt: varianteNuevaObj.costo_unitario_usdt,
          subtotal_nominal_usd: redondear2(
            varianteNuevaObj.precio_nominal_usd * cantidadDevolver
          ),
          subtotal_costo_usdt: redondear2(
            varianteNuevaObj.costo_unitario_usdt * cantidadDevolver
          ),
        });
      }
    }

    // 3. Recalcular totales financieros de la venta
    const nuevoSubtotalUsd = redondear2(
      nuevosDetalles.reduce((acc, d) => acc + d.subtotal_nominal_usd, 0)
    );
    const nuevoTotalUsd = redondear2(
      Math.max(0, nuevoSubtotalUsd - ventaObjetivo.descuento_nominal_usd)
    );
    const nuevoTotalVes = redondear2(nuevoTotalUsd * ventaObjetivo.tasa_bcv_snapshot);
    const nuevoCostoProductosUsdt = redondear2(
      nuevosDetalles.reduce((acc, d) => acc + d.subtotal_costo_usdt, 0)
    );

    const pagosActualizados = [...ventaObjetivo.pagos];
    let nuevoAbonadoUsd = ventaObjetivo.monto_abonado_usd;
    let nuevoIngresoRealUsdt = ventaObjetivo.ingreso_real_usdt;
    let nuevaPerdidaUsdt = ventaObjetivo.perdida_diferencial_usdt;

    // Si en una venta de CONTADO (o si se indicó método de pago para la diferencia) el nuevo total supera lo abonado
    const diferenciaPorCobrarUsd = redondear2(nuevoTotalUsd - ventaObjetivo.total_nominal_usd);
    if (
      diferenciaPorCobrarUsd > 0 &&
      (ventaObjetivo.modalidad === 'CONTADO' || metodoPagoDiferenciaId)
    ) {
      const metDif =
        metodosPago.find((m) => m.id === (metodoPagoDiferenciaId || 1)) || metodosPago[0];
      const impactoDif = calcularImpactoPago(
        diferenciaPorCobrarUsd,
        metDif.moneda,
        tasaActiva.tasa_bcv_ves,
        tasaActiva.tasa_usdt_ves
      );
      pagosActualizados.push({
        id: `DIF-${Date.now()}`,
        metodo_pago_id: metDif.id,
        metodo_nombre: metDif.nombre,
        moneda: metDif.moneda,
        es_abono_posterior: true,
        tasa_bcv_snapshot: tasaActiva.tasa_bcv_ves,
        tasa_usdt_snapshot: tasaActiva.tasa_usdt_ves,
        monto_nominal_usd: impactoDif.montoNominalUsd,
        monto_recibido_ves: impactoDif.montoRecibidoVes,
        equivalente_real_usdt: impactoDif.equivalenteRealUsdt,
        perdida_diferencial_usdt: impactoDif.perdidaDiferencialUsdt,
        fecha_pago: new Date().toISOString().slice(0, 16).replace('T', ' '),
      });
      nuevoAbonadoUsd = redondear2(nuevoAbonadoUsd + impactoDif.montoNominalUsd);
      nuevoIngresoRealUsdt = redondear2(nuevoIngresoRealUsdt + impactoDif.equivalenteRealUsdt);
      nuevaPerdidaUsdt = redondear2(nuevaPerdidaUsdt + impactoDif.perdidaDiferencialUsdt);
    } else if (nuevoAbonadoUsd > nuevoTotalUsd) {
      // Si el nuevo total es menor a lo que ya había pagado (ej. devolución parcial o cambio por uno de menor valor)
      const factor = ventaObjetivo.monto_abonado_usd > 0 ? nuevoTotalUsd / ventaObjetivo.monto_abonado_usd : 1;
      nuevoAbonadoUsd = nuevoTotalUsd;
      nuevoIngresoRealUsdt = redondear2(ventaObjetivo.ingreso_real_usdt * factor);
      nuevaPerdidaUsdt = redondear2(ventaObjetivo.perdida_diferencial_usdt * factor);
    }

    const nuevoSaldoPendienteUsd =
      ventaObjetivo.modalidad === 'CONTADO'
        ? 0
        : redondear2(Math.max(0, nuevoTotalUsd - nuevoAbonadoUsd));

    const nuevaGananciaNetaUsdt = redondear2(
      nuevoIngresoRealUsdt -
        nuevoCostoProductosUsdt -
        ventaObjetivo.costo_insumos_total_usdt -
        ventaObjetivo.gastos_asociados_usdt
    );

    // 4. Ajustar saldo deudor del cliente si cambió el saldo pendiente
    const diffDeuda = redondear2(nuevoSaldoPendienteUsd - ventaObjetivo.saldo_pendiente_usd);
    if (Math.abs(diffDeuda) > 0.005) {
      setClientes((prev) =>
        prev.map((c) =>
          c.id === ventaObjetivo.cliente_id
            ? {
                ...c,
                saldo_deudor_usd: redondear2(Math.max(0, c.saldo_deudor_usd + diffDeuda)),
              }
            : c
        )
      );
    }

    const fechaCorta = new Date().toISOString().slice(0, 10);
    const notaCambio = esCambioPorOtro && varianteNuevaObj
      ? `${fechaCorta}: Cambio ${cantidadDevolver}x ${detalleOrig.producto_nombre} por ${cantidadDevolver}x ${prodNuevoNombre}`
      : `${fechaCorta}: Devolución ${cantidadDevolver}x ${detalleOrig.producto_nombre}`;

    setVentas((prev) =>
      prev.map((v) =>
        v.id === ventaId
          ? {
              ...v,
              estado:
                nuevoSaldoPendienteUsd <= 0.01 && v.estado !== 'ANULADA'
                  ? 'COMPLETADA'
                  : v.estado,
              detalles: nuevosDetalles,
              pagos: pagosActualizados,
              subtotal_nominal_usd: nuevoSubtotalUsd,
              total_nominal_usd: nuevoTotalUsd,
              total_equivalente_ves: nuevoTotalVes,
              monto_abonado_usd: nuevoAbonadoUsd,
              saldo_pendiente_usd: nuevoSaldoPendienteUsd,
              costo_productos_total_usdt: nuevoCostoProductosUsdt,
              ingreso_real_usdt: nuevoIngresoRealUsdt,
              perdida_diferencial_usdt: nuevaPerdidaUsdt,
              ganancia_neta_real_usdt: nuevaGananciaNetaUsdt,
              historial_cambios: [...(v.historial_cambios || []), notaCambio],
            }
          : v
      )
    );

    registrarAuditoria(
      esCambioPorOtro ? 'CAMBIO_PRODUCTO_VENTA' : 'DEVOLUCION_PARCIAL_VENTA',
      'ventas',
      ventaObjetivo.numero_control,
      {
        total_anterior_usd: ventaObjetivo.total_nominal_usd,
        producto_devuelto: `${cantidadDevolver}x ${detalleOrig.producto_nombre}`,
      },
      {
        total_nuevo_usd: nuevoTotalUsd,
        detalle_operacion: notaCambio,
        observacion: observacion?.trim() || undefined,
      }
    );
  };

  const crearProductoConVariante = (input: NuevoProductoInput) => {
    const nuevoProdId = Date.now();
    const nuevaVariante: VarianteProducto = {
      id: nuevoProdId + 1,
      producto_id: nuevoProdId,
      sku: input.sku.toUpperCase(),
      nombre_variante: input.nombreVariante,
      imagen_url: input.imagenUrl,
      atributos: input.atributos,
      stock_actual: input.stockActual,
      stock_reservado: 0,
      stock_minimo: input.stockMinimo,
      costo_unitario_usdt: redondear2(input.costoUnitarioUsdt),
      precio_nominal_usd: redondear2(input.precioNominalUsd),
    };

    const nuevoProd: Producto = {
      id: nuevoProdId,
      categoria_id: input.categoriaId,
      nombre: input.nombre,
      marca: input.marca,
      proveedor_id: input.proveedorId,
      proveedor_nombre: input.proveedorNombre,
      descripcion: input.descripcion,
      imagen_url: input.imagenUrl,
      admite_apartado: input.admiteApartado,
      admite_credito: input.admiteCredito,
      variantes: [nuevaVariante],
    };

    setProductos((prev) => [nuevoProd, ...prev]);

    registrarAuditoria('CREACION_PRODUCTO_POLIMORFICO', 'productos', nuevaVariante.sku, undefined, {
      nombre: input.nombre,
      atributos: input.atributos,
      costo_unitario_usdt: input.costoUnitarioUsdt,
      precio_nominal_usd: input.precioNominalUsd,
    });
  };

  const agregarCategoria = (cat: Omit<Categoria, 'id'>) => {
    const nueva: Categoria = {
      ...cat,
      id: Date.now(),
      activo: cat.activo !== false,
    };
    setCategorias((prev) => [...prev, nueva]);
    registrarAuditoria('CREACION_RUBRO_CATEGORIA', 'categorias', nueva.nombre, undefined, {
      esquema_atributos: cat.esquema_atributos,
    });
  };

  const alternarEstadoCategoria = (id: number) => {
    setCategorias((prev) =>
      prev.map((c) => (c.id === id ? { ...c, activo: c.activo === false ? true : false } : c))
    );
  };

  const eliminarCategoria = (id: number) => {
    const tieneProductos = productos.some((p) => p.categoria_id === id);
    if (tieneProductos) return;
    setCategorias((prev) => prev.filter((c) => c.id !== id));
    registrarAuditoria('ELIMINACION_RUBRO_CATEGORIA', 'categorias', String(id));
  };

  const agregarMarca = (marcaInput: Omit<Marca, 'id'>): Marca => {
    const nueva: Marca = {
      ...marcaInput,
      id: Date.now(),
      activo: marcaInput.activo !== false,
    };
    setMarcas((prev) => [...prev, nueva]);
    registrarAuditoria('CREACION_MARCA', 'marcas', nueva.nombre, undefined, {
      categoria_id: nueva.categoria_id,
    });
    return nueva;
  };

  const alternarEstadoMarca = (id: number) => {
    setMarcas((prev) =>
      prev.map((m) => (m.id === id ? { ...m, activo: m.activo === false ? true : false } : m))
    );
  };

  const eliminarMarca = (id: number) => {
    const marcaRef = marcas.find((m) => m.id === id);
    const usadaEnProducto = marcaRef
      ? productos.some((p) => p.marca.toLowerCase() === marcaRef.nombre.toLowerCase())
      : false;
    if (usadaEnProducto) return;

    setMarcas((prev) => prev.filter((m) => m.id !== id));
    registrarAuditoria('ELIMINACION_MARCA', 'marcas', String(id));
  };

  const registrarEntradaCompra = (
    varianteId: number,
    cantidad: number,
    nuevoCostoUsdt: number,
    proveedorNombre: string,
    numeroFactura?: string
  ): CompraRegistrada => {
    let skuAudit = String(varianteId);
    let stockPrevio = 0;
    let prodNombre = '';
    let varNombre = '';

    productos.forEach((p) => {
      p.variantes.forEach((v) => {
        if (v.id === varianteId) {
          skuAudit = v.sku;
          stockPrevio = v.stock_actual;
          prodNombre = p.nombre;
          varNombre = v.nombre_variante;
        }
      });
    });

    setProductos((prev) =>
      prev.map((p) => ({
        ...p,
        variantes: p.variantes.map((v) => {
          if (v.id !== varianteId) return v;
          return {
            ...v,
            stock_actual: v.stock_actual + cantidad,
            costo_unitario_usdt: redondear2(nuevoCostoUsdt),
          };
        }),
      }))
    );

    const nuevaCompra: CompraRegistrada = {
      id: Date.now(),
      codigo_compra: `CMP-000${compras.length + 43}`,
      proveedor_nombre: proveedorNombre,
      numero_factura: numeroFactura || 'S/N',
      sku: skuAudit,
      producto_nombre: prodNombre,
      nombre_variante: varNombre,
      cantidad,
      costo_unitario_usdt: redondear2(nuevoCostoUsdt),
      total_compra_usdt: redondear2(nuevoCostoUsdt * cantidad),
      tasa_bcv_snapshot: tasaActiva.tasa_bcv_ves,
      tasa_usdt_snapshot: tasaActiva.tasa_usdt_ves,
      usuario_nombre: usuarioActual.nombre_completo,
      fecha_compra: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    setCompras((prev) => [nuevaCompra, ...prev]);

    registrarAuditoria(
      'ENTRADA_COMPRA_MERCANCIA',
      'compras',
      nuevaCompra.codigo_compra,
      { stock_actual: stockPrevio },
      {
        proveedor: proveedorNombre,
        sku: skuAudit,
        cantidad_ingresada: cantidad,
        stock_nuevo: stockPrevio + cantidad,
        costo_unitario_usdt: nuevoCostoUsdt,
      }
    );

    return nuevaCompra;
  };

  const registrarEntradaInsumo = (
    insumoId: number,
    cantidad: number,
    nuevoCostoUnitarioUsdt: number,
    proveedorNombre: string,
    numeroFactura?: string
  ): CompraRegistrada => {
    const insumoRef = insumos.find((i) => i.id === insumoId);
    const codigoAudit = insumoRef?.codigo || String(insumoId);
    const stockPrevio = insumoRef?.stock_actual || 0;
    const insumoNombre = insumoRef?.nombre || 'Insumo de Empaque';

    setInsumos((prev) =>
      prev.map((ins) => {
        if (ins.id !== insumoId) return ins;
        return {
          ...ins,
          stock_actual: ins.stock_actual + cantidad,
          costo_unitario_usdt: redondear2(nuevoCostoUnitarioUsdt),
        };
      })
    );

    const nuevaCompra: CompraRegistrada = {
      id: Date.now(),
      codigo_compra: `CMP-000${compras.length + 43}`,
      proveedor_nombre: proveedorNombre,
      numero_factura: numeroFactura || 'S/N',
      sku: codigoAudit,
      producto_nombre: insumoNombre,
      nombre_variante: 'Insumo / Packaging',
      cantidad,
      costo_unitario_usdt: redondear2(nuevoCostoUnitarioUsdt),
      total_compra_usdt: redondear2(nuevoCostoUnitarioUsdt * cantidad),
      tasa_bcv_snapshot: tasaActiva.tasa_bcv_ves,
      tasa_usdt_snapshot: tasaActiva.tasa_usdt_ves,
      usuario_nombre: usuarioActual.nombre_completo,
      fecha_compra: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    setCompras((prev) => [nuevaCompra, ...prev]);

    registrarAuditoria(
      'ENTRADA_COMPRA_INSUMO',
      'insumos',
      codigoAudit,
      { stock_actual: stockPrevio },
      {
        proveedor: proveedorNombre,
        insumo: insumoNombre,
        cantidad_ingresada: cantidad,
        stock_nuevo: stockPrevio + cantidad,
        costo_unitario_usdt: redondear2(nuevoCostoUnitarioUsdt),
        total_compra_usdt: nuevaCompra.total_compra_usdt,
      }
    );

    return nuevaCompra;
  };

  const crearInsumo = (
    nombre: string,
    codigo: string,
    cantidadInicial: number,
    costoUnitarioUsdt: number,
    unidadMedida: string = 'UNIDAD'
  ): Insumo => {
    const nuevo: Insumo = {
      id: Date.now(),
      codigo: codigo.toUpperCase(),
      nombre,
      unidad_medida: unidadMedida,
      stock_actual: cantidadInicial,
      stock_minimo: 10,
      costo_unitario_usdt: redondear2(costoUnitarioUsdt),
      activo: true,
    };
    setInsumos((prev) => [...prev, nuevo]);
    registrarAuditoria('CREACION_INSUMO', 'insumos', nuevo.codigo, undefined, {
      nombre: nuevo.nombre,
      unidad_medida: nuevo.unidad_medida,
      stock_actual: nuevo.stock_actual,
      costo_unitario_usdt: nuevo.costo_unitario_usdt,
    });
    return nuevo;
  };

  const alternarEstadoInsumo = (id: number) => {
    setInsumos((prev) =>
      prev.map((i) => (i.id === id ? { ...i, activo: i.activo === false ? true : false } : i))
    );
  };

  const eliminarInsumo = (id: number) => {
    const insumoRef = insumos.find((i) => i.id === id);
    const usadoEnVenta = ventas.some((v) =>
      v.insumos_utilizados.some((iu) => iu.insumo_id === id)
    );
    const usadoEnCompra = insumoRef
      ? compras.some((c) => c.sku === insumoRef.codigo)
      : false;
    if (usadoEnVenta || usadoEnCompra) return;

    setInsumos((prev) => prev.filter((i) => i.id !== id));
    registrarAuditoria('ELIMINACION_INSUMO', 'insumos', String(id));
  };

  const agregarMetodoPago = (metodo: Omit<MetodoPago, 'id'>): MetodoPago => {
    const nuevo: MetodoPago = {
      ...metodo,
      id: Date.now(),
    };
    setMetodosPago((prev) => [...prev, nuevo]);
    registrarAuditoria('CREACION_METODO_PAGO', 'metodos_pago', nuevo.nombre, undefined, {
      moneda: nuevo.moneda,
      codigo_moneda_personalizada: nuevo.codigo_moneda_personalizada,
      tasa_respecto_usd: nuevo.tasa_respecto_usd,
      requiere_referencia: nuevo.requiere_referencia,
    });
    return nuevo;
  };

  const alternarEstadoMetodoPago = (id: number) => {
    setMetodosPago((prev) =>
      prev.map((m) => (m.id === id ? { ...m, activo: !m.activo } : m))
    );
  };

  const eliminarMetodoPago = (id: number) => {
    const metodoRef = metodosPago.find((m) => m.id === id);
    const usadoEnVenta = ventas.some((v) =>
      v.pagos.some(
        (p) => p.metodo_pago_id === id || (metodoRef && p.metodo_nombre === metodoRef.nombre)
      )
    );
    const usadoEnGasto = metodoRef
      ? gastos.some((g) => g.metodo_pago_nombre === metodoRef.nombre)
      : false;
    if (usadoEnVenta || usadoEnGasto) return;

    setMetodosPago((prev) => prev.filter((m) => m.id !== id));
    registrarAuditoria('ELIMINACION_METODO_PAGO', 'metodos_pago', String(id));
  };

  const agregarProveedor = (prov: Omit<Proveedor, 'id'>): Proveedor => {
    const nuevo: Proveedor = {
      ...prov,
      id: Date.now(),
      activo: prov.activo !== false,
    };
    setProveedores((prev) => [...prev, nuevo]);
    registrarAuditoria('CREACION_PROVEEDOR', 'proveedores', nuevo.nombre_empresa, undefined, {
      rif_cedula: nuevo.rif_cedula,
      telefono: nuevo.telefono,
    });
    return nuevo;
  };

  const alternarEstadoProveedor = (id: number) => {
    setProveedores((prev) =>
      prev.map((p) => (p.id === id ? { ...p, activo: p.activo === false ? true : false } : p))
    );
  };

  const eliminarProveedor = (id: number) => {
    const provRef = proveedores.find((p) => p.id === id);
    const usadoEnCompra = provRef
      ? compras.some((c) => c.proveedor_nombre === provRef.nombre_empresa)
      : false;
    if (usadoEnCompra) return;

    setProveedores((prev) => prev.filter((p) => p.id !== id));
    registrarAuditoria('ELIMINACION_PROVEEDOR', 'proveedores', String(id));
  };

  const registrarBajaInventario = (
    varianteId: number,
    cantidad: number,
    motivo: MotivoBajaInventario,
    observacion: string
  ) => {
    let varianteRef: VarianteProducto | undefined;
    let prodNombre = '';
    let stockPrevio = 0;

    setProductos((prev) =>
      prev.map((p) => ({
        ...p,
        variantes: p.variantes.map((v) => {
          if (v.id !== varianteId) return v;
          varianteRef = v;
          prodNombre = p.nombre;
          stockPrevio = v.stock_actual;
          return {
            ...v,
            stock_actual: Math.max(0, v.stock_actual - cantidad),
          };
        }),
      }))
    );

    if (!varianteRef) return;

    const perdidaUsdt = redondear2(varianteRef.costo_unitario_usdt * cantidad);
    const nuevaBaja: BajaInventario = {
      id: Date.now(),
      variante_id: varianteRef.id,
      sku: varianteRef.sku,
      producto_nombre: prodNombre,
      nombre_variante: varianteRef.nombre_variante,
      motivo,
      cantidad,
      costo_unitario_usdt: varianteRef.costo_unitario_usdt,
      perdida_total_usdt: perdidaUsdt,
      observacion,
      usuario_nombre: usuarioActual.nombre_completo,
      fecha_baja: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    setBajasInventario((prev) => [nuevaBaja, ...prev]);

    registrarAuditoria(
      `BAJA_INVENTARIO_${motivo}`,
      'bajas_inventario',
      varianteRef.sku,
      { stock_actual: stockPrevio },
      {
        stock_nuevo: Math.max(0, stockPrevio - cantidad),
        cantidad_dada_de_baja: cantidad,
        motivo,
        perdida_total_usdt: perdidaUsdt,
        observacion,
      }
    );
  };

  const registrarGastoOperativo = (
    gasto: Omit<GastoOperativo, 'id' | 'tasa_bcv_snapshot' | 'tasa_usdt_snapshot' | 'fecha_gasto'>
  ) => {
    const nuevoGasto: GastoOperativo = {
      ...gasto,
      id: Date.now(),
      tasa_bcv_snapshot: tasaActiva.tasa_bcv_ves,
      tasa_usdt_snapshot: tasaActiva.tasa_usdt_ves,
      fecha_gasto: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    setGastos((prev) => [nuevoGasto, ...prev]);

    registrarAuditoria('REGISTRO_GASTO_OPERATIVO', 'gastos_operativos', String(nuevoGasto.id), undefined, {
      categoria: gasto.categoria,
      descripcion: gasto.descripcion,
      equivalente_real_usdt: gasto.equivalente_real_usdt,
    });
  };

  const editarProductoConVariante = (
    productoId: number,
    varianteId: number,
    input: NuevoProductoInput
  ) => {
    setProductos((prev) =>
      prev.map((prod) => {
        if (prod.id !== productoId) return prod;
        return {
          ...prod,
          categoria_id: input.categoriaId,
          nombre: input.nombre,
          marca: input.marca,
          proveedor_id: input.proveedorId,
          proveedor_nombre: input.proveedorNombre,
          descripcion: input.descripcion,
          imagen_url: input.imagenUrl,
          admite_apartado: input.admiteApartado,
          admite_credito: input.admiteCredito,
          variantes: prod.variantes.map((v) => {
            if (v.id !== varianteId) return v;
            const nuevoPrecioBase = redondear2(input.precioNominalUsd);
            let precioFinal = nuevoPrecioBase;
            let pctDesc = v.descuento_porcentaje;

            if (v.descuento_tipo === 'PORCENTAJE' && v.descuento_valor && v.descuento_valor > 0) {
              precioFinal = redondear2(nuevoPrecioBase * (1 - v.descuento_valor / 100));
            } else if (
              v.descuento_tipo === 'MONTO_USD' &&
              v.descuento_valor &&
              v.descuento_valor > 0 &&
              v.descuento_valor < nuevoPrecioBase
            ) {
              precioFinal = redondear2(nuevoPrecioBase - v.descuento_valor);
              pctDesc = redondear2((v.descuento_valor / nuevoPrecioBase) * 100);
            }

            return {
              ...v,
              sku: input.sku.toUpperCase(),
              nombre_variante: input.nombreVariante,
              imagen_url: input.imagenUrl || v.imagen_url,
              atributos: input.atributos,
              stock_actual: input.stockActual,
              stock_minimo: input.stockMinimo,
              costo_unitario_usdt: redondear2(input.costoUnitarioUsdt),
              precio_nominal_usd: precioFinal,
              precio_base_original_usd: v.descuento_tipo ? nuevoPrecioBase : undefined,
              descuento_porcentaje: pctDesc,
            };
          }),
        };
      })
    );

    registrarAuditoria('EDICION_PRODUCTO', 'productos', input.sku.toUpperCase(), undefined, {
      nombre: input.nombre,
      marca: input.marca,
      costo_unitario_usdt: input.costoUnitarioUsdt,
      precio_nominal_usd: input.precioNominalUsd,
      stock_actual: input.stockActual,
    });
  };

  const alternarEstadoVarianteProducto = (varianteId: number) => {
    let skuRef = String(varianteId);
    let nuevoEstado = false;

    setProductos((prev) =>
      prev.map((prod) => ({
        ...prod,
        variantes: prod.variantes.map((v) => {
          if (v.id !== varianteId) return v;
          skuRef = v.sku;
          nuevoEstado = v.activo === false ? true : false;
          return { ...v, activo: nuevoEstado };
        }),
      }))
    );

    registrarAuditoria(
      nuevoEstado ? 'HABILITACION_PRODUCTO' : 'INHABILITACION_PRODUCTO',
      'productos',
      skuRef,
      undefined,
      { activo: nuevoEstado }
    );
  };

  const eliminarVarianteProducto = (varianteId: number) => {
    let skuRef = '';
    productos.forEach((p) => {
      const v = p.variantes.find((va) => va.id === varianteId);
      if (v) skuRef = v.sku;
    });

    const tieneVentas = ventas.some((v) =>
      v.detalles.some((d) => d.variante_id === varianteId || (skuRef && d.sku === skuRef))
    );
    const tieneCompras = skuRef ? compras.some((c) => c.sku === skuRef) : false;
    const tieneBajas = bajasInventario.some(
      (b) => b.variante_id === varianteId || (skuRef && b.sku === skuRef)
    );

    // Integridad referencial: si tiene cualquier transacción asociada, no se elimina
    if (tieneVentas || tieneCompras || tieneBajas) return;

    setProductos((prev) =>
      prev
        .map((prod) => ({
          ...prod,
          variantes: prod.variantes.filter((v) => v.id !== varianteId),
        }))
        .filter((prod) => prod.variantes.length > 0)
    );

    registrarAuditoria('ELIMINACION_PRODUCTO', 'productos', skuRef || String(varianteId));
  };

  const aplicarDescuentoVariante = (
    varianteId: number,
    tipo: 'PORCENTAJE' | 'MONTO_USD',
    valor: number
  ) => {
    let skuRef = String(varianteId);
    let precioOriginalAudit = 0;
    let precioOfertaAudit = 0;

    setProductos((prev) =>
      prev.map((prod) => ({
        ...prod,
        variantes: prod.variantes.map((v) => {
          if (v.id !== varianteId) return v;
          skuRef = v.sku;
          const precioBase = v.precio_base_original_usd || v.precio_nominal_usd;
          precioOriginalAudit = precioBase;

          let nuevoPrecio = precioBase;
          let porcentajeCalculado = 0;

          if (tipo === 'PORCENTAJE') {
            porcentajeCalculado = redondear2(Math.min(95, Math.max(0.01, valor)));
            nuevoPrecio = redondear2(precioBase * (1 - porcentajeCalculado / 100));
          } else {
            const descuentoUsd = redondear2(Math.min(precioBase - 0.01, Math.max(0.01, valor)));
            nuevoPrecio = redondear2(precioBase - descuentoUsd);
            porcentajeCalculado = redondear2((descuentoUsd / precioBase) * 100);
          }

          precioOfertaAudit = nuevoPrecio;

          return {
            ...v,
            precio_base_original_usd: precioBase,
            precio_nominal_usd: nuevoPrecio,
            descuento_tipo: tipo,
            descuento_valor: redondear2(valor),
            descuento_porcentaje: porcentajeCalculado,
          };
        }),
      }))
    );

    registrarAuditoria('APLICACION_DESCUENTO_PRODUCTO', 'productos', skuRef, {
      precio_original_usd: precioOriginalAudit,
    }, {
      tipo_descuento: tipo,
      valor_descuento: valor,
      precio_oferta_usd: precioOfertaAudit,
    });
  };

  const quitarDescuentoVariante = (varianteId: number) => {
    let skuRef = String(varianteId);
    let precioRestaurado = 0;

    setProductos((prev) =>
      prev.map((prod) => ({
        ...prod,
        variantes: prod.variantes.map((v) => {
          if (v.id !== varianteId) return v;
          skuRef = v.sku;
          const precioBase = v.precio_base_original_usd || v.precio_nominal_usd;
          precioRestaurado = precioBase;
          return {
            ...v,
            precio_nominal_usd: precioBase,
            precio_base_original_usd: undefined,
            descuento_tipo: undefined,
            descuento_valor: undefined,
            descuento_porcentaje: undefined,
          };
        }),
      }))
    );

    registrarAuditoria('REMOCION_DESCUENTO_PRODUCTO', 'productos', skuRef, undefined, {
      precio_restaurado_usd: precioRestaurado,
    });
  };

  const agregarCliente = (
    clienteInput: Omit<Cliente, 'id' | 'saldo_deudor_usd' | 'es_cliente_general'>
  ): Cliente => {
    const nuevo: Cliente = {
      ...clienteInput,
      id: Date.now(),
      saldo_deudor_usd: 0,
      es_cliente_general: false,
      activo: true,
    };
    setClientes((prev) => [...prev, nuevo]);
    registrarAuditoria('CREACION_CLIENTE', 'clientes', nuevo.cedula_rif, undefined, {
      nombre_completo: nuevo.nombre_completo,
      limite_credito_usd: nuevo.limite_credito_usd,
    });
    return nuevo;
  };

  const editarCliente = (
    id: number,
    clienteInput: Omit<Cliente, 'id' | 'saldo_deudor_usd' | 'es_cliente_general'>
  ) => {
    const anterior = clientes.find((c) => c.id === id);
    setClientes((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        return {
          ...c,
          cedula_rif: clienteInput.cedula_rif,
          nombre_completo: clienteInput.nombre_completo,
          telefono_whatsapp: clienteInput.telefono_whatsapp,
          direccion: clienteInput.direccion,
          limite_credito_usd: clienteInput.limite_credito_usd,
        };
      })
    );

    // Sincronizar el nombre del cliente en las ventas asociadas para consistencia visual
    setVentas((prev) =>
      prev.map((v) =>
        v.cliente_id === id ? { ...v, cliente_nombre: clienteInput.nombre_completo } : v
      )
    );

    registrarAuditoria(
      'EDICION_CLIENTE',
      'clientes',
      clienteInput.cedula_rif,
      anterior
        ? { nombre: anterior.nombre_completo, cedula_rif: anterior.cedula_rif }
        : undefined,
      {
        nombre: clienteInput.nombre_completo,
        cedula_rif: clienteInput.cedula_rif,
        limite_credito_usd: clienteInput.limite_credito_usd,
      }
    );
  };

  const alternarEstadoCliente = (id: number) => {
    const cli = clientes.find((c) => c.id === id);
    if (!cli || cli.es_cliente_general) return;
    const nuevoEstado = cli.activo === false ? true : false;

    setClientes((prev) =>
      prev.map((c) => (c.id === id ? { ...c, activo: nuevoEstado } : c))
    );

    registrarAuditoria(
      nuevoEstado ? 'HABILITACION_CLIENTE' : 'INHABILITACION_CLIENTE',
      'clientes',
      cli.cedula_rif,
      undefined,
      { activo: nuevoEstado }
    );
  };

  const eliminarCliente = (id: number) => {
    const cli = clientes.find((c) => c.id === id);
    if (!cli || cli.es_cliente_general) return;

    const tieneVentas = ventas.some((v) => v.cliente_id === id);
    if (tieneVentas) return;

    setClientes((prev) => prev.filter((c) => c.id !== id));
    registrarAuditoria('ELIMINACION_CLIENTE', 'clientes', cli.cedula_rif);
  };

  const actualizarFotoVariante = (varianteId: number, nuevaImagenUrl: string) => {
    setProductos((prev) =>
      prev.map((prod) => ({
        ...prod,
        variantes: prod.variantes.map((v) =>
          v.id === varianteId ? { ...v, imagen_url: nuevaImagenUrl } : v
        ),
      }))
    );
  };

  const cambiarMonedaBasePrecios = (nuevaMoneda: MonedaBasePrecios) => {
    const anterior = datosEmpresa.moneda_base_precios || 'USD_BCV';
    if (anterior === nuevaMoneda) return;
    setDatosEmpresa((prev) => ({
      ...prev,
      moneda_base_precios: nuevaMoneda,
    }));
    registrarAuditoria(
      'CAMBIO_MONEDA_BASE_VENTA',
      'empresa',
      datosEmpresa.rif,
      { moneda_base_precios: anterior },
      { moneda_base_precios: nuevaMoneda }
    );
  };

  const actualizarDatosEmpresa = (nuevosDatos: DatosEmpresa) => {
    setDatosEmpresa(nuevosDatos);
    registrarAuditoria(
      'ACTUALIZACION_DATOS_EMPRESA',
      'empresa',
      nuevosDatos.rif,
      {
        nombre_comercial: datosEmpresa.nombre_comercial,
        rif: datosEmpresa.rif,
        moneda_base_precios: datosEmpresa.moneda_base_precios || 'USD_BCV',
      },
      {
        nombre_comercial: nuevosDatos.nombre_comercial,
        rif: nuevosDatos.rif,
        moneda_base_precios: nuevosDatos.moneda_base_precios || 'USD_BCV',
      }
    );
  };

  const exportarRespaldoJson = () => {
    const ahora = new Date();
    const fechaArchivo = `${ahora.toISOString().slice(0, 10)}_${ahora
      .toTimeString()
      .slice(0, 5)
      .replace(':', '')}`;
    const respaldo = {
      sistema: 'PANAL_ERP',
      version: '1.0',
      fecha_respaldo: ahora.toISOString(),
      datos: {
        historialTasas,
        metodosPago,
        categorias,
        marcas,
        productos,
        insumos,
        clientes,
        proveedores,
        compras,
        ventas,
        gastos,
        bajasInventario,
        bitacora,
        datosEmpresa,
      },
    };
    const blob = new Blob([JSON.stringify(respaldo, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `panal_respaldo_${fechaArchivo}.json`;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);

    registrarAuditoria('RESPALDO_EXPORTADO', 'sistema', enlace.download, undefined, {
      productos: productos.length,
      ventas: ventas.length,
      clientes: clientes.length,
      proveedores: proveedores.length,
    });
  };

  const restaurarRespaldoJson = (contenidoJson: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(contenidoJson);
      const d = parsed?.datos ?? parsed;
      if (
        !d ||
        !Array.isArray(d.productos) ||
        !Array.isArray(d.ventas) ||
        !Array.isArray(d.clientes) ||
        !Array.isArray(d.categorias) ||
        !d.datosEmpresa
      ) {
        return {
          ok: false,
          error: 'El archivo no corresponde a un respaldo válido de PANAL.',
        };
      }

      if (Array.isArray(d.historialTasas) && d.historialTasas.length > 0) {
        setHistorialTasas(d.historialTasas);
      }
      if (Array.isArray(d.metodosPago)) setMetodosPago(d.metodosPago);
      setCategorias(d.categorias);
      if (Array.isArray(d.marcas)) setMarcas(d.marcas);
      setProductos(d.productos);
      if (Array.isArray(d.insumos)) setInsumos(d.insumos);
      setClientes(d.clientes);
      if (Array.isArray(d.proveedores)) setProveedores(d.proveedores);
      if (Array.isArray(d.compras)) setCompras(d.compras);
      setVentas(d.ventas);
      if (Array.isArray(d.gastos)) setGastos(d.gastos);
      if (Array.isArray(d.bajasInventario)) setBajasInventario(d.bajasInventario);
      if (Array.isArray(d.bitacora)) setBitacora(d.bitacora);
      setDatosEmpresa(d.datosEmpresa);

      registrarAuditoria('RESPALDO_RESTAURADO', 'sistema', 'importacion_json', undefined, {
        productos: d.productos.length,
        ventas: d.ventas.length,
        clientes: d.clientes.length,
      });

      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'No se pudo leer el archivo JSON. Verifica que no esté corrupto.',
      };
    }
  };

  const restablecerDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    window.location.reload();
  };

  return (
    <PanalContext.Provider
      value={{
        usuarioActual,
        puedeVerCostosReales,
        tasaActiva,
        historialTasas,
        actualizarTasas,
        sincronizarTasasConApiReal,
        metodosPago,
        categorias,
        marcas,
        productos,
        insumos,
        clientes,
        proveedores,
        compras,
        ventas,
        gastos,
        bajasInventario,
        bitacora,
        datosEmpresa,
        monedaBasePrecios,
        cambiarMonedaBasePrecios,
        actualizarDatosEmpresa,
        registrarVenta,
        registrarAbono,
        anularVenta,
        procesarCambioDevolucionVenta,
        crearProductoConVariante,
        editarProductoConVariante,
        alternarEstadoVarianteProducto,
        eliminarVarianteProducto,
        aplicarDescuentoVariante,
        quitarDescuentoVariante,
        agregarCategoria,
        alternarEstadoCategoria,
        eliminarCategoria,
        agregarMarca,
        alternarEstadoMarca,
        eliminarMarca,
        registrarEntradaCompra,
        registrarEntradaInsumo,
        crearInsumo,
        alternarEstadoInsumo,
        eliminarInsumo,
        agregarMetodoPago,
        alternarEstadoMetodoPago,
        eliminarMetodoPago,
        agregarProveedor,
        alternarEstadoProveedor,
        eliminarProveedor,
        registrarBajaInventario,
        registrarGastoOperativo,
        agregarCliente,
        editarCliente,
        alternarEstadoCliente,
        eliminarCliente,
        actualizarFotoVariante,
        exportarRespaldoJson,
        restaurarRespaldoJson,
        restablecerDemo,
      }}
    >
      {children}
    </PanalContext.Provider>
  );
};

export const usePanal = () => {
  const ctx = useContext(PanalContext);
  if (!ctx) throw new Error('usePanal debe usarse dentro de PanalProvider');
  return ctx;
};
