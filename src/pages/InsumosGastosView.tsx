import React, { useState } from 'react';
import {
  Boxes,
  Truck,
  Lock,
  PackagePlus,
  PackageMinus,
  Package,
  ShoppingBag,
  Search,
  Plus,
  Printer,
} from 'lucide-react';
import { usePanal } from '../context/PanalContext';
import { CategoriaGasto, CompraRegistrada, MotivoBajaInventario } from '../types/panal';
import { formatearVes, redondear2 } from '../utils/finanzas';
import {
  validarBajaInventario,
  validarEntradaCompraInsumo,
  validarEntradaCompraProducto,
  validarGastoOperativo,
} from '../validations';
import { FacturaPdfModal } from '../components/factura/FacturaPdfModal';

type SubPestana = 'ABASTECIMIENTO' | 'GASTOS' | 'BAJAS';
type TipoEntrada = 'PRODUCTO' | 'INSUMO';

const ETIQUETAS_MOTIVO_BAJA: Record<MotivoBajaInventario, string> = {
  DANADO_ROTURA: 'Dañado / Rotura',
  MAL_CONTEO: 'Mal Conteo Físico',
  VENCIMIENTO_MERMA: 'Vencimiento / Merma',
  EXTRAVIO_HURTO: 'Extravío / Faltante',
  USO_INTERNO_TESTER: 'Tester / Muestra',
  OTRO: 'Otro Motivo',
};

