import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  Package,
  ChevronDown,
  ChevronUp,
  ShoppingCart,
  X,
} from 'lucide-react';
import { usePanal } from '../context/PanalContext';
import { ModalidadVenta, VarianteProducto, Venta } from '../types/panal';
import { calcularImpactoPago, formatearUsd, formatearVes, redondear2 } from '../utils/finanzas';
import {
  evaluarExcesoPagoMixto,
  evaluarValidezAbonoInicial,
  validarNuevoPagoMixto,
  validarProcesamientoVenta,
} from '../validations';
import { VistaActiva } from '../components/layout/AppShell';
import { FacturaPdfModal } from '../components/factura/FacturaPdfModal';

interface CartItem {
  variante: VarianteProducto;
  productoNombre: string;
  admiteApartado: boolean;
  admiteCredito: boolean;
  cantidad: number;
}

interface PagoBorrador {
  id: string;
  metodoPagoId: number;
  montoNominalUsd: number;
  referenciaBancaria: string;
}

export const PosView: React.FC<{ irAVista?: (v: VistaActiva) => void }> = ({ irAVista }) => {
  const {
    productos,
    categorias,
    insumos,
    clientes,
    metodosPago,
    tasaActiva,
    puedeVerCostosReales,
    registrarVenta,
  } = usePanal();

  const [busqueda, setBusqueda] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState<number | 'TODAS'>('TODAS');
  const [carrito, setCarrito] = useState<CartItem[]>([]);
  const [insumosSeleccionados, setInsumosSeleccionados] = useState<{ insumoId: number; cantidad: number }[]>([
    { insumoId: 1, cantidad: 1 },
  ]);

  const [clienteId, setClienteId] = useState<number>(1);
  const [busquedaCliente, setBusquedaCliente] = useState<string>('');
  const [dropdownClienteAbierto, setDropdownClienteAbierto] = useState<boolean>(false);
  const [modalidad, setModalidad] = useState<ModalidadVenta>('CONTADO');
  const [descuentoUsd, setDescuentoUsd] = useState<number>(0);

  // Opciones de Inicial y Plazo para Apartado / Crédito
  const [opcionInicial, setOpcionInicial] = useState<'0' | '30' | '50' | 'CUSTOM'>('30');
  const [inicialCustomInput, setInicialCustomInput] = useState<string>('');
  const [diasPlazo, setDiasPlazo] = useState<7 | 15 | 30>(15);

  // Opciones colapsables para mantener el ticket minimalista
  const [mostrarEmpaque, setMostrarEmpaque] = useState(false);
  const [mostrarPagosMixtos, setMostrarPagosMixtos] = useState(false);
  const [espejoDiscreto, setEspejoDiscreto] = useState(false);

  // En móvil: abrir/cerrar el cajón del ticket
  const [ticketMovilAbierto, setTicketMovilAbierto] = useState(false);

  const [pagosBorrador, setPagosBorrador] = useState<PagoBorrador[]>([]);
  const [metodoSeleccionadoId, setMetodoSeleccionadoId] = useState<number>(2);
  const [montoPagoInput, setMontoPagoInput] = useState<string>('');
  const [errorPagoMixto, setErrorPagoMixto] = useState<string | null>(null);
  const [errorVenta, setErrorVenta] = useState<string | null>(null);
  const [ventaReciente, setVentaReciente] = useState<string | null>(null);
  const [facturaEmitida, setFacturaEmitida] = useState<Venta | null>(null);

  const variantesFiltradas = useMemo(() => {
    const lista: {
      variante: VarianteProducto;
      productoNombre: string;
      productoImagen?: string;
      categoriaNombre: string;
      admiteApartado: boolean;
      admiteCredito: boolean;
    }[] = [];

    productos.forEach((p) => {
      if (p.activo === false) return;
      if (categoriaFiltro !== 'TODAS' && p.categoria_id !== categoriaFiltro) return;
      const cat = categorias.find((c) => c.id === p.categoria_id);
      if (cat && cat.activo === false) return;

      p.variantes.forEach((v) => {
        if (v.activo === false) return;
        const textoAtributos = Object.values(v.atributos).join(' ').toLowerCase();
        const match =
          p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
          v.sku.toLowerCase().includes(busqueda.toLowerCase()) ||
          v.nombre_variante.toLowerCase().includes(busqueda.toLowerCase()) ||
          textoAtributos.includes(busqueda.toLowerCase());

        if (match) {
          lista.push({
            variante: v,
            productoNombre: p.nombre,
            productoImagen: v.imagen_url || p.imagen_url,
            categoriaNombre: cat?.nombre || 'General',
            admiteApartado: p.admite_apartado,
            admiteCredito: p.admite_credito,
          });
        }
      });
    });

    return lista;
  }, [productos, categorias, busqueda, categoriaFiltro]);

  const agregarAlCarrito = (item: (typeof variantesFiltradas)[0]) => {
    if (item.variante.stock_actual <= 0) return;

    setCarrito((prev) => {
      const existe = prev.find((c) => c.variante.id === item.variante.id);
      if (existe) {
        if (existe.cantidad >= item.variante.stock_actual) return prev;
        return prev.map((c) =>
          c.variante.id === item.variante.id ? { ...c, cantidad: c.cantidad + 1 } : c
        );
      }
      return [
        ...prev,
        {
          variante: item.variante,
          productoNombre: item.productoNombre,
          admiteApartado: item.admiteApartado,
          admiteCredito: item.admiteCredito,
          cantidad: 1,
        },
      ];
    });
  };

  const cambiarCantidad = (varianteId: number, delta: number) => {
    setErrorVenta(null);
    setErrorPagoMixto(null);
    setCarrito((prev) => {
      const actualizado = prev
        .map((c) => {
          if (c.variante.id !== varianteId) return c;
          const nueva = c.cantidad + delta;
          if (nueva > c.variante.stock_actual) return c;
          return { ...c, cantidad: nueva };
        })
        .filter((c) => c.cantidad > 0);

      const nuevoSubtotal = redondear2(
        actualizado.reduce((acc, c) => acc + c.variante.precio_nominal_usd * c.cantidad, 0)
      );
      const nuevoTotal = redondear2(Math.max(0, nuevoSubtotal - descuentoUsd));

      // Ajustar o limpiar pagos borrador si el carrito disminuye por debajo de lo ya asignado
      setPagosBorrador((pagosPrev) => {
        let acumulado = 0;
        const ajustados: PagoBorrador[] = [];
        for (const p of pagosPrev) {
          const disp = redondear2(nuevoTotal - acumulado);
          if (disp <= 0.009) break;
          const montoAjustado = redondear2(Math.min(p.montoNominalUsd, disp));
          if (montoAjustado > 0) {
            ajustados.push({ ...p, montoNominalUsd: montoAjustado });
            acumulado = redondear2(acumulado + montoAjustado);
          }
        }
        return ajustados;
      });

      return actualizado;
    });
  };

  const toggleInsumo = (insumoId: number) => {
    setInsumosSeleccionados((prev) => {
      const existe = prev.find((i) => i.insumoId === insumoId);
      if (existe) return prev.filter((i) => i.insumoId !== insumoId);
      return [...prev, { insumoId, cantidad: 1 }];
    });
  };

  const totalUnidadesCarrito = useMemo(
    () => carrito.reduce((acc, c) => acc + c.cantidad, 0),
    [carrito]
  );

  const subtotalNominalUsd = useMemo(
    () => redondear2(carrito.reduce((acc, c) => acc + c.variante.precio_nominal_usd * c.cantidad, 0)),
    [carrito]
  );

  const totalNominalUsd = useMemo(
    () => redondear2(Math.max(0, subtotalNominalUsd - descuentoUsd)),
    [subtotalNominalUsd, descuentoUsd]
  );

  const totalEquivalenteVes = useMemo(
    () => redondear2(totalNominalUsd * tasaActiva.tasa_bcv_ves),
    [totalNominalUsd, tasaActiva.tasa_bcv_ves]
  );

  const costoProductosUsdt = useMemo(
    () => redondear2(carrito.reduce((acc, c) => acc + c.variante.costo_unitario_usdt * c.cantidad, 0)),
    [carrito]
  );

  const costoInsumosUsdt = useMemo(
    () =>
      redondear2(
        insumosSeleccionados.reduce((acc, sel) => {
          const ins = insumos.find((i) => i.id === sel.insumoId);
          return acc + (ins ? ins.costo_unitario_usdt * sel.cantidad : 0);
        }, 0)
      ),
    [insumosSeleccionados, insumos]
  );

  const pagosDetallados = useMemo(() => {
    return pagosBorrador.map((p) => {
      const metodo = metodosPago.find((m) => m.id === p.metodoPagoId)!;
      const impacto = calcularImpactoPago(
        p.montoNominalUsd,
        metodo.moneda,
        tasaActiva.tasa_bcv_ves,
        tasaActiva.tasa_usdt_ves
      );
      return { ...p, metodo, ...impacto };
    });
  }, [pagosBorrador, metodosPago, tasaActiva]);

  const totalPagadoNominalUsd = useMemo(
    () => redondear2(pagosDetallados.reduce((acc, p) => acc + p.montoNominalUsd, 0)),
    [pagosDetallados]
  );

  // Si no se usaron pagos mixtos manuales, calculamos según el método principal elegido
  const metodoUnicoSeleccionado = metodosPago.find((m) => m.id === metodoSeleccionadoId) || metodosPago[0];
  const esMetodoEnBolivares = metodoUnicoSeleccionado?.moneda === 'VES';

  // Cálculo del Abono Inicial objetivo cuando la venta es a APARTADO o CRÉDITO (o 100% en CONTADO)
  const abonoInicialCalculadoUsd = useMemo(() => {
    if (modalidad === 'CONTADO') return totalNominalUsd;
    if (opcionInicial === '0') return 0;
    if (opcionInicial === '30') return redondear2(totalNominalUsd * 0.3);
    if (opcionInicial === '50') return redondear2(totalNominalUsd * 0.5);
    const valRaw = parseFloat(inicialCustomInput) || 0;
    if (esMetodoEnBolivares && tasaActiva.tasa_bcv_ves > 0) {
      return redondear2(valRaw / tasaActiva.tasa_bcv_ves);
    }
    return redondear2(valRaw);
  }, [
    modalidad,
    totalNominalUsd,
    opcionInicial,
    inicialCustomInput,
    esMetodoEnBolivares,
    tasaActiva.tasa_bcv_ves,
  ]);

  // El monto que se debe cubrir HOY (en Contado es el 100%, en Apartado/Crédito es la Inicial elegida)
  const montoQueCobraHoyUsd =
    modalidad === 'CONTADO' ? totalNominalUsd : abonoInicialCalculadoUsd;

  const montoQueCobraHoyVes = useMemo(
    () => redondear2(montoQueCobraHoyUsd * tasaActiva.tasa_bcv_ves),
    [montoQueCobraHoyUsd, tasaActiva.tasa_bcv_ves]
  );

  // Lo que falta por asignar en Pago Mixto para completar el pago de HOY
  const restantePorPagarUsd = useMemo(
    () => redondear2(Math.max(0, montoQueCobraHoyUsd - totalPagadoNominalUsd)),
    [montoQueCobraHoyUsd, totalPagadoNominalUsd]
  );

  const restantePorPagarVes = useMemo(
    () => redondear2(restantePorPagarUsd * tasaActiva.tasa_bcv_ves),
    [restantePorPagarUsd, tasaActiva.tasa_bcv_ves]
  );

  const montoInputNum = parseFloat(montoPagoInput) || 0;
  const equivalenteUsdDesdeBsInput =
    esMetodoEnBolivares && tasaActiva.tasa_bcv_ves > 0
      ? redondear2(montoInputNum / tasaActiva.tasa_bcv_ves)
      : redondear2(montoInputNum);

  const excedeRestanteInput = evaluarExcesoPagoMixto(
    montoInputNum,
    equivalenteUsdDesdeBsInput,
    restantePorPagarUsd
  );

  const saldoFinanciarUsd = useMemo(
    () => redondear2(Math.max(0, totalNominalUsd - abonoInicialCalculadoUsd)),
    [totalNominalUsd, abonoInicialCalculadoUsd]
  );

  const clienteSeleccionadoObj = useMemo(
    () => clientes.find((c) => c.id === clienteId),
    [clientes, clienteId]
  );

  const cupoDisponibleClienteUsd = useMemo(() => {
    if (!clienteSeleccionadoObj || clienteSeleccionadoObj.es_cliente_general) return 0;
    return redondear2(
      Math.max(0, clienteSeleccionadoObj.limite_credito_usd - clienteSeleccionadoObj.saldo_deudor_usd)
    );
  }, [clienteSeleccionadoObj]);

  const validacionAbonoInicial = useMemo(
    () =>
      evaluarValidezAbonoInicial({
        modalidad,
        totalNominalUsd,
        tasaBcvVes: tasaActiva.tasa_bcv_ves,
        abonoInicialUsd: abonoInicialCalculadoUsd,
        esMetodoEnBolivares,
        cupoDisponibleClienteUsd:
          modalidad === 'CREDITO' &&
          clienteSeleccionadoObj &&
          !clienteSeleccionadoObj.es_cliente_general
            ? cupoDisponibleClienteUsd
            : undefined,
        tieneProductosEnCarrito: carrito.length > 0,
      }),
    [
      modalidad,
      totalNominalUsd,
      tasaActiva.tasa_bcv_ves,
      abonoInicialCalculadoUsd,
      esMetodoEnBolivares,
      cupoDisponibleClienteUsd,
      clienteSeleccionadoObj,
      carrito.length,
    ]
  );

  const proyeccionMetodoActivo = useMemo(() => {
    return calcularImpactoPago(
      montoQueCobraHoyUsd,
      metodoUnicoSeleccionado.moneda,
      tasaActiva.tasa_bcv_ves,
      tasaActiva.tasa_usdt_ves
    );
  }, [montoQueCobraHoyUsd, metodoUnicoSeleccionado, tasaActiva]);

  const ingresoRealUsdtFinal =
    pagosDetallados.length > 0
      ? redondear2(pagosDetallados.reduce((acc, p) => acc + p.equivalenteRealUsdt, 0))
      : proyeccionMetodoActivo.equivalenteRealUsdt;

  const mermaCambiariaUsdtFinal =
    pagosDetallados.length > 0
      ? redondear2(pagosDetallados.reduce((acc, p) => acc + p.perdidaDiferencialUsdt, 0))
      : proyeccionMetodoActivo.perdidaDiferencialUsdt;

  const gananciaNetaUsdtFinal = redondear2(
    ingresoRealUsdtFinal - costoProductosUsdt - costoInsumosUsdt
  );

  const agregarPagoMixto = (montoNominalCustomUsd?: number, metodoOverrideId?: number) => {
    setErrorPagoMixto(null);
    setErrorVenta(null);

    const idMetodoUsar = metodoOverrideId ?? metodoSeleccionadoId;
    const metodoObj = metodosPago.find((m) => m.id === idMetodoUsar) || metodoUnicoSeleccionado;
    const esVes = metodoObj?.moneda === 'VES';

    const resultado = validarNuevoPagoMixto({
      cantidadItemsCarrito: carrito.length,
      restantePorPagarUsd,
      restantePorPagarVes,
      montoInputRaw: montoPagoInput,
      esMetodoEnBolivares: esVes,
      tasaBcvVes: tasaActiva.tasa_bcv_ves,
      montoNominalCustomUsd,
    });

    if (!resultado.valido || resultado.valorAjustado === undefined) {
      setErrorPagoMixto(resultado.error);
      return;
    }

    setPagosBorrador((prev) => [
      ...prev,
      {
        id: `PB-${Date.now()}-${Math.random()}`,
        metodoPagoId: idMetodoUsar,
        montoNominalUsd: resultado.valorAjustado!,
        referenciaBancaria: '',
      },
    ]);
    setMontoPagoInput('');
  };

  const procesarVentaFinal = () => {
    setErrorVenta(null);
    setErrorPagoMixto(null);

    const validacion = validarProcesamientoVenta({
      carrito,
      modalidad,
      clienteSeleccionado: clienteSeleccionadoObj,
      cantidadPagosBorrador: pagosBorrador.length,
      totalNominalUsd,
      totalPagadoNominalUsd,
      restantePorPagarUsd,
      restantePorPagarVes,
      abonoInicialEfectivoUsd: modalidad !== 'CONTADO' ? abonoInicialCalculadoUsd : undefined,
    });

    if (!validacion.valido) {
      setErrorVenta(validacion.error);
      return;
    }

    const pagosFinales =
      pagosBorrador.length > 0
        ? pagosBorrador.map((p) => ({
            metodoPagoId: p.metodoPagoId,
            montoNominalUsd: p.montoNominalUsd,
          }))
        : montoQueCobraHoyUsd > 0
        ? [
            {
              metodoPagoId: metodoSeleccionadoId,
              montoNominalUsd: montoQueCobraHoyUsd,
            },
          ]
        : [];

    const fechaLimite = new Date();
    fechaLimite.setDate(fechaLimite.getDate() + diasPlazo);
    const fechaVencStr = fechaLimite.toISOString().slice(0, 10);

    const ventaCreada = registrarVenta({
      clienteId,
      modalidad,
      descuentoNominalUsd: descuentoUsd,
      fechaVencimiento: modalidad !== 'CONTADO' ? fechaVencStr : undefined,
      items: carrito.map((c) => ({ varianteId: c.variante.id, cantidad: c.cantidad })),
      insumos: insumosSeleccionados,
      pagos: pagosFinales,
    });

    setCarrito([]);
    setPagosBorrador([]);
    setDescuentoUsd(0);
    setErrorPagoMixto(null);
    setErrorVenta(null);
    setTicketMovilAbierto(false);
    setFacturaEmitida(ventaCreada);
    setVentaReciente(`${ventaCreada.numero_control} registrada con éxito`);
    setTimeout(() => setVentaReciente(null), 4000);
  };

  const renderPanelTicket = () => (
    <div className="bg-white border border-stone-200/90 rounded-2xl p-4 space-y-3.5 shadow-xs">
      {/* Cabecera simple */}
      <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
        <h2 className="font-black text-stone-900 text-sm sm:text-base">Ticket de Venta</h2>
        {carrito.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setCarrito([]);
              setPagosBorrador([]);
              setMontoPagoInput('');
              setErrorPagoMixto(null);
              setErrorVenta(null);
            }}
            className="text-xs text-stone-400 hover:text-red-600 font-medium"
          >
            Vaciar
          </button>
        )}
      </div>

      {/* Buscador de Cliente Limpio */}
      <div className="relative">
        <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
          <span>Cliente</span>
          {irAVista && (
            <button
              type="button"
              onClick={() => irAVista('clientes')}
              className="text-amber-600 hover:underline font-bold"
            >
              + Nuevo
            </button>
          )}
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={
              dropdownClienteAbierto
                ? busquedaCliente
                : (() => {
                    const sel = clientes.find((c) => c.id === clienteId) || clientes[0];
                    return sel.es_cliente_general ? 'Cliente General' : sel.nombre_completo;
                  })()
            }
            onFocus={() => {
              setBusquedaCliente('');
              setDropdownClienteAbierto(true);
            }}
            onChange={(e) => {
              setBusquedaCliente(e.target.value);
              setDropdownClienteAbierto(true);
            }}
            placeholder="Buscar cliente..."
            className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-8 pr-16 py-2 text-xs font-semibold text-stone-900 focus:outline-none focus:border-amber-500 focus:bg-white"
          />
          {clienteId !== 1 && !dropdownClienteAbierto && (
            <button
              type="button"
              onClick={() => setClienteId(1)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-stone-500 bg-stone-200/70 px-1.5 py-0.5 rounded"
            >
              General
            </button>
          )}
        </div>

        {dropdownClienteAbierto && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setDropdownClienteAbierto(false)} />
            <div className="absolute z-20 mt-1 w-full bg-white border border-stone-200 rounded-xl shadow-lg max-h-48 overflow-y-auto divide-y divide-stone-100">
              {clientes
                .filter(
                  (c) =>
                    c.activo !== false &&
                    (c.nombre_completo.toLowerCase().includes(busquedaCliente.toLowerCase()) ||
                      c.cedula_rif.toLowerCase().includes(busquedaCliente.toLowerCase()))
                )
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setClienteId(c.id);
                      setDropdownClienteAbierto(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-amber-50"
                  >
                    <span className="font-bold text-stone-800">{c.nombre_completo}</span>
                    <span className="text-[11px] text-stone-400 font-mono">{c.cedula_rif}</span>
                  </button>
                ))}
            </div>
          </>
        )}
      </div>

      {/* Selector de Modalidad (3 Botones Limpios) */}
      <div className="grid grid-cols-3 gap-1.5 bg-stone-100 p-1 rounded-xl">
        {(['CONTADO', 'APARTADO', 'CREDITO'] as ModalidadVenta[]).map((mod) => (
          <button
            key={mod}
            type="button"
            onClick={() => {
              setErrorVenta(null);
              setModalidad(mod);
              if (mod !== 'CONTADO' && clienteId === 1) setClienteId(2);
              if (mod === 'APARTADO' && opcionInicial === '0') setOpcionInicial('30');
            }}
            className={`py-1.5 rounded-lg text-xs font-bold transition ${
              modalidad === mod
                ? 'bg-amber-500 text-white shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            {mod === 'CONTADO' ? 'Contado' : mod === 'APARTADO' ? 'Apartado' : 'Crédito'}
          </button>
        ))}
      </div>

      {/* Panel de Opciones de Apartado o Crédito */}
      {modalidad !== 'CONTADO' && (
        <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-3 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-stone-900">
              {modalidad === 'APARTADO' ? 'Inicial de Apartado' : 'Inicial de Crédito'}
            </span>
            {modalidad === 'CREDITO' && clienteSeleccionadoObj && !clienteSeleccionadoObj.es_cliente_general && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white border border-amber-300 text-orange-700">
                Cupo: {formatearUsd(cupoDisponibleClienteUsd)}
              </span>
            )}
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-4 gap-1.5">
              {modalidad === 'CREDITO' && (
                <button
                  type="button"
                  onClick={() => {
                    setOpcionInicial('0');
                    setPagosBorrador([]);
                  }}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition ${
                    opcionInicial === '0'
                      ? 'bg-stone-900 border-stone-900 text-white'
                      : 'bg-white border-stone-200 text-stone-700'
                  }`}
                >
                  Sin Inicial
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setOpcionInicial('30');
                  setPagosBorrador([]);
                }}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition ${
                  opcionInicial === '30'
                    ? 'bg-amber-500 border-amber-500 text-white'
                    : 'bg-white border-stone-200 text-stone-700'
                }`}
              >
                30%
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpcionInicial('50');
                  setPagosBorrador([]);
                }}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition ${
                  opcionInicial === '50'
                    ? 'bg-amber-500 border-amber-500 text-white'
                    : 'bg-white border-stone-200 text-stone-700'
                }`}
              >
                50%
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpcionInicial('CUSTOM');
                  setPagosBorrador([]);
                }}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition ${
                  opcionInicial === 'CUSTOM'
                    ? 'bg-amber-500 border-amber-500 text-white'
                    : 'bg-white border-stone-200 text-stone-700'
                }`}
              >
                Otro monto
              </button>
            </div>

            {opcionInicial === 'CUSTOM' && (
              <div className="space-y-1.5 pt-0.5">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min={modalidad === 'APARTADO' ? '0.01' : '0'}
                    max={
                      esMetodoEnBolivares
                        ? redondear2(Math.max(0.01, totalEquivalenteVes - 0.01))
                        : redondear2(Math.max(0.01, totalNominalUsd - 0.01))
                    }
                    placeholder={
                      esMetodoEnBolivares
                        ? `Inicial en Bs. — Máx. ${formatearVes(redondear2(totalEquivalenteVes * 0.9))}`
                        : `Inicial en $ — Máx. ${formatearUsd(redondear2(totalNominalUsd * 0.9))}`
                    }
                    value={inicialCustomInput}
                    onChange={(e) => {
                      setErrorVenta(null);
                      if (e.target.value.startsWith('-')) return;
                      setInicialCustomInput(e.target.value);
                      setPagosBorrador([]);
                    }}
                    className={`flex-1 bg-white border rounded-xl px-3 py-2 text-sm font-black ${
                      !validacionAbonoInicial.valido
                        ? 'border-red-400 bg-red-50/40 text-red-700'
                        : 'border-amber-300 text-stone-900'
                    }`}
                  />
                  {esMetodoEnBolivares && parseFloat(inicialCustomInput) > 0 && (
                    <span className="text-xs font-black text-orange-700 shrink-0">
                      = {formatearUsd(abonoInicialCalculadoUsd)} BCV
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Alerta en tiempo real si el abono inicial es inválido, negativo o excede el total */}
          {!validacionAbonoInicial.valido && validacionAbonoInicial.error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-2.5 text-xs text-red-700 space-y-1">
              <div className="font-bold">{validacionAbonoInicial.error}</div>
              {validacionAbonoInicial.valorAjustado !== undefined && pagosBorrador.length === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setErrorVenta(null);
                    const ajUsd = validacionAbonoInicial.valorAjustado!;
                    setOpcionInicial('CUSTOM');
                    setInicialCustomInput(
                      String(
                        esMetodoEnBolivares
                          ? redondear2(ajUsd * tasaActiva.tasa_bcv_ves)
                          : ajUsd
                      )
                    );
                  }}
                  className="underline font-black text-red-800 hover:text-red-950"
                >
                  Ajustar a{' '}
                  {esMetodoEnBolivares
                    ? formatearVes(
                        redondear2(validacionAbonoInicial.valorAjustado * tasaActiva.tasa_bcv_ves)
                      )
                    : formatearUsd(validacionAbonoInicial.valorAjustado)}
                </button>
              )}
            </div>
          )}

          {/* Selector de Plazo y Resumen de Deuda */}
          <div className="flex items-center justify-between pt-1 border-t border-amber-200/80">
            <span className="text-xs text-stone-600 font-semibold">Plazo:</span>
            <div className="inline-flex gap-1.5">
              {([7, 15, 30] as (7 | 15 | 30)[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDiasPlazo(d)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                    diasPlazo === d
                      ? 'bg-stone-800 text-white'
                      : 'bg-white border border-stone-200 text-stone-600'
                  }`}
                >
                  {d} días
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-amber-200 rounded-xl p-2.5 space-y-1.5 text-xs">
            <div className="flex justify-between font-bold text-emerald-700">
              <span>Inicial hoy:</span>
              <span className="text-sm font-black">
                {formatearUsd(abonoInicialCalculadoUsd)} •{' '}
                {formatearVes(redondear2(abonoInicialCalculadoUsd * tasaActiva.tasa_bcv_ves))}
              </span>
            </div>
            <div className="flex justify-between font-black text-orange-700">
              <span>Pendiente:</span>
              <span className="text-sm font-black">
                {formatearUsd(saldoFinanciarUsd)} •{' '}
                {formatearVes(redondear2(saldoFinanciarUsd * tasaActiva.tasa_bcv_ves))}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Lista de Productos en el Ticket */}
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {carrito.length === 0 ? (
          <div className="text-center py-8 text-stone-400 text-sm font-medium">
            Toca un producto para agregarlo
          </div>
        ) : (
          carrito.map((item) => (
            <div
              key={item.variante.id}
              className="flex items-center justify-between gap-2.5 bg-stone-50 border border-stone-200/70 rounded-xl px-3.5 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-stone-900 truncate">
                  {item.productoNombre}
                </div>
                <div className="text-xs text-stone-500 truncate">
                  {item.variante.nombre_variante}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => cambiarCantidad(item.variante.id, -1)}
                  className="w-7 h-7 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-stone-700 hover:bg-stone-100"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-7 text-center text-sm font-black text-stone-900">
                  {item.cantidad}
                </span>
                <button
                  onClick={() => cambiarCantidad(item.variante.id, 1)}
                  className="w-7 h-7 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-stone-700 hover:bg-stone-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="text-right min-w-[74px] text-base font-black text-stone-900">
                {formatearUsd(item.variante.precio_nominal_usd * item.cantidad)}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Método de Pago Principal + Opciones Colapsables (Empaque / Pago Mixto) */}
      <div className="space-y-2 pt-1 border-t border-stone-100">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-stone-500 font-medium">Paga con:</span>
          <select
            value={metodoSeleccionadoId}
            onChange={(e) => setMetodoSeleccionadoId(Number(e.target.value))}
            className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-bold"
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

        {/* Botones pequeños para desplegar Pagos Mixtos o Empaque solo si se necesitan */}
        <div className="flex items-center gap-3 text-[11px] font-semibold text-stone-500 pt-0.5">
          <button
            type="button"
            onClick={() => setMostrarPagosMixtos(!mostrarPagosMixtos)}
            className="hover:text-amber-600 flex items-center gap-1"
          >
            {mostrarPagosMixtos ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            Pago Mixto {pagosBorrador.length > 0 && `• ${pagosBorrador.length}`}
          </button>

          <button
            type="button"
            onClick={() => setMostrarEmpaque(!mostrarEmpaque)}
            className="hover:text-amber-600 flex items-center gap-1"
          >
            {mostrarEmpaque ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            Empaque {insumosSeleccionados.length > 0 && `• ${insumosSeleccionados.length}`}
          </button>
        </div>

        {/* Acordeón Pagos Mixtos */}
        {mostrarPagosMixtos && (
          <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 space-y-2.5 text-xs">
            {/* Encabezado que muestra exactamente cuánto se está dividiendo hoy */}
            <div className="bg-white border border-stone-200 rounded-lg px-2.5 py-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-stone-600">
                {modalidad === 'CONTADO' ? 'Total a dividir hoy:' : 'Inicial a dividir hoy:'}
              </span>
              <span className="font-black text-stone-900 text-xs">
                {formatearUsd(montoQueCobraHoyUsd)} • {formatearVes(montoQueCobraHoyVes)}
              </span>
            </div>

            {/* Selector de Método + Input de Monto + Botón Añadir en el mismo cuadro */}
            {restantePorPagarUsd > 0.009 && (
              <div className="space-y-1.5 bg-white border border-stone-200 rounded-xl p-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-stone-700">
                  <span>
                    {pagosDetallados.length === 0
                      ? '1° Pago:'
                      : `${pagosDetallados.length + 1}° Pago:`}
                  </span>
                  <button
                    type="button"
                    onClick={() => agregarPagoMixto(restantePorPagarUsd)}
                    className="text-orange-600 hover:underline font-black"
                  >
                    + Completar{' '}
                    {esMetodoEnBolivares
                      ? formatearVes(restantePorPagarVes)
                      : formatearUsd(restantePorPagarUsd)}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
                  <select
                    value={metodoSeleccionadoId}
                    onChange={(e) => {
                      setErrorPagoMixto(null);
                      setMetodoSeleccionadoId(Number(e.target.value));
                    }}
                    className="sm:col-span-5 bg-stone-50 border border-stone-200 rounded-lg px-2 py-1.5 text-xs text-stone-900 font-bold"
                  >
                    {metodosPago
                      .filter((m) => m.activo !== false)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nombre.replace(/\s*\([^)]*\)/g, '')}
                        </option>
                      ))}
                  </select>

                  <div className="sm:col-span-7 flex gap-1.5">
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={esMetodoEnBolivares ? restantePorPagarVes : restantePorPagarUsd}
                      disabled={carrito.length === 0 || restantePorPagarUsd <= 0.009}
                      placeholder={
                        esMetodoEnBolivares
                          ? `Monto en Bs — Faltan ${formatearVes(restantePorPagarVes)}`
                          : `Monto en $ — Faltan ${formatearUsd(restantePorPagarUsd)}`
                      }
                      value={montoPagoInput}
                      onChange={(e) => {
                        setErrorPagoMixto(null);
                        const val = e.target.value;
                        if (val.startsWith('-')) return;
                        setMontoPagoInput(val);
                      }}
                      className={`flex-1 bg-white border rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                        excedeRestanteInput
                          ? 'border-red-400 bg-red-50/40 text-red-700'
                          : 'border-stone-200 text-stone-900'
                      }`}
                    />
                    <button
                      type="button"
                      disabled={
                        carrito.length === 0 ||
                        restantePorPagarUsd <= 0.009 ||
                        montoInputNum <= 0 ||
                        excedeRestanteInput
                      }
                      onClick={() => agregarPagoMixto()}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-lg text-xs shrink-0 transition"
                    >
                      + Añadir
                    </button>
                  </div>
                </div>

                {/* Conversión en vivo cuando escribe Bolívares dentro del rango válido */}
                {esMetodoEnBolivares && montoInputNum > 0 && !excedeRestanteInput && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 flex items-center justify-between text-[11px]">
                    <span className="text-stone-600">
                      Recibes: <strong>{formatearVes(montoInputNum)}</strong>
                    </span>
                    <span className="font-bold text-orange-700">
                      Equivale a {formatearUsd(equivalenteUsdDesdeBsInput)} BCV
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Alerta en tiempo real si el usuario escribe un monto mayor al saldo pendiente */}
            {excedeRestanteInput && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-2 text-[11px] text-red-700 space-y-1">
                <div className="font-bold">
                  El monto supera el saldo pendiente de hoy:{' '}
                  {esMetodoEnBolivares
                    ? formatearVes(restantePorPagarVes)
                    : formatearUsd(restantePorPagarUsd)}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setErrorPagoMixto(null);
                    setMontoPagoInput(
                      String(esMetodoEnBolivares ? restantePorPagarVes : restantePorPagarUsd)
                    );
                  }}
                  className="underline font-black text-red-800 hover:text-red-950"
                >
                  Ajustar a{' '}
                  {esMetodoEnBolivares
                    ? formatearVes(restantePorPagarVes)
                    : formatearUsd(restantePorPagarUsd)}
                </button>
              </div>
            )}

            {errorPagoMixto && !excedeRestanteInput && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-red-700">
                {errorPagoMixto}
              </div>
            )}

            {/* Lista de Pagos Agregados */}
            {pagosDetallados.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between bg-white px-2.5 py-2 rounded-lg border border-stone-200"
              >
                <div>
                  <span className="text-[10px] font-black text-stone-400 mr-1.5">
                    #{idx + 1}
                  </span>
                  <strong className="text-stone-800">
                    {p.metodo.nombre.replace(/\s*\([^)]*\)/g, '')}:
                  </strong>{' '}
                  {p.metodo.moneda === 'VES' && p.montoRecibidoVes ? (
                    <span className="text-stone-700">
                      <strong className="text-orange-600">
                        {formatearVes(p.montoRecibidoVes)}
                      </strong>{' '}
                      <span className="text-stone-400">
                        • {formatearUsd(p.montoNominalUsd)}
                      </span>
                    </span>
                  ) : (
                    <span className="font-bold text-stone-900">
                      {formatearUsd(p.montoNominalUsd)}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setErrorPagoMixto(null);
                    setErrorVenta(null);
                    setPagosBorrador((prev) => prev.filter((x) => x.id !== p.id));
                  }}
                  className="text-stone-400 hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {/* Botones rápidos de 1 clic para completar el 2° pago con otro método */}
            {pagosDetallados.length > 0 && restantePorPagarUsd > 0.009 && (
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-stone-700">Resta por cubrir hoy:</span>
                  <span className="text-orange-700">
                    {formatearUsd(restantePorPagarUsd)} • {formatearVes(restantePorPagarVes)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {metodosPago
                    .filter((m) => m.activo !== false)
                    .map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => agregarPagoMixto(restantePorPagarUsd, m.id)}
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-500 hover:text-white border border-amber-300 text-stone-800 font-bold text-[11px] transition"
                      >
                        + {m.nombre.replace(/\s*\([^)]*\)/g, '')}:{' '}
                        {m.moneda === 'VES'
                          ? formatearVes(restantePorPagarVes)
                          : formatearUsd(restantePorPagarUsd)}
                      </button>
                    ))}
                </div>
              </div>
            )}

            {pagosDetallados.length > 0 && restantePorPagarUsd <= 0.009 && (
              <div className="pt-1 border-t border-stone-200 flex items-center justify-between text-[11px] font-bold text-emerald-700">
                <span>Pago de hoy cubierto:</span>
                <span>{formatearUsd(totalPagadoNominalUsd)}</span>
              </div>
            )}
          </div>
        )}

        {/* Acordeón Empaque */}
        {mostrarEmpaque && (
          <div className="bg-stone-50 border border-stone-200 rounded-xl p-2.5 flex flex-wrap gap-1.5">
            {insumos
              .filter((ins) => ins.activo !== false)
              .map((ins) => {
                const activo = insumosSeleccionados.some((i) => i.insumoId === ins.id);
                return (
                  <button
                    key={ins.id}
                    type="button"
                    onClick={() => toggleInsumo(ins.id)}
                    className={`text-[11px] px-2 py-1 rounded-lg border transition ${
                      activo
                        ? 'bg-amber-500 border-amber-500 text-white font-bold'
                        : 'bg-white border-stone-200 text-stone-600'
                    }`}
                  >
                    {activo ? '✓ ' : '+ '}
                    {ins.nombre.split(' ').slice(0, 2).join(' ')}
                  </button>
                );
              })}
          </div>
        )}
      </div>

      {/* Total Grande y Claro para el Cliente */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 flex items-center justify-between">
        <div>
          <span className="text-xs uppercase font-bold text-stone-500 block">
            {modalidad === 'CONTADO' ? 'Total a Cobrar' : 'Total de la Cuenta'}
          </span>
          <span className="text-lg font-black text-orange-600">
            {formatearVes(totalEquivalenteVes)}
          </span>
        </div>
        <div className="text-3xl font-black text-stone-900">
          {formatearUsd(totalNominalUsd)}
        </div>
      </div>

      {/* Espejo de Rentabilidad Compacto (1 Sola Barra para Admin) */}
      {puedeVerCostosReales && carrito.length > 0 && (
        <div className="bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs">
          {!espejoDiscreto ? (
            <div className="flex items-center gap-3.5">
              <div>
                <span className="text-stone-400 block text-[11px]">Recibes Real Hoy</span>
                <strong className="text-stone-800 font-mono text-sm">
                  {ingresoRealUsdtFinal.toFixed(2)} USDT
                </strong>
              </div>
              {mermaCambiariaUsdtFinal > 0 && (
                <div>
                  <span className="text-stone-400 block text-[11px]">Brecha</span>
                  <strong className="text-red-600 font-mono text-sm">
                    -{mermaCambiariaUsdtFinal.toFixed(2)}
                  </strong>
                </div>
              )}
              <div>
                <span className="text-stone-400 block text-[11px]">Ganancia Neta</span>
                <strong
                  className={`font-mono text-sm ${
                    gananciaNetaUsdtFinal >= 0 ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {gananciaNetaUsdtFinal >= 0 ? '+' : ''}
                  {gananciaNetaUsdtFinal.toFixed(2)} USDT
                </strong>
              </div>
            </div>
          ) : (
            <span className="text-stone-400 italic text-xs">Rentabilidad USDT oculta</span>
          )}
          <button
            type="button"
            onClick={() => setEspejoDiscreto(!espejoDiscreto)}
            className="text-stone-400 hover:text-stone-700 p-1"
            title="Mostrar/ocultar rentabilidad"
          >
            {espejoDiscreto ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
        </div>
      )}

      {errorVenta && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-xs font-bold text-red-700">
          {errorVenta}
        </div>
      )}

      {/* Botón Principal de Cobro */}
      <button
        type="button"
        disabled={
          carrito.length === 0 ||
          (pagosBorrador.length > 0 && restantePorPagarUsd > 0.02) ||
          (pagosBorrador.length > 0 && totalPagadoNominalUsd > redondear2(montoQueCobraHoyUsd + 0.02)) ||
          (modalidad !== 'CONTADO' && !validacionAbonoInicial.valido)
        }
        onClick={procesarVentaFinal}
        className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black text-base transition"
      >
        {pagosBorrador.length > 0 && restantePorPagarUsd > 0.02
          ? `Faltan ${formatearUsd(restantePorPagarUsd)} • ${formatearVes(restantePorPagarVes)}`
          : modalidad === 'CONTADO'
          ? `Cobrar ${formatearUsd(totalNominalUsd)}`
          : modalidad === 'APARTADO'
          ? `Confirmar Apartado • ${formatearUsd(abonoInicialCalculadoUsd)}`
          : `Confirmar Crédito • ${formatearUsd(abonoInicialCalculadoUsd)}`}
      </button>
    </div>
  );

  return (
    <div className="p-3 sm:p-5 max-w-[1440px] mx-auto w-full space-y-4">
      {ventaReciente && (
        <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-xl text-xs font-bold">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{ventaReciente}</span>
          </div>
          <button onClick={() => setVentaReciente(null)}>✕</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Catálogo de Productos (8 columnas en Desktop) */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-3">
          {/* Buscador y Filtros en una sola tarjeta limpia */}
          <div className="bg-white border border-stone-200/90 rounded-2xl p-3 space-y-2.5 shadow-2xs">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar producto, SKU, talla o ml..."
                className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-10 pr-4 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-500 focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                onClick={() => setCategoriaFiltro('TODAS')}
                className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                  categoriaFiltro === 'TODAS'
                    ? 'bg-amber-500 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                Todos
              </button>
              {categorias
                .filter((cat) => cat.activo !== false)
                .map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setCategoriaFiltro(cat.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                      categoriaFiltro === cat.id
                        ? 'bg-amber-500 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {cat.nombre}
                  </button>
                ))}
            </div>
          </div>

          {/* Grid de Productos Minimalista */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {variantesFiltradas.map((item) => {
              const { variante } = item;
              const precioVesBcv = redondear2(variante.precio_nominal_usd * tasaActiva.tasa_bcv_ves);
              const agotado = variante.stock_actual <= 0;
              const enCarrito = carrito.find((c) => c.variante.id === variante.id)?.cantidad || 0;

              return (
                <div
                  key={variante.id}
                  onClick={() => !agotado && agregarAlCarrito(item)}
                  className={`relative rounded-2xl border p-3.5 transition flex flex-col justify-between ${
                    agotado
                      ? 'bg-stone-100 border-stone-200 opacity-50 cursor-not-allowed'
                      : enCarrito > 0
                      ? 'bg-white border-amber-500 ring-2 ring-amber-500/20 cursor-pointer'
                      : 'bg-white border-stone-200/90 hover:border-amber-400 cursor-pointer active:scale-[0.99]'
                  }`}
                >
                  {enCarrito > 0 && (
                    <span className="absolute -top-2 -right-2 bg-amber-500 text-white text-xs font-black w-6 h-6 rounded-full flex items-center justify-center shadow">
                      {enCarrito}
                    </span>
                  )}

                  <div className="flex gap-3.5 items-center">
                    <div className="w-16 h-16 rounded-xl bg-stone-100 border border-stone-200 overflow-hidden shrink-0 flex items-center justify-center">
                      {item.productoImagen ? (
                        <img
                          src={item.productoImagen}
                          alt={item.productoNombre}
                          className="w-16 h-16 object-cover"
                        />
                      ) : (
                        <Package className="w-6 h-6 text-stone-400" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-bold text-stone-900 text-[15px] leading-snug truncate">
                          {item.productoNombre}
                        </h3>
                        {variante.descuento_porcentaje &&
                          variante.descuento_porcentaje > 0 &&
                          variante.precio_base_original_usd && (
                            <span className="shrink-0 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black">
                              -{variante.descuento_porcentaje.toFixed(0)}%
                            </span>
                          )}
                      </div>
                      <p className="text-xs text-stone-500 truncate mt-0.5">
                        {variante.nombre_variante}
                      </p>
                      <span className="inline-block text-[11px] font-mono text-stone-400 mt-0.5">
                        {variante.sku}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-baseline justify-between">
                    <div>
                      <div className="flex items-baseline gap-1.5">
                        <span
                          className={`text-xl font-black ${
                            variante.precio_base_original_usd &&
                            variante.precio_base_original_usd > variante.precio_nominal_usd
                              ? 'text-emerald-700'
                              : 'text-stone-900'
                          }`}
                        >
                          {formatearUsd(variante.precio_nominal_usd)}
                        </span>
                        {variante.precio_base_original_usd &&
                          variante.precio_base_original_usd > variante.precio_nominal_usd && (
                            <span className="text-xs text-stone-400 line-through font-semibold">
                              {formatearUsd(variante.precio_base_original_usd)}
                            </span>
                          )}
                      </div>
                      <span className="block text-xs font-bold text-orange-600">
                        {formatearVes(precioVesBcv)}
                      </span>
                    </div>

                    <span
                      className={`text-xs font-black px-2.5 py-1 rounded-lg ${
                        variante.stock_actual <= variante.stock_minimo
                          ? 'bg-red-50 text-red-700'
                          : 'bg-stone-100 text-stone-700'
                      }`}
                    >
                      {variante.stock_actual} disp.
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Columna Ticket en Desktop */}
        <div className="hidden lg:block lg:col-span-5 xl:col-span-4 sticky top-16">
          {renderPanelTicket()}
        </div>
      </div>

      {/* Barra Flotante de Carrito en Teléfono Móvil */}
      {carrito.length > 0 && !ticketMovilAbierto && (
        <div className="lg:hidden fixed bottom-16 inset-x-3 z-30">
          <button
            onClick={() => setTicketMovilAbierto(true)}
            className="w-full bg-amber-500 text-white rounded-2xl px-4 py-3 shadow-xl flex items-center justify-between"
          >
            <div className="flex items-center gap-2.5">
              <div className="bg-white text-amber-600 font-black text-xs w-6 h-6 rounded-full flex items-center justify-center">
                {totalUnidadesCarrito}
              </div>
              <span className="font-bold text-sm">Ver Ticket y Cobrar</span>
            </div>
            <div className="text-right">
              <div className="font-black text-sm">{formatearUsd(totalNominalUsd)}</div>
              <div className="text-[10px] text-amber-100">{formatearVes(totalEquivalenteVes)}</div>
            </div>
          </button>
        </div>
      )}

      {/* Modal Ticket Completo en Teléfono Móvil */}
      {ticketMovilAbierto && (
        <div className="lg:hidden fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex flex-col justify-end">
          <div className="bg-[#FAF8F5] rounded-t-3xl max-h-[90vh] overflow-y-auto p-3 space-y-2">
            <div className="flex items-center justify-between px-2 pt-1">
              <span className="text-xs font-bold text-stone-500 flex items-center gap-1.5">
                <ShoppingCart className="w-4 h-4 text-amber-500" /> Finalizar Venta
              </span>
              <button
                onClick={() => setTicketMovilAbierto(false)}
                className="p-1.5 rounded-full bg-stone-200 text-stone-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderPanelTicket()}
          </div>
        </div>
      )}

      {/* Modal de Factura / Nota de Entrega PDF al Cobrar */}
      <FacturaPdfModal
        documento={facturaEmitida ? { tipo: 'VENTA', venta: facturaEmitida } : null}
        onClose={() => setFacturaEmitida(null)}
      />
    </div>
  );
};
