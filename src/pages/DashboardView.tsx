import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  DollarSign,
  Wallet,
  ShoppingBag,
  Lock,
  Printer,
  ArrowLeftRight,
  Ban,
  Users,
  PackageCheck,
  X,
  Check,
} from 'lucide-react';
import { usePanal } from '../context/PanalContext';
import { Venta } from '../types/panal';
import { formatearUsd, formatearVes, redondear2 } from '../utils/finanzas';
import { VistaActiva } from '../components/layout/AppShell';
import { FacturaPdfModal } from '../components/factura/FacturaPdfModal';
import {
  bloquearSignoNegativo,
  superoLimite24HorasVenta,
  validarAnulacionVenta,
  validarCambioProductoVenta,
} from '../validations';

export const DashboardView: React.FC<{ irAVista: (v: VistaActiva) => void }> = ({ irAVista }) => {
  const {
    ventas,
    gastos,
    bajasInventario,
    productos,
    metodosPago,
    tasaActiva,
    puedeVerCostosReales,
    anularVenta,
    procesarCambioDevolucionVenta,
  } = usePanal();

  const [periodo, setPeriodo] = useState<'TODO' | 'HOY' | '7D' | 'MES'>('TODO');
  const [filtroEstadoVentas, setFiltroEstadoVentas] = useState<'TODAS' | 'ACTIVAS' | 'ANULADAS'>(
    'TODAS'
  );
  const [numeroSocios, setNumeroSocios] = useState<1 | 2 | 3>(2);
  const [ventaFacturaActiva, setVentaFacturaActiva] = useState<Venta | null>(null);

  // Modal Anular Venta
  const [ventaAAnular, setVentaAAnular] = useState<Venta | null>(null);
  const [motivoAnulacion, setMotivoAnulacion] = useState<string>('');
  const [errorAnulacion, setErrorAnulacion] = useState<string | null>(null);

  // Modal Cambio o Devolución de Producto
  const [ventaEnCambio, setVentaEnCambio] = useState<Venta | null>(null);
  const [varianteOrigCambioId, setVarianteOrigCambioId] = useState<number>(0);
  const [cantidadCambio, setCantidadCambio] = useState<string>('1');
  const [esCambioPorOtro, setEsCambioPorOtro] = useState<boolean>(true);
  const [varianteNuevaCambioId, setVarianteNuevaCambioId] = useState<number>(0);
  const [metodoDiferenciaId, setMetodoDiferenciaId] = useState<number>(1);
  const [notaCambioInput, setNotaCambioInput] = useState<string>('');
  const [errorCambio, setErrorCambio] = useState<string | null>(null);

  // Fecha de referencia (la fecha más reciente de las ventas o la fecha actual)
  const fechaRefIso = useMemo(() => {
    if (ventas.length > 0) {
      const ordenadas = [...ventas].map((v) => v.fecha_venta.slice(0, 10)).sort();
      return ordenadas[ordenadas.length - 1];
    }
    return new Date().toISOString().slice(0, 10);
  }, [ventas]);

  const cumplePeriodo = (fechaStr: string) => {
    if (periodo === 'TODO') return true;
    const f = fechaStr.slice(0, 10);
    if (periodo === 'HOY') return f === fechaRefIso;
    if (periodo === 'MES') return f.slice(0, 7) === fechaRefIso.slice(0, 7);
    if (periodo === '7D') {
      const dRef = new Date(fechaRefIso);
      const dItem = new Date(f);
      const diffDias = (dRef.getTime() - dItem.getTime()) / (1000 * 60 * 60 * 24);
      return diffDias >= -1 && diffDias <= 7;
    }
    return true;
  };

  const ventasPeriodo = useMemo(
    () => ventas.filter((v) => cumplePeriodo(v.fecha_venta)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ventas, periodo, fechaRefIso]
  );

  // Solo las ventas activas (no anuladas) suman en la contabilidad
  const ventasActivasPeriodo = useMemo(
    () => ventasPeriodo.filter((v) => v.estado !== 'ANULADA'),
    [ventasPeriodo]
  );

  const anuladasPeriodoCount = useMemo(
    () => ventasPeriodo.filter((v) => v.estado === 'ANULADA').length,
    [ventasPeriodo]
  );

  const ventasTabla = useMemo(() => {
    if (filtroEstadoVentas === 'ACTIVAS') {
      return ventasPeriodo.filter((v) => v.estado !== 'ANULADA');
    }
    if (filtroEstadoVentas === 'ANULADAS') {
      return ventasPeriodo.filter((v) => v.estado === 'ANULADA');
    }
    return ventasPeriodo;
  }, [ventasPeriodo, filtroEstadoVentas]);

  const esAnulableEnPlazo = (v: Venta) => {
    if (v.estado === 'ANULADA') return false;
    const esPendienteCreditoApartado =
      (v.modalidad === 'APARTADO' || v.modalidad === 'CREDITO') &&
      (v.estado === 'PENDIENTE_PAGO' || v.estado === 'ENTREGADA_CREDITO');
    if (esPendienteCreditoApartado) return true;
    return !superoLimite24HorasVenta(v.fecha_venta);
  };

  const gastosPeriodo = useMemo(
    () => gastos.filter((g) => cumplePeriodo(g.fecha_gasto)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [gastos, periodo, fechaRefIso]
  );

  const bajasPeriodo = useMemo(
    () => bajasInventario.filter((b) => cumplePeriodo(b.fecha_baja)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bajasInventario, periodo, fechaRefIso]
  );

  const facturacionNominalUsd = redondear2(
    ventasActivasPeriodo.reduce((acc, v) => acc + v.total_nominal_usd, 0)
  );
  const cuentasPorCobrarUsd = redondear2(
    ventas.filter((v) => v.estado !== 'ANULADA').reduce((acc, v) => acc + v.saldo_pendiente_usd, 0)
  );

  const ingresoRealUsdtTotal = redondear2(
    ventasActivasPeriodo.reduce((acc, v) => acc + v.ingreso_real_usdt, 0)
  );
  const perdidaBrechaUsdtTotal = redondear2(
    ventasActivasPeriodo.reduce((acc, v) => acc + v.perdida_diferencial_usdt, 0)
  );
  const gastosOperativosUsdtTotal = redondear2(
    gastosPeriodo.reduce((acc, g) => acc + g.equivalente_real_usdt, 0)
  );
  const mermasBajasUsdtTotal = redondear2(
    bajasPeriodo.reduce((acc, b) => acc + b.perdida_total_usdt, 0)
  );

  // Fondo intocable de reposición (lo que costaron los productos e insumos entregados en las ventas)
  const fondoReposicionUsdt = redondear2(
    ventasActivasPeriodo.reduce(
      (acc, v) => acc + v.costo_productos_total_usdt + v.costo_insumos_total_usdt,
      0
    )
  );

  // Ganancia libre neta (después de reponer mercancía, empaques, gastos operativos y bajas)
  const gananciaNetaConsolidadaUsdt = redondear2(
    ventasActivasPeriodo.reduce((acc, v) => acc + v.ganancia_neta_real_usdt, 0) -
      gastosOperativosUsdtTotal -
      mermasBajasUsdtTotal
  );

  // Capital invertido actualmente en stock físico disponible
  const capitalStockUsdt = useMemo(() => {
    let totalCosto = 0;
    productos.forEach((p) => {
      if (p.activo === false) return;
      p.variantes.forEach((v) => {
        if (v.activo === false) return;
        totalCosto += v.stock_actual * v.costo_unitario_usdt;
      });
    });
    return redondear2(totalCosto);
  }, [productos]);

  // Desglose de dónde entró el dinero cobrado en el período (Bolívares vs Dólares vs USDT)
  const desgloseEntradas = useMemo(() => {
    let totalVesRecibidos = 0;
    let totalUsdEfectivoZelle = 0;
    let totalUsdtDirecto = 0;

    ventasActivasPeriodo.forEach((v) => {
      v.pagos.forEach((p) => {
        if (p.moneda === 'VES') {
          totalVesRecibidos +=
            p.monto_recibido_ves || redondear2(p.monto_nominal_usd * p.tasa_bcv_snapshot);
        } else if (p.moneda === 'USDT') {
          totalUsdtDirecto += p.equivalente_real_usdt;
        } else {
          totalUsdEfectivoZelle += p.monto_nominal_usd;
        }
      });
    });

    return {
      ves: redondear2(totalVesRecibidos),
      usd: redondear2(totalUsdEfectivoZelle),
      usdt: redondear2(totalUsdtDirecto),
    };
  }, [ventasActivasPeriodo]);

  // Variantes activas con stock disponible para ofrecer en un Cambio de Producto
  const variantesDisponiblesParaCambio = useMemo(() => {
    const lista: {
      id: number;
      sku: string;
      etiqueta: string;
      precioUsd: number;
      stock: number;
    }[] = [];
    productos.forEach((p) => {
      if (p.activo === false) return;
      p.variantes.forEach((v) => {
        if (v.activo === false || v.stock_actual <= 0) return;
        lista.push({
          id: v.id,
          sku: v.sku,
          etiqueta: `${p.nombre} • ${v.nombre_variante}`,
          precioUsd: v.precio_nominal_usd,
          stock: v.stock_actual,
        });
      });
    });
    return lista;
  }, [productos]);

  const abrirModalAnulacion = (v: Venta) => {
    setVentaAAnular(v);
    setMotivoAnulacion('');
    setErrorAnulacion(null);
  };

  const confirmarAnulacion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ventaAAnular) return;
    setErrorAnulacion(null);

    const val = validarAnulacionVenta(
      ventaAAnular.estado,
      motivoAnulacion,
      ventaAAnular.modalidad,
      ventaAAnular.fecha_venta
    );
    if (!val.valido) {
      setErrorAnulacion(val.error);
      return;
    }

    anularVenta(ventaAAnular.id, motivoAnulacion);
    setVentaAAnular(null);
    setMotivoAnulacion('');
  };

  const abrirModalCambio = (v: Venta) => {
    const primerDet = v.detalles[0];
    if (!primerDet) return;
    setVentaEnCambio(v);
    setVarianteOrigCambioId(primerDet.variante_id);
    setCantidadCambio('1');
    setEsCambioPorOtro(true);
    const otraVariante = variantesDisponiblesParaCambio.find(
      (va) => va.id !== primerDet.variante_id
    );
    setVarianteNuevaCambioId(otraVariante?.id || variantesDisponiblesParaCambio[0]?.id || 0);
    setMetodoDiferenciaId(metodosPago.find((m) => m.activo !== false)?.id || 1);
    setNotaCambioInput('');
    setErrorCambio(null);
  };

  const confirmarCambioDevolucion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ventaEnCambio) return;
    setErrorCambio(null);

    const detOrig = ventaEnCambio.detalles.find((d) => d.variante_id === varianteOrigCambioId);
    if (!detOrig) return;

    const cantNum = parseInt(cantidadCambio, 10);
    const varNuevaObj = variantesDisponiblesParaCambio.find(
      (va) => va.id === varianteNuevaCambioId
    );

    const validacion = validarCambioProductoVenta({
      cantidadDevolver: cantNum,
      cantidadComprada: detOrig.cantidad,
      esCambioPorOtro,
      varianteOriginalId: varianteOrigCambioId,
      varianteNuevaId: esCambioPorOtro ? varianteNuevaCambioId : undefined,
      stockDisponibleNueva: esCambioPorOtro ? varNuevaObj?.stock : undefined,
    });

    if (!validacion.valido) {
      setErrorCambio(validacion.error);
      return;
    }

    procesarCambioDevolucionVenta({
      ventaId: ventaEnCambio.id,
      varianteOriginalId: varianteOrigCambioId,
      cantidadDevolver: cantNum,
      esCambioPorOtro,
      varianteNuevaId: esCambioPorOtro ? varianteNuevaCambioId : undefined,
      metodoPagoDiferenciaId: metodoDiferenciaId,
      observacion: notaCambioInput.trim() || undefined,
    });

    setVentaEnCambio(null);
  };

  const cuotaPorSocioUsdt =
    gananciaNetaConsolidadaUsdt > 0
      ? redondear2(gananciaNetaConsolidadaUsdt / numeroSocios)
      : 0;

  return (
    <div className="p-3 sm:p-5 max-w-[1440px] mx-auto w-full space-y-4">
      {/* Barra de Filtro por Período */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-stone-200/90 rounded-2xl px-4 py-2.5">
        <span className="text-sm font-bold text-stone-900">Resumen del Negocio</span>
        <div className="flex items-center bg-stone-100 p-1 rounded-xl">
          {(
            [
              { id: 'TODO', label: 'Todo' },
              { id: 'HOY', label: 'Hoy' },
              { id: '7D', label: '7 días' },
              { id: 'MES', label: 'Este Mes' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriodo(p.id)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                periodo === p.id
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Tarjetas KPI Limpias */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-400">
            <span className="font-semibold">Ventas BCV</span>
            <DollarSign className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-stone-900">
            {formatearUsd(facturacionNominalUsd)}
          </div>
          <div className="text-[11px] text-stone-400">{ventasActivasPeriodo.length} ventas</div>
        </div>

        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-400">
            <span className="font-semibold">Ingreso Real</span>
            <TrendingUp className="w-4 h-4 text-orange-500" />
          </div>
          {puedeVerCostosReales ? (
            <>
              <div className="text-xl sm:text-2xl font-black text-orange-600">
                {ingresoRealUsdtTotal.toFixed(2)} <span className="text-xs">USDT</span>
              </div>
              <div className="text-[11px] text-red-600 font-medium">
                Brecha: -{perdidaBrechaUsdtTotal.toFixed(2)} USDT
              </div>
            </>
          ) : (
            <div className="py-2 text-xs text-stone-400 flex items-center gap-1">
              <Lock className="w-3.5 h-3.5" /> Privado
            </div>
          )}
        </div>

        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-400">
            <span className="font-semibold">Ganancia Libre</span>
            <ShoppingBag className="w-4 h-4 text-emerald-500" />
          </div>
          {puedeVerCostosReales ? (
            <>
              <div
                className={`text-xl sm:text-2xl font-black ${
                  gananciaNetaConsolidadaUsdt >= 0 ? 'text-emerald-600' : 'text-red-600'
                }`}
              >
                {gananciaNetaConsolidadaUsdt >= 0 ? '+' : ''}
                {gananciaNetaConsolidadaUsdt.toFixed(2)} <span className="text-xs">USDT</span>
              </div>
              <div className="text-[11px] text-stone-400">Libre de costos y gastos</div>
            </>
          ) : (
            <div className="py-2 text-xs text-stone-400 flex items-center gap-1">
              <Lock className="w-3.5 h-3.5" /> Privado
            </div>
          )}
        </div>

        <div
          onClick={() => irAVista('cuentas')}
          className="bg-white border border-stone-200/90 hover:border-amber-400 cursor-pointer rounded-2xl p-4 space-y-1 transition"
        >
          <div className="flex items-center justify-between text-xs text-stone-400">
            <span className="font-semibold">Por Cobrar</span>
            <Wallet className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-stone-900">
            {formatearUsd(cuentasPorCobrarUsd)}
          </div>
          <div className="text-[11px] text-amber-600 font-semibold">Ver apartados y créditos →</div>
        </div>
      </div>

      {/* Panel de Socios y Distribución del Dinero (Solo Admin) */}
      {puedeVerCostosReales && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* 1. ¿Dónde entró el dinero cobrado? + Capital en Stock */}
          <div className="bg-white border border-stone-200/90 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Entradas por Moneda
              </span>
              <span className="text-xs font-semibold text-stone-500 flex items-center gap-1">
                <PackageCheck className="w-3.5 h-3.5 text-amber-600" />
                Capital en Stock:{' '}
                <strong className="text-stone-900 font-mono">
                  {capitalStockUsdt.toFixed(2)} USDT
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-3 space-y-0.5">
                <span className="text-stone-400 font-medium block">Bolívares</span>
                <strong className="text-sm font-black text-orange-700 block truncate">
                  {formatearVes(desgloseEntradas.ves)}
                </strong>
              </div>

              <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-3 space-y-0.5">
                <span className="text-stone-400 font-medium block">Dólares Efectivo / Zelle</span>
                <strong className="text-sm font-black text-stone-900 block">
                  {formatearUsd(desgloseEntradas.usd)}
                </strong>
              </div>

              <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-3 space-y-0.5">
                <span className="text-stone-400 font-medium block">USDT Binance</span>
                <strong className="text-sm font-black text-emerald-700 block font-mono">
                  {desgloseEntradas.usdt.toFixed(2)} USDT
                </strong>
              </div>
            </div>
          </div>

          {/* 2. Fondo de Reposición vs. Reparto entre Socios (1, 2 o 3 socios) */}
          <div className="bg-white border border-stone-200/90 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-amber-600" />
                Reposición vs. Reparto de Socios
              </span>

              <div className="flex items-center gap-1 bg-stone-100 p-0.5 rounded-lg text-xs">
                {([1, 2, 3] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setNumeroSocios(n)}
                    className={`px-2 py-0.5 rounded-md font-bold transition ${
                      numeroSocios === n
                        ? 'bg-amber-500 text-white'
                        : 'text-stone-500 hover:text-stone-900'
                    }`}
                  >
                    {n} {n === 1 ? 'Socio' : 'Socios'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-0.5">
                <span className="text-amber-800 font-semibold block">
                  Intocable para Reponer Stock
                </span>
                <strong className="text-base font-black text-orange-700 font-mono block">
                  {fondoReposicionUsdt.toFixed(2)} USDT
                </strong>
              </div>

              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 space-y-0.5">
                <span className="text-emerald-800 font-semibold block">
                  Toca por Socio • {numeroSocios} {numeroSocios === 1 ? 'persona' : 'personas'}
                </span>
                <strong className="text-base font-black text-emerald-700 font-mono block">
                  {cuotaPorSocioUsdt.toFixed(2)} USDT{' '}
                  <span className="text-[11px] font-sans font-bold text-emerald-800">
                    • {formatearVes(redondear2(cuotaPorSocioUsdt * tasaActiva.tasa_usdt_ves))}
                  </span>
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lista de Ventas Recientes con Cambio / Devolución y Anulación */}
      <div className="bg-white border border-stone-200/90 rounded-2xl overflow-hidden">
        <div className="px-4 py-3.5 border-b border-stone-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="font-bold text-stone-900 text-sm sm:text-base">Últimas Ventas</h2>
            <span className="text-xs text-stone-400">{ventasTabla.length} registros</span>
          </div>

          <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl text-[11px] font-bold">
            {(
              [
                { id: 'TODAS', label: `Todas (${ventasPeriodo.length})` },
                { id: 'ACTIVAS', label: `Activas (${ventasActivasPeriodo.length})` },
                { id: 'ANULADAS', label: `Anuladas (${anuladasPeriodoCount})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroEstadoVentas(f.id)}
                className={`px-2.5 py-1 rounded-lg transition ${
                  filtroEstadoVentas === f.id
                    ? f.id === 'ANULADAS'
                      ? 'bg-red-600 text-white shadow-xs'
                      : 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Vista Móvil */}
        <div className="md:hidden divide-y divide-stone-100">
          {ventasTabla.map((v) => {
            const anulada = v.estado === 'ANULADA';
            const anulable = esAnulableEnPlazo(v);
            return (
              <div
                key={v.id}
                className={`p-3.5 space-y-2 ${anulada ? 'bg-stone-50/80 opacity-70' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-orange-600">
                      {v.numero_control}
                    </span>
                    {anulada ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                        ANULADA
                      </span>
                    ) : (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          v.modalidad === 'CONTADO'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {v.modalidad}
                      </span>
                    )}
                  </div>
                  <span
                    className={`font-black text-sm ${
                      anulada ? 'line-through text-stone-400' : 'text-stone-900'
                    }`}
                  >
                    {formatearUsd(v.total_nominal_usd)}
                  </span>
                </div>

                <div className="text-xs font-semibold text-stone-800">{v.cliente_nombre}</div>
                <div className="text-[11px] text-stone-400 truncate">
                  {v.detalles.map((d) => `${d.cantidad}x ${d.producto_nombre}`).join(', ')}
                </div>

                {v.motivo_anulacion && (
                  <div className="text-[11px] text-red-600 font-medium">
                    Motivo anulación: {v.motivo_anulacion}
                  </div>
                )}

                {v.historial_cambios && v.historial_cambios.length > 0 && (
                  <div className="text-[11px] text-amber-800 font-medium">
                    {v.historial_cambios[v.historial_cambios.length - 1]}
                  </div>
                )}

                <div className="pt-1.5 border-t border-stone-100 flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setVentaFacturaActiva(v)}
                    className="px-2.5 py-1 rounded-lg bg-stone-100 text-stone-700 font-bold text-[11px] inline-flex items-center gap-1"
                  >
                    <Printer className="w-3 h-3" /> PDF
                  </button>
                  {!anulada && (
                    <>
                      <button
                        type="button"
                        onClick={() => abrirModalCambio(v)}
                        className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-bold text-[11px] inline-flex items-center gap-1"
                      >
                        <ArrowLeftRight className="w-3 h-3" /> Cambio
                      </button>
                      <button
                        type="button"
                        onClick={() => abrirModalAnulacion(v)}
                        disabled={!anulable}
                        title={
                          anulable
                            ? 'Anular venta y devolver stock'
                            : 'Superó las 24h: usa Cambio / Devolución'
                        }
                        className={`px-2.5 py-1 rounded-lg font-bold text-[11px] inline-flex items-center gap-1 ${
                          anulable
                            ? 'bg-red-50 text-red-600'
                            : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                        }`}
                      >
                        <Ban className="w-3 h-3" /> Anular
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Vista Desktop */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-stone-50 text-stone-500 text-[11px] uppercase border-b border-stone-200 font-semibold">
                <th className="py-3 px-4">Venta</th>
                <th className="py-3 px-4">Cliente & Productos</th>
                <th className="py-3 px-4">Modalidad</th>
                <th className="py-3 px-4 text-right">Total BCV</th>
                {puedeVerCostosReales && (
                  <>
                    <th className="py-3 px-4 text-right">Real USDT</th>
                    <th className="py-3 px-4 text-right">Ganancia</th>
                  </>
                )}
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {ventasTabla.map((v) => {
                const anulada = v.estado === 'ANULADA';
                const anulable = esAnulableEnPlazo(v);
                return (
                  <tr
                    key={v.id}
                    className={`hover:bg-stone-50/80 transition ${
                      anulada ? 'bg-stone-50/60 opacity-70' : ''
                    }`}
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono font-bold text-orange-600">{v.numero_control}</div>
                      <div className="text-[11px] text-stone-400">{v.fecha_venta}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-stone-900">{v.cliente_nombre}</div>
                      <div className="text-xs text-stone-400">
                        {v.detalles.map((d) => `${d.cantidad}x ${d.producto_nombre}`).join(', ')}
                      </div>
                      {v.motivo_anulacion && (
                        <div className="text-[11px] text-red-600 font-semibold mt-0.5">
                          Anulada: {v.motivo_anulacion}
                        </div>
                      )}
                      {v.historial_cambios && v.historial_cambios.length > 0 && (
                        <div className="text-[11px] text-amber-800 font-semibold mt-0.5">
                          {v.historial_cambios[v.historial_cambios.length - 1]}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {anulada ? (
                        <span className="inline-flex items-center text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-red-100 text-red-700">
                          ANULADA
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center text-[10px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap ${
                            v.modalidad === 'CONTADO'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {v.modalidad}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div
                        className={`font-black ${
                          anulada ? 'line-through text-stone-400' : 'text-stone-900'
                        }`}
                      >
                        {formatearUsd(v.total_nominal_usd)}
                      </div>
                      <div className="text-[11px] text-stone-400">
                        {formatearVes(v.total_equivalente_ves)}
                      </div>
                    </td>
                    {puedeVerCostosReales && (
                      <>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-stone-700 whitespace-nowrap">
                          {anulada ? '0.00 USDT' : `${v.ingreso_real_usdt.toFixed(2)} USDT`}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold whitespace-nowrap">
                          {anulada ? (
                            <span className="text-stone-400">0.00 USDT</span>
                          ) : (
                            <span
                              className={
                                v.ganancia_neta_real_usdt >= 0
                                  ? 'text-emerald-600'
                                  : 'text-orange-600'
                              }
                            >
                              {v.ganancia_neta_real_usdt >= 0 ? '+' : ''}
                              {v.ganancia_neta_real_usdt.toFixed(2)} USDT
                            </span>
                          )}
                        </td>
                      </>
                    )}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setVentaFacturaActiva(v)}
                          className="px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs inline-flex items-center gap-1 transition"
                          title="Imprimir o descargar PDF"
                        >
                          <Printer className="w-3.5 h-3.5" /> PDF
                        </button>

                        {!anulada && (
                          <>
                            <button
                              type="button"
                              onClick={() => abrirModalCambio(v)}
                              className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-xs inline-flex items-center gap-1 transition"
                              title="Registrar cambio por otro producto o devolución parcial"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" /> Cambio
                            </button>

                            <button
                              type="button"
                              onClick={() => abrirModalAnulacion(v)}
                              disabled={!anulable}
                              className={`p-1.5 rounded-xl border transition ${
                                anulable
                                  ? 'bg-red-50 hover:bg-red-100 text-red-600 border-red-200'
                                  : 'bg-stone-100 text-stone-300 border-stone-200 cursor-not-allowed'
                              }`}
                              title={
                                anulable
                                  ? 'Anular venta y devolver stock al inventario'
                                  : 'Superó las 24h: usa Cambio / Devolución'
                              }
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Anular Venta */}
      {ventaAAnular && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="font-bold text-stone-900 text-base flex items-center gap-1.5">
                  <Ban className="w-4 h-4 text-red-600" />
                  Anular Venta {ventaAAnular.numero_control}
                </h3>
                <p className="text-xs text-stone-500">
                  {ventaAAnular.cliente_nombre} • {formatearUsd(ventaAAnular.total_nominal_usd)}
                </p>
              </div>
              <button
                onClick={() => setVentaAAnular(null)}
                className="text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={confirmarAnulacion} className="space-y-3.5 text-xs">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-amber-900 space-y-1">
                <div className="font-bold">Al confirmar la anulación:</div>
                <ul className="list-disc list-inside text-[11px] space-y-0.5 text-amber-800">
                  <li>Las unidades regresarán automáticamente al stock disponible.</li>
                  {ventaAAnular.saldo_pendiente_usd > 0 && (
                    <li>
                      Se descontarán {formatearUsd(ventaAAnular.saldo_pendiente_usd)} de la deuda
                      del cliente.
                    </li>
                  )}
                  <li>La venta dejará de sumar en los ingresos y ganancias.</li>
                </ul>
              </div>

              <div>
                <label className="block text-stone-600 font-bold mb-1">
                  Motivo de la anulación *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="Ej: Error al facturar / Cliente canceló pedido"
                  value={motivoAnulacion}
                  onChange={(e) => {
                    setErrorAnulacion(null);
                    setMotivoAnulacion(e.target.value);
                  }}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-stone-900 font-semibold"
                />
              </div>

              {errorAnulacion && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-xs font-bold text-red-700">
                  {errorAnulacion}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVentaAAnular(null)}
                  className="px-4 py-2 rounded-xl bg-stone-100 text-stone-600 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold flex items-center gap-1"
                >
                  <Ban className="w-3.5 h-3.5" /> Confirmar Anulación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Cambio o Devolución de Producto */}
      {ventaEnCambio && (() => {
        const detOrig =
          ventaEnCambio.detalles.find((d) => d.variante_id === varianteOrigCambioId) ||
          ventaEnCambio.detalles[0];
        const cantNum = Math.max(1, parseInt(cantidadCambio, 10) || 1);
        const varNueva = variantesDisponiblesParaCambio.find(
          (va) => va.id === varianteNuevaCambioId
        );

        const valorDevueltoUsd = detOrig ? redondear2(detOrig.precio_nominal_usd * cantNum) : 0;
        const valorNuevoUsd =
          esCambioPorOtro && varNueva ? redondear2(varNueva.precioUsd * cantNum) : 0;
        const diferenciaUsd = redondear2(valorNuevoUsd - valorDevueltoUsd);
        const diferenciaVes = redondear2(Math.abs(diferenciaUsd) * tasaActiva.tasa_bcv_ves);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-xs p-4">
            <div className="bg-white border border-stone-200 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div>
                  <h3 className="font-bold text-stone-900 text-base flex items-center gap-1.5">
                    <ArrowLeftRight className="w-4 h-4 text-amber-600" />
                    Cambio o Devolución • {ventaEnCambio.numero_control}
                  </h3>
                  <p className="text-xs text-stone-500">{ventaEnCambio.cliente_nombre}</p>
                </div>
                <button
                  onClick={() => setVentaEnCambio(null)}
                  className="text-stone-400 hover:text-stone-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={confirmarCambioDevolucion} className="space-y-3.5 text-xs">
                {/* Tipo de Operación */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEsCambioPorOtro(true);
                      setErrorCambio(null);
                    }}
                    className={`px-3 py-2 rounded-xl font-bold border transition ${
                      esCambioPorOtro
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-stone-50 text-stone-700 border-stone-200'
                    }`}
                  >
                    Cambiar por otro
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEsCambioPorOtro(false);
                      setErrorCambio(null);
                    }}
                    className={`px-3 py-2 rounded-xl font-bold border transition ${
                      !esCambioPorOtro
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-stone-50 text-stone-700 border-stone-200'
                    }`}
                  >
                    Solo Devolver
                  </button>
                </div>

                {/* Selección del producto que devuelve el cliente */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-stone-600 font-bold mb-1">
                      Producto que entrega el cliente
                    </label>
                    <select
                      value={varianteOrigCambioId}
                      onChange={(e) => {
                        setVarianteOrigCambioId(Number(e.target.value));
                        setCantidadCambio('1');
                        setErrorCambio(null);
                      }}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold"
                    >
                      {ventaEnCambio.detalles.map((d) => (
                        <option key={d.variante_id} value={d.variante_id}>
                          {d.cantidad}x {d.producto_nombre} • {formatearUsd(d.precio_nominal_usd)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-stone-600 font-bold mb-1">Cantidad</label>
                    <input
                      type="number"
                      min="1"
                      max={detOrig?.cantidad || 1}
                      value={cantidadCambio}
                      onChange={(e) => {
                        if (bloquearSignoNegativo(e.target.value)) return;
                        setErrorCambio(null);
                        setCantidadCambio(e.target.value);
                      }}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-black"
                    />
                  </div>
                </div>

                {/* Selección del nuevo producto que se lleva (si es cambio) */}
                {esCambioPorOtro && (
                  <div>
                    <label className="block text-stone-600 font-bold mb-1">
                      Nuevo producto que se lleva
                    </label>
                    <select
                      value={varianteNuevaCambioId}
                      onChange={(e) => {
                        setVarianteNuevaCambioId(Number(e.target.value));
                        setErrorCambio(null);
                      }}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold"
                    >
                      {variantesDisponiblesParaCambio.map((va) => (
                        <option key={va.id} value={va.id}>
                          {va.etiqueta} • {formatearUsd(va.precioUsd)} • {va.stock} disp.
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Resumen de Diferencia de Precio */}
                <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 space-y-1.5">
                  <div className="flex justify-between text-stone-600">
                    <span>Valor devuelto al stock:</span>
                    <strong className="text-stone-900">{formatearUsd(valorDevueltoUsd)}</strong>
                  </div>
                  {esCambioPorOtro && (
                    <div className="flex justify-between text-stone-600">
                      <span>Valor nuevo producto:</span>
                      <strong className="text-stone-900">{formatearUsd(valorNuevoUsd)}</strong>
                    </div>
                  )}

                  <div className="flex justify-between items-center pt-1.5 border-t border-stone-200 font-bold">
                    {diferenciaUsd > 0.01 ? (
                      <>
                        <span className="text-orange-700">Diferencia a cobrar:</span>
                        <span className="text-orange-700 font-black">
                          +{formatearUsd(diferenciaUsd)} • {formatearVes(diferenciaVes)}
                        </span>
                      </>
                    ) : diferenciaUsd < -0.01 ? (
                      <>
                        <span className="text-emerald-700">Diferencia a favor del cliente:</span>
                        <span className="text-emerald-700 font-black">
                          {formatearUsd(Math.abs(diferenciaUsd))} • {formatearVes(diferenciaVes)}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-stone-700">Cambio mano a mano:</span>
                        <span className="text-emerald-700 font-black">$0.00 sin diferencia</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Si hay diferencia a cobrar hoy, elegir método */}
                {diferenciaUsd > 0.01 && (
                  <div>
                    <label className="block text-stone-600 font-bold mb-1">
                      Método en que paga la diferencia
                    </label>
                    <select
                      value={metodoDiferenciaId}
                      onChange={(e) => setMetodoDiferenciaId(Number(e.target.value))}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold"
                    >
                      {metodosPago
                        .filter((m) => m.activo !== false)
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.nombre.replace(/\s*\([^)]*\)/g, '')}
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-stone-500 font-semibold mb-1">
                    Nota del cambio
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Cambio de talla / fragancia"
                    value={notaCambioInput}
                    onChange={(e) => setNotaCambioInput(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>

                {errorCambio && (
                  <div className="bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-xs font-bold text-red-700">
                    {errorCambio}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setVentaEnCambio(null)}
                    className="px-4 py-2 rounded-xl bg-stone-100 text-stone-600 font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold flex items-center gap-1"
                  >
                    <Check className="w-4 h-4" /> Confirmar
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      <FacturaPdfModal
        documento={ventaFacturaActiva ? { tipo: 'VENTA', venta: ventaFacturaActiva } : null}
        onClose={() => setVentaFacturaActiva(null)}
      />
    </div>
  );
};