export const InsumosGastosView: React.FC = () => {
  const {
    insumos,
    productos,
    proveedores,
    compras,
    gastos,
    bajasInventario,
    metodosPago,
    tasaActiva,
    puedeVerCostosReales,
    registrarEntradaCompra,
    registrarEntradaInsumo,
    crearInsumo,
    registrarBajaInventario,
    registrarGastoOperativo,
  } = usePanal();

  const [pestanaActiva, setPestanaActiva] = useState<SubPestana>('ABASTECIMIENTO');
  const [tipoEntrada, setTipoEntrada] = useState<TipoEntrada>('PRODUCTO');

  const todasVariantes = productos.flatMap((p) =>
    p.variantes.map((v) => ({
      id: v.id,
      sku: v.sku,
      etiqueta: `${v.sku} — ${p.nombre} (${v.nombre_variante})`,
      stockActual: v.stock_actual,
      costoActual: v.costo_unitario_usdt,
    }))
  );

  // 1A. Estado Abastecimiento de Producto
  const [varianteCompraId, setVarianteCompraId] = useState<number>(todasVariantes[0]?.id || 101);
  const [busquedaVarCompra, setBusquedaVarCompra] = useState<string>('');
  const [dropdownCompraAbierto, setDropdownCompraAbierto] = useState<boolean>(false);
  const [proveedorId, setProveedorId] = useState<number>(proveedores[0]?.id || 1);
  const [numeroFacturaCompra, setNumeroFacturaCompra] = useState<string>('');
  const [cantidadCompra, setCantidadCompra] = useState<string>('10');
  const [costoCompraUsdt, setCostoCompraUsdt] = useState<string>(
    String(todasVariantes[0]?.costoActual || 20)
  );

  // 1B. Estado Compra de Insumos (Bolsas, Cajas, Tarjetas de Agradecimiento)
  const [insumoSeleccionadoId, setInsumoSeleccionadoId] = useState<number>(insumos[0]?.id || 1);
  const [creandoNuevoInsumo, setCreandoNuevoInsumo] = useState<boolean>(false);
  const [nuevoInsumoNombre, setNuevoInsumoNombre] = useState<string>('');
  const [cantidadInsumo, setCantidadInsumo] = useState<string>('50');
  const [costoTotalInsumoUsdt, setCostoTotalInsumoUsdt] = useState<string>('6.00');
  const [proveedorInsumoNombre, setProveedorInsumoNombre] = useState<string>('Imprenta / Papelería');

  // 2. Estado Gasto Operativo
  const [categoriaGasto, setCategoriaGasto] = useState<CategoriaGasto>('DELIVERY');
  const [descGasto, setDescGasto] = useState('');
  const [montoGastoUsdt, setMontoGastoUsdt] = useState('');
  const [refGasto, setRefGasto] = useState('');
  const [metodoGastoNombre, setMetodoGastoNombre] = useState(
    metodosPago[1]?.nombre || 'Pago Móvil (Bs)'
  );

  // 3. Estado Baja de Inventario
  const [varianteBajaId, setVarianteBajaId] = useState<number>(todasVariantes[0]?.id || 101);
  const [busquedaVarBaja, setBusquedaVarBaja] = useState<string>('');
  const [dropdownBajaAbierto, setDropdownBajaAbierto] = useState<boolean>(false);
  const [motivoBaja, setMotivoBaja] = useState<MotivoBajaInventario>('DANADO_ROTURA');
  const [cantidadBaja, setCantidadBaja] = useState<string>('1');
  const [obsBaja, setObsBaja] = useState<string>('');
  const [errorAlmacen, setErrorAlmacen] = useState<string | null>(null);
  const [compraPdfActiva, setCompraPdfActiva] = useState<CompraRegistrada | null>(null);

  const varianteSeleccionadaCompra =
    todasVariantes.find((v) => v.id === varianteCompraId) || todasVariantes[0];
  const varianteSeleccionadaBaja =
    todasVariantes.find((v) => v.id === varianteBajaId) || todasVariantes[0];

  const cantInsumoNum = Math.max(1, parseInt(cantidadInsumo, 10) || 1);
  const costoTotalInsumoNum = Math.max(0, parseFloat(costoTotalInsumoUsdt) || 0);
  const costoUnitarioInsumoCalculado = redondear2(costoTotalInsumoNum / cantInsumoNum);

  const handleRegistrarCompra = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorAlmacen(null);
    const validacion = validarEntradaCompraProducto(cantidadCompra, costoCompraUsdt);
    if (!validacion.valido) {
      setErrorAlmacen(validacion.error);
      return;
    }

    const prov = proveedores.find((p) => p.id === proveedorId);
    const compraCreada = registrarEntradaCompra(
      varianteCompraId,
      parseInt(cantidadCompra, 10),
      parseFloat(costoCompraUsdt),
      prov?.nombre_empresa || 'Proveedor General',
      numeroFacturaCompra.trim() || undefined
    );
    setCantidadCompra('5');
    setNumeroFacturaCompra('');
    setCompraPdfActiva(compraCreada);
  };

  const handleRegistrarCompraInsumo = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorAlmacen(null);
    const validacion = validarEntradaCompraInsumo({
      cantidadRaw: cantidadInsumo,
      costoTotalRaw: costoTotalInsumoUsdt,
      creandoNuevoInsumo,
      nuevoInsumoNombre,
      insumosExistentes: insumos,
    });

    if (!validacion.valido) {
      setErrorAlmacen(validacion.error);
      return;
    }

    const cantRaw = parseInt(cantidadInsumo, 10);
    let compraCreada: CompraRegistrada;

    if (creandoNuevoInsumo) {
      const limpio = nuevoInsumoNombre.trim();
      const codigoAuto = `INS-${limpio.slice(0, 4).toUpperCase()}-${Math.floor(10 + Math.random() * 89)}`;
      const creado = crearInsumo(
        limpio,
        codigoAuto,
        0,
        costoUnitarioInsumoCalculado
      );
      compraCreada = registrarEntradaInsumo(
        creado.id,
        cantRaw,
        costoUnitarioInsumoCalculado,
        proveedorInsumoNombre.trim() || 'Proveedor de Empaques'
      );
      setInsumoSeleccionadoId(creado.id);
      setCreandoNuevoInsumo(false);
      setNuevoInsumoNombre('');
    } else {
      compraCreada = registrarEntradaInsumo(
        insumoSeleccionadoId,
        cantRaw,
        costoUnitarioInsumoCalculado,
        proveedorInsumoNombre.trim() || 'Proveedor de Empaques'
      );
    }

    setCantidadInsumo('50');
    setCompraPdfActiva(compraCreada);
  };

  const handleRegistrarGasto = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorAlmacen(null);
    const validacion = validarGastoOperativo(descGasto, montoGastoUsdt);
    if (!validacion.valido) {
      setErrorAlmacen(validacion.error);
      return;
    }

    const usdtVal = parseFloat(montoGastoUsdt);
    registrarGastoOperativo({
      metodo_pago_nombre: metodoGastoNombre,
      categoria: categoriaGasto,
      descripcion: descGasto.trim(),
      referencia: refGasto.trim() || undefined,
      monto_pagado_ves: metodoGastoNombre.includes('Bs')
        ? redondear2(usdtVal * tasaActiva.tasa_usdt_ves)
        : undefined,
      equivalente_real_usdt: redondear2(usdtVal),
    });

    setDescGasto('');
    setMontoGastoUsdt('');
    setRefGasto('');
  };

  const handleRegistrarBaja = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorAlmacen(null);
    const validacion = validarBajaInventario({
      cantidadRaw: cantidadBaja,
      stockDisponible: varianteSeleccionadaBaja?.stockActual ?? 0,
      observacion: obsBaja,
    });

    if (!validacion.valido) {
      setErrorAlmacen(validacion.error);
      return;
    }

    registrarBajaInventario(varianteBajaId, parseInt(cantidadBaja, 10), motivoBaja, obsBaja.trim());
    setCantidadBaja('1');
    setObsBaja('');
  };

  const totalComprasUsdt = redondear2(
    compras.reduce((acc, c) => acc + c.total_compra_usdt, 0)
  );
  const totalGastosUsdt = redondear2(
    gastos.reduce((acc, g) => acc + g.equivalente_real_usdt, 0)
  );
  const totalPerdidaBajasUsdt = redondear2(
    bajasInventario.reduce((acc, b) => acc + b.perdida_total_usdt, 0)
  );

  return (
    <div className="p-3 sm:p-5 max-w-[1440px] mx-auto w-full space-y-4">
      {/* 3 Pestañas Superiores Minimalistas */}
      <div className="grid grid-cols-3 gap-2 bg-white border border-stone-200 rounded-2xl p-1.5 shadow-2xs">
        <button
          type="button"
          onClick={() => {
            setErrorAlmacen(null);
            setPestanaActiva('ABASTECIMIENTO');
          }}
          className={`flex items-center justify-center sm:justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            pestanaActiva === 'ABASTECIMIENTO'
              ? 'bg-amber-500 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <span className="flex items-center gap-1.5 truncate">
            <PackagePlus className="w-4 h-4 shrink-0" />
            <span className="truncate">Entradas</span>
          </span>
          <span
            className={`hidden sm:inline-flex text-[11px] font-bold px-2 py-0.5 rounded-full ${
              pestanaActiva === 'ABASTECIMIENTO'
                ? 'bg-white text-orange-600'
                : 'bg-stone-100 text-stone-600'
            }`}
          >
            {compras.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setErrorAlmacen(null);
            setPestanaActiva('GASTOS');
          }}
          className={`flex items-center justify-center sm:justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            pestanaActiva === 'GASTOS'
              ? 'bg-amber-500 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <span className="flex items-center gap-1.5 truncate">
            <Truck className="w-4 h-4 shrink-0" />
            <span className="truncate">Gastos</span>
          </span>
          <span
            className={`hidden sm:inline-flex text-[11px] font-bold px-2 py-0.5 rounded-full ${
              pestanaActiva === 'GASTOS'
                ? 'bg-white text-orange-600'
                : 'bg-stone-100 text-stone-600'
            }`}
          >
            {gastos.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setErrorAlmacen(null);
            setPestanaActiva('BAJAS');
          }}
          className={`flex items-center justify-center sm:justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            pestanaActiva === 'BAJAS'
              ? 'bg-amber-500 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <span className="flex items-center gap-1.5 truncate">
            <PackageMinus className="w-4 h-4 shrink-0" />
            <span className="truncate">Bajas</span>
          </span>
          <span
            className={`hidden sm:inline-flex text-[11px] font-bold px-2 py-0.5 rounded-full ${
              pestanaActiva === 'BAJAS'
                ? 'bg-white text-red-600'
                : 'bg-red-50 text-red-600'
            }`}
          >
            {bajasInventario.length}
          </span>
        </button>
      </div>

      {errorAlmacen && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-xs font-bold text-red-700 flex items-center justify-between">
          <span>{errorAlmacen}</span>
          <button type="button" onClick={() => setErrorAlmacen(null)} className="text-red-500 hover:text-red-800">
            ✕
          </button>
        </div>
      )}

      {/* =======================================================================
          PESTAÑA 1: ABASTECIMIENTO / ENTRADA (PRODUCTOS E INSUMOS DE EMPAQUE)
         ======================================================================= */}
      {pestanaActiva === 'ABASTECIMIENTO' && (
        <div className="space-y-4">
          <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3.5 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              {/* Selector: Producto vs Insumo (Bolsas, Cajas, Tarjetas) */}
              <div className="inline-flex bg-stone-100 p-1 rounded-xl border border-stone-200">
                <button
                  type="button"
                  onClick={() => setTipoEntrada('PRODUCTO')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    tipoEntrada === 'PRODUCTO'
                      ? 'bg-white text-stone-900 shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  Productos del Catálogo
                </button>
                <button
                  type="button"
                  onClick={() => setTipoEntrada('INSUMO')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    tipoEntrada === 'INSUMO'
                      ? 'bg-amber-500 text-white shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Bolsas, Cajas y Tarjetas (Insumos)
                </button>
              </div>

              {puedeVerCostosReales && (
                <span className="text-xs font-bold text-orange-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg self-start sm:self-auto">
                  Total Compras: {totalComprasUsdt.toFixed(2)} USDT
                </span>
              )}
            </div>

            {tipoEntrada === 'PRODUCTO' ? (
              /* FORMULARIO 1A: COMPRA DE PRODUCTO */
              <form
                onSubmit={handleRegistrarCompra}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 text-xs items-end"
              >
                <div className="lg:col-span-3">
                  <label className="block text-stone-500 font-semibold mb-1">Proveedor</label>
                  <select
                    value={proveedorId}
                    onChange={(e) => setProveedorId(Number(e.target.value))}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold"
                  >
                    {proveedores
                      .filter(
                        (p) =>
                          p.activo !== false &&
                          (p.tipo === undefined || p.tipo === 'MERCANCIA' || p.tipo === 'AMBOS')
                      )
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre_empresa}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="lg:col-span-4 relative">
                  <label className="block text-stone-500 font-semibold mb-1">Producto a Abastecer</label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={
                        dropdownCompraAbierto
                          ? busquedaVarCompra
                          : `${varianteSeleccionadaCompra?.etiqueta || ''} (${varianteSeleccionadaCompra?.stockActual ?? 0})`
                      }
                      onFocus={() => {
                        setBusquedaVarCompra('');
                        setDropdownCompraAbierto(true);
                      }}
                      onChange={(e) => {
                        setBusquedaVarCompra(e.target.value);
                        setDropdownCompraAbierto(true);
                      }}
                      placeholder="Buscar producto o SKU..."
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-9 pr-3 py-2 text-stone-900 font-semibold placeholder-stone-400 focus:outline-none focus:border-amber-500 focus:bg-white"
                    />
                  </div>

                  {dropdownCompraAbierto && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setDropdownCompraAbierto(false)}
                      />
                      <div className="absolute z-20 mt-1 w-full bg-white border border-stone-200 rounded-xl shadow-lg max-h-52 overflow-y-auto divide-y divide-stone-100">
                        {todasVariantes
                          .filter((v) =>
                            v.etiqueta.toLowerCase().includes(busquedaVarCompra.toLowerCase())
                          )
                          .map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => {
                                setVarianteCompraId(v.id);
                                setCostoCompraUsdt(String(v.costoActual));
                                setDropdownCompraAbierto(false);
                                setBusquedaVarCompra('');
                              }}
                              className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-amber-50 transition ${
                                v.id === varianteCompraId ? 'bg-amber-50 font-bold' : ''
                              }`}
                            >
                              <span className="text-stone-900 truncate pr-2">{v.etiqueta}</span>
                              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded shrink-0">
                                Stock: {v.stockActual}
                              </span>
                            </button>
                          ))}
                      </div>
                    </>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 sm:col-span-2 lg:col-span-3">
                  <div>
                    <label className="block text-stone-500 font-semibold mb-1">Factura</label>
                    <input
                      type="text"
                      placeholder="FAC-01"
                      value={numeroFacturaCompra}
                      onChange={(e) => setNumeroFacturaCompra(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-2 text-stone-900 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-500 font-semibold mb-1">Cant. *</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={cantidadCompra}
                      onChange={(e) => {
                        if (e.target.value.startsWith('-')) return;
                        setCantidadCompra(e.target.value);
                      }}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-2 text-stone-900 font-bold text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-orange-700 font-semibold mb-1">Costo c/u $ *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={costoCompraUsdt}
                      onChange={(e) => {
                        if (e.target.value.startsWith('-')) return;
                        setCostoCompraUsdt(e.target.value);
                      }}
                      className="w-full bg-amber-50 border border-amber-300 rounded-xl px-2.5 py-2 text-orange-700 font-bold text-right"
                    />
                  </div>
                </div>

                <div className="lg:col-span-2">
                  <button
                    type="submit"
                    className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition"
                  >
                    + Ingresar Producto
                  </button>
                </div>
              </form>
            ) : (
              /* FORMULARIO 1B: COMPRA DE BOLSAS, CAJAS DE CARTÓN, TARJETAS DE AGRADECIMIENTO */
              <form
                onSubmit={handleRegistrarCompraInsumo}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 text-xs items-end bg-amber-50/40 p-3 rounded-xl border border-amber-200"
              >
                <div className="sm:col-span-2 lg:col-span-4">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-stone-700 font-bold">
                      ¿Qué insumo compraste?
                    </label>
                    <button
                      type="button"
                      onClick={() => setCreandoNuevoInsumo(!creandoNuevoInsumo)}
                      className="text-[11px] font-bold text-orange-600 hover:underline flex items-center gap-0.5"
                    >
                      <Plus className="w-3 h-3" />
                      {creandoNuevoInsumo ? 'Elegir existente' : 'Nuevo tipo de insumo'}
                    </button>
                  </div>

                  {creandoNuevoInsumo ? (
                    <input
                      type="text"
                      required
                      minLength={2}
                      placeholder="Ej: Tarjetas de Agradecimiento Doradas"
                      value={nuevoInsumoNombre}
                      onChange={(e) => setNuevoInsumoNombre(e.target.value)}
                      className="w-full bg-white border border-amber-400 rounded-xl px-3 py-2 text-stone-900 font-semibold"
                    />
                  ) : (
                    <select
                      value={insumoSeleccionadoId}
                      onChange={(e) => setInsumoSeleccionadoId(Number(e.target.value))}
                      className="w-full bg-white border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold"
                    >
                      {insumos
                        .filter((ins) => ins.activo !== false)
                        .map((ins) => (
                          <option key={ins.id} value={ins.id}>
                            {ins.nombre} (Stock actual: {ins.stock_actual})
                          </option>
                        ))}
                    </select>
                  )}
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-stone-600 font-semibold mb-1">
                    ¿Dónde lo compraste?
                  </label>
                  <input
                    type="text"
                    list="lista-proveedores-insumos"
                    placeholder="Imprenta / Papelería"
                    value={proveedorInsumoNombre}
                    onChange={(e) => setProveedorInsumoNombre(e.target.value)}
                    className="w-full bg-white border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                  <datalist id="lista-proveedores-insumos">
                    {proveedores
                      .filter(
                        (p) =>
                          p.activo !== false &&
                          (p.tipo === 'INSUMOS_GASTOS' || p.tipo === 'AMBOS')
                      )
                      .map((p) => (
                        <option key={p.id} value={p.nombre_empresa} />
                      ))}
                  </datalist>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:col-span-2 lg:col-span-4">
                  <div>
                    <label className="block text-stone-700 font-bold mb-1">
                      ¿Cuántas? *
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={cantidadInsumo}
                      onChange={(e) => {
                        if (e.target.value.startsWith('-')) return;
                        setCantidadInsumo(e.target.value);
                      }}
                      className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-2 text-stone-900 font-bold text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-orange-700 font-bold mb-1">
                      Total pagado $ *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={costoTotalInsumoUsdt}
                      onChange={(e) => {
                        if (e.target.value.startsWith('-')) return;
                        setCostoTotalInsumoUsdt(e.target.value);
                      }}
                      className="w-full bg-white border border-amber-400 rounded-xl px-2.5 py-2 text-orange-700 font-bold text-right"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-500 font-semibold mb-1">
                      Sale c/u a:
                    </label>
                    <div className="w-full bg-stone-100 border border-stone-200 rounded-xl px-2.5 py-2 text-stone-700 font-mono font-bold text-right">
                      {costoUnitarioInsumoCalculado.toFixed(2)} $
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2 lg:col-span-2">
                  <button
                    type="submit"
                    className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition"
                  >
                    + Sumar Insumos
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Inventario de Insumos de Empaque con botón rápido para reabastecer */}
          <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Boxes className="w-4 h-4 text-orange-500" />
                <h3 className="font-bold text-stone-900 text-xs sm:text-sm">
                  Stock de Bolsas, Cajas y Tarjetas (Empaque)
                </h3>
              </div>
              <span className="text-[11px] text-stone-500 hidden sm:inline">
                Toca «+ Comprar» en cualquiera para cargar nuevas unidades
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {insumos
                .filter((ins) => ins.activo !== false)
                .map((ins) => (
                  <div
                    key={ins.id}
                    className="bg-stone-50 border border-stone-200 rounded-xl p-3 flex flex-col justify-between text-xs gap-2"
                  >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-stone-900 leading-snug">{ins.nombre}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setTipoEntrada('INSUMO');
                        setCreandoNuevoInsumo(false);
                        setInsumoSeleccionadoId(ins.id);
                      }}
                      className="shrink-0 px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-orange-800 font-bold text-[11px] transition"
                    >
                      + Comprar
                    </button>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-stone-200/70">
                    <span className="font-bold text-emerald-700">Stock: {ins.stock_actual} uds</span>
                    {puedeVerCostosReales ? (
                      <span className="font-mono text-stone-600 font-semibold">
                        {ins.costo_unitario_usdt.toFixed(2)} $ c/u
                      </span>
                    ) : (
                      <Lock className="w-3 h-3 text-stone-400" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Historial de Entradas (Tarjetas en móvil, Tabla en desktop) */}
          <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between">
              <h3 className="font-bold text-stone-900 text-xs sm:text-sm">
                Historial de Entradas de Productos e Insumos ({compras.length})
              </h3>
            </div>

            {/* Vista Móvil */}
            <div className="md:hidden divide-y divide-stone-100">
              {compras.map((c) => (
                <div key={c.id} className="p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900">{c.producto_nombre}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold">
                        +{c.cantidad} uds
                      </span>
                      <button
                        type="button"
                        onClick={() => setCompraPdfActiva(c)}
                        className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 font-bold inline-flex items-center gap-1"
                      >
                        <Printer className="w-3 h-3" /> PDF
                      </button>
                    </div>
                  </div>
                  <div className="text-stone-500 flex items-center justify-between">
                    <span>{c.nombre_variante} ({c.sku})</span>
                    {puedeVerCostosReales && (
                      <span className="font-mono font-bold text-orange-600">
                        {c.total_compra_usdt.toFixed(2)} USDT
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-stone-400 flex items-center justify-between">
                    <span>{c.proveedor_nombre}</span>
                    <span>{c.fecha_compra}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Vista Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-stone-50 text-stone-500 text-[11px] uppercase border-b border-stone-200 font-semibold">
                    <th className="py-2.5 px-4">Fecha</th>
                    <th className="py-2.5 px-4">Proveedor</th>
                    <th className="py-2.5 px-4">Artículo (Producto / Insumo)</th>
                    <th className="py-2.5 px-4 text-center">Cantidad</th>
                    {puedeVerCostosReales && (
                      <>
                        <th className="py-2.5 px-4 text-right">Costo Unit.</th>
                        <th className="py-2.5 px-4 text-right">Total Pagado</th>
                      </>
                    )}
                    <th className="py-2.5 px-4 text-right">Comprobante</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {compras.map((c) => (
                    <tr key={c.id} className="hover:bg-amber-50/30">
                      <td className="py-2.5 px-4 whitespace-nowrap text-stone-500">
                        <div className="font-mono font-bold text-stone-800">{c.codigo_compra}</div>
                        <div className="text-[11px]">{c.fecha_compra}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-stone-900">{c.proveedor_nombre}</div>
                        <div className="text-[11px] text-stone-400">{c.numero_factura || 'S/N'}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-bold text-stone-900">{c.producto_nombre}</div>
                        <div className="text-[11px] text-stone-500">
                          {c.sku} • {c.nombre_variante}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-center whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold">
                          +{c.cantidad} uds
                        </span>
                      </td>
                      {puedeVerCostosReales && (
                        <>
                          <td className="py-2.5 px-4 text-right font-mono text-stone-700 whitespace-nowrap">
                            {c.costo_unitario_usdt.toFixed(2)} USDT
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono font-bold text-orange-600 whitespace-nowrap">
                            {c.total_compra_usdt.toFixed(2)} USDT
                          </td>
                        </>
                      )}
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setCompraPdfActiva(c)}
                          className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-[11px] inline-flex items-center gap-1 transition"
                        >
                          <Printer className="w-3.5 h-3.5" /> PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          PESTAÑA 2: GASTOS OPERATIVOS
         ======================================================================= */}
      {pestanaActiva === 'GASTOS' && (
        <div className="space-y-4">
          <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-stone-900 text-sm sm:text-base">
                Registrar Gasto Operativo
              </h2>
              {puedeVerCostosReales && (
                <span className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 px-2.5 py-1 rounded-lg">
                  Total: -{totalGastosUsdt.toFixed(2)} USDT
                </span>
              )}
            </div>

            <form
              onSubmit={handleRegistrarGasto}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 text-xs items-end"
            >
              <div className="lg:col-span-2">
                <label className="block text-stone-500 font-semibold mb-1">Categoría</label>
                <select
                  value={categoriaGasto}
                  onChange={(e) => setCategoriaGasto(e.target.value as CategoriaGasto)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold"
                >
                  <option value="DELIVERY">Delivery</option>
                  <option value="ENVIO_NACIONAL">Envío MRW/Zoom</option>
                  <option value="EMPAQUE_EXTRA">Empaque</option>
                  <option value="SERVICIOS">Servicios</option>
                  <option value="ALQUILER">Alquiler</option>
                  <option value="COMISION_BANCARIA">Comisión</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-stone-500 font-semibold mb-1">Pagado con</label>
                <select
                  value={metodoGastoNombre}
                  onChange={(e) => setMetodoGastoNombre(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold"
                >
                  {metodosPago
                    .filter((m) => m.activo !== false)
                    .map((m) => (
                      <option key={m.id} value={m.nombre}>
                        {m.nombre}
                      </option>
                    ))}
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-stone-500 font-semibold mb-1">Descripción *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="Ej: Delivery motorizado cliente..."
                  value={descGasto}
                  onChange={(e) => setDescGasto(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 sm:col-span-2 lg:col-span-2">
                <div>
                  <label className="block text-stone-500 font-semibold mb-1">Ref.</label>
                  <input
                    type="text"
                    placeholder="8812"
                    value={refGasto}
                    onChange={(e) => setRefGasto(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-2 text-stone-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-orange-700 font-semibold mb-1">Monto $ *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="3.50"
                    value={montoGastoUsdt}
                    onChange={(e) => {
                      if (e.target.value.startsWith('-')) return;
                      setMontoGastoUsdt(e.target.value);
                    }}
                    className="w-full bg-amber-50 border border-amber-300 rounded-xl px-2.5 py-2 text-orange-700 font-bold text-right"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 lg:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition"
                >
                  + Guardar Gasto
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="px-4 py-3 border-b border-stone-100">
              <h3 className="font-bold text-stone-900 text-xs sm:text-sm">
                Historial de Gastos ({gastos.length})
              </h3>
            </div>

            {/* Vista Móvil */}
            <div className="md:hidden divide-y divide-stone-100">
              {gastos.map((g) => (
                <div key={g.id} className="p-3.5 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900">{g.descripcion}</span>
                    <span className="font-mono font-bold text-red-600">
                      -{g.equivalente_real_usdt.toFixed(2)} $
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-stone-500">
                    <span>
                      {g.categoria} • {g.metodo_pago_nombre}
                    </span>
                    <span>{g.fecha_gasto}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Vista Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-stone-50 text-stone-500 text-[11px] uppercase border-b border-stone-200 font-semibold">
                    <th className="py-2.5 px-4">Fecha</th>
                    <th className="py-2.5 px-4">Categoría</th>
                    <th className="py-2.5 px-4">Descripción</th>
                    <th className="py-2.5 px-4">Método</th>
                    <th className="py-2.5 px-4 text-right">Monto Bs</th>
                    <th className="py-2.5 px-4 text-right">Monto USDT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {gastos.map((g) => (
                    <tr key={g.id} className="hover:bg-amber-50/30">
                      <td className="py-2.5 px-4 whitespace-nowrap text-stone-500">
                        {g.fecha_gasto}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-700 font-semibold text-[11px]">
                          {g.categoria}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-stone-900">{g.descripcion}</td>
                      <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap">
                        {g.metodo_pago_nombre}
                      </td>
                      <td className="py-2.5 px-4 text-right text-stone-600 whitespace-nowrap">
                        {g.monto_pagado_ves ? formatearVes(g.monto_pagado_ves) : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-red-600 whitespace-nowrap">
                        -{g.equivalente_real_usdt.toFixed(2)} USDT
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          PESTAÑA 3: BAJAS DE INVENTARIO
         ======================================================================= */}
      {pestanaActiva === 'BAJAS' && (
        <div className="space-y-4">
          <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-stone-900 text-sm sm:text-base">
                Reportar Baja de Inventario
              </h2>
              {puedeVerCostosReales && (
                <span className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 px-2.5 py-1 rounded-lg">
                  Merma: -{totalPerdidaBajasUsdt.toFixed(2)} USDT
                </span>
              )}
            </div>

            <form
              onSubmit={handleRegistrarBaja}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 text-xs items-end"
            >
              <div className="sm:col-span-2 lg:col-span-4 relative">
                <label className="block text-stone-500 font-semibold mb-1">Producto Afectado</label>
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={
                      dropdownBajaAbierto
                        ? busquedaVarBaja
                        : `${varianteSeleccionadaBaja?.etiqueta || ''} (${varianteSeleccionadaBaja?.stockActual ?? 0} disp)`
                    }
                    onFocus={() => {
                      setBusquedaVarBaja('');
                      setDropdownBajaAbierto(true);
                    }}
                    onChange={(e) => {
                      setBusquedaVarBaja(e.target.value);
                      setDropdownBajaAbierto(true);
                    }}
                    placeholder="Buscar producto o SKU..."
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-9 pr-3 py-2 text-stone-900 font-semibold placeholder-stone-400 focus:outline-none focus:border-amber-500 focus:bg-white"
                  />
                </div>

                {dropdownBajaAbierto && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setDropdownBajaAbierto(false)}
                    />
                    <div className="absolute z-20 mt-1 w-full bg-white border border-stone-200 rounded-xl shadow-lg max-h-52 overflow-y-auto divide-y divide-stone-100">
                      {todasVariantes
                        .filter((v) =>
                          v.etiqueta.toLowerCase().includes(busquedaVarBaja.toLowerCase())
                        )
                        .map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setVarianteBajaId(v.id);
                              setDropdownBajaAbierto(false);
                              setBusquedaVarBaja('');
                            }}
                            className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-amber-50 transition ${
                              v.id === varianteBajaId ? 'bg-amber-50 font-bold' : ''
                            }`}
                          >
                            <span className="text-stone-900 truncate pr-2">{v.etiqueta}</span>
                            <span className="text-[11px] font-bold text-orange-700 bg-amber-50 px-2 py-0.5 rounded shrink-0">
                              Disp: {v.stockActual}
                            </span>
                          </button>
                        ))}
                    </div>
                  </>
                )}
              </div>

              <div className="lg:col-span-2">
                <label className="block text-stone-500 font-semibold mb-1">Motivo</label>
                <select
                  value={motivoBaja}
                  onChange={(e) => setMotivoBaja(e.target.value as MotivoBajaInventario)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold"
                >
                  {Object.entries(ETIQUETAS_MOTIVO_BAJA).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-1">
                <label className="block text-stone-500 font-semibold mb-1">
                  Cant. (Máx. {varianteSeleccionadaBaja?.stockActual ?? 0})
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  max={Math.max(1, varianteSeleccionadaBaja?.stockActual || 1)}
                  required
                  value={cantidadBaja}
                  onChange={(e) => {
                    if (e.target.value.startsWith('-')) return;
                    setCantidadBaja(e.target.value);
                  }}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-2 text-red-600 font-bold text-center"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-stone-500 font-semibold mb-1">Explicación *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="Ej: Envase roto o ajuste de conteo"
                  value={obsBaja}
                  onChange={(e) => setObsBaja(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-2">
                <button
                  type="submit"
                  disabled={(varianteSeleccionadaBaja?.stockActual ?? 0) <= 0}
                  className="w-full py-2.5 px-3 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs transition"
                >
                  Registrar Baja
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="px-4 py-3 border-b border-stone-100">
              <h3 className="font-bold text-stone-900 text-xs sm:text-sm">
                Historial de Bajas ({bajasInventario.length})
              </h3>
            </div>

            {/* Vista Móvil */}
            <div className="md:hidden divide-y divide-stone-100">
              {bajasInventario.map((b) => (
                <div key={b.id} className="p-3.5 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900">{b.producto_nombre}</span>
                    <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 font-bold">
                      -{b.cantidad} uds
                    </span>
                  </div>
                  <div className="text-stone-500">
                    {ETIQUETAS_MOTIVO_BAJA[b.motivo]} — «{b.observacion}»
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-stone-400">
                    <span>{b.fecha_baja}</span>
                    {puedeVerCostosReales && (
                      <span className="font-mono font-bold text-red-600">
                        -{b.perdida_total_usdt.toFixed(2)} USDT
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Vista Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-stone-50 text-stone-500 text-[11px] uppercase border-b border-stone-200 font-semibold">
                    <th className="py-2.5 px-4">Fecha</th>
                    <th className="py-2.5 px-4">Producto</th>
                    <th className="py-2.5 px-4">Motivo & Nota</th>
                    <th className="py-2.5 px-4 text-center">Baja</th>
                    {puedeVerCostosReales && <th className="py-2.5 px-4 text-right">Pérdida USDT</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {bajasInventario.map((b) => (
                    <tr key={b.id} className="hover:bg-red-50/20">
                      <td className="py-2.5 px-4 whitespace-nowrap text-stone-500">
                        {b.fecha_baja}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-bold text-stone-900">{b.producto_nombre}</div>
                        <div className="text-[11px] text-stone-500">
                          {b.sku} • {b.nombre_variante}
                        </div>
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="inline-block px-2 py-0.5 rounded bg-red-50 text-red-700 font-semibold text-[11px] mb-0.5">
                          {ETIQUETAS_MOTIVO_BAJA[b.motivo]}
                        </span>
                        <div className="text-stone-500">«{b.observacion}»</div>
                      </td>
                      <td className="py-2.5 px-4 text-center whitespace-nowrap">
                        <span className="font-bold text-red-600">-{b.cantidad} uds</span>
                      </td>
                      {puedeVerCostosReales && (
                        <td className="py-2.5 px-4 text-right font-mono font-bold text-red-600 whitespace-nowrap">
                          -{b.perdida_total_usdt.toFixed(2)} USDT
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <FacturaPdfModal
        documento={compraPdfActiva ? { tipo: 'COMPRA', compra: compraPdfActiva } : null}
        onClose={() => setCompraPdfActiva(null)}
      />
    </div>
  );
};
