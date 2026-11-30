import React, { useState } from 'react';
import {
  Plus,
  Layers,
  Calculator,
  Check,
  X,
  Image as ImageIcon,
  Upload,
  Search,
  Edit3,
  Trash2,
  Power,
  Lock,
  Tag,
  Percent,
  RotateCcw,
} from 'lucide-react';
import { usePanal } from '../context/PanalContext';
import { CampoAtributoCategoria, Producto, VarianteProducto } from '../types/panal';
import {
  formatearUsd,
  formatearVes,
  redondear2,
  sugerirPrecioProtegidoUsd,
} from '../utils/finanzas';
import {
  bloquearSignoNegativo,
  validarDescuentoProducto,
  validarNuevoProducto,
  validarNuevoRubro,
} from '../validations';

export const CatalogoView: React.FC = () => {
  const {
    categorias,
    marcas,
    proveedores,
    productos,
    ventas,
    compras,
    bajasInventario,
    tasaActiva,
    puedeVerCostosReales,
    crearProductoConVariante,
    editarProductoConVariante,
    alternarEstadoVarianteProducto,
    eliminarVarianteProducto,
    aplicarDescuentoVariante,
    quitarDescuentoVariante,
    agregarCategoria,
    actualizarFotoVariante,
  } = usePanal();

  const [catActivaId, setCatActivaId] = useState<number | 'TODAS'>('TODAS');
  const [filtroEstado, setFiltroEstado] = useState<'TODOS' | 'ACTIVOS' | 'INHABILITADOS'>('TODOS');
  const [modalProducto, setModalProducto] = useState(false);
  const [modalCategoria, setModalCategoria] = useState(false);

  // Estado para Edición de Producto / Variante
  const [itemEditando, setItemEditando] = useState<{
    producto: Producto;
    variante: VarianteProducto;
  } | null>(null);

  // Estado para Modal de Aplicar Descuento / Promoción
  const [itemDescuento, setItemDescuento] = useState<{
    producto: Producto;
    variante: VarianteProducto;
  } | null>(null);
  const [tipoDescuento, setTipoDescuento] = useState<'PORCENTAJE' | 'MONTO_USD'>('PORCENTAJE');
  const [valorDescuentoInput, setValorDescuentoInput] = useState<string>('10');
  const [errorDescuento, setErrorDescuento] = useState<string | null>(null);

  const [catFormId, setCatFormId] = useState<number>(categorias[0]?.id || 1);
  const [nombreProd, setNombreProd] = useState('');
  const [marcaProd, setMarcaProd] = useState(
    marcas.find((m) => m.categoria_id === (categorias[0]?.id || 1))?.nombre || 'Lattafa Perfumes'
  );
  const [busquedaMarcaModal, setBusquedaMarcaModal] = useState('');
  const [dropdownMarcaAbierto, setDropdownMarcaAbierto] = useState(false);
  const [proveedorProdId, setProveedorProdId] = useState<number | undefined>(undefined);
  const [proveedorProdNombre, setProveedorProdNombre] = useState('');
  const [busquedaProveedorModal, setBusquedaProveedorModal] = useState('');
  const [dropdownProveedorAbierto, setDropdownProveedorAbierto] = useState(false);
  const [skuProd, setSkuProd] = useState('');
  const [stockProd, setStockProd] = useState('10');
  const [costoUsdt, setCostoUsdt] = useState('15.00');
  const [margenDeseado, setMargenDeseado] = useState('40');
  const [precioUsd, setPrecioUsd] = useState('28.00');
  const [imagenUrlProd, setImagenUrlProd] = useState('');
  const [atributosDinamicos, setAtributosDinamicos] = useState<Record<string, string>>({});

  const [nombreCat, setNombreCat] = useState('');
  const [camposJsonb, setCamposJsonb] = useState<CampoAtributoCategoria[]>([
    { clave: 'presentacion', etiqueta: 'Presentación', tipo: 'text', requerido: true },
  ]);
  const [errorModalProd, setErrorModalProd] = useState<string | null>(null);
  const [errorModalCat, setErrorModalCat] = useState<string | null>(null);

  const categoriaSeleccionadaForm = categorias.find((c) => c.id === catFormId) || categorias[0];

  const manejarSubidaArchivo = (
    e: React.ChangeEvent<HTMLInputElement>,
    callback: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') callback(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const abrirModalNuevoProducto = () => {
    setItemEditando(null);
    const catDefault = categorias.find((c) => c.activo !== false)?.id || categorias[0]?.id || 1;
    setCatFormId(catDefault);
    setNombreProd('');
    setMarcaProd(
      marcas.find((m) => m.activo !== false && m.categoria_id === catDefault)?.nombre || 'Genérico'
    );
    setProveedorProdId(undefined);
    setProveedorProdNombre('');
    setBusquedaProveedorModal('');
    setDropdownProveedorAbierto(false);
    setSkuProd('');
    setStockProd('10');
    setCostoUsdt('15.00');
    setPrecioUsd('28.00');
    setImagenUrlProd('');
    setAtributosDinamicos({});
    setErrorModalProd(null);
    setModalProducto(true);
  };

  const abrirModalEditarProducto = (prod: Producto, v: VarianteProducto) => {
    setItemEditando({ producto: prod, variante: v });
    setCatFormId(prod.categoria_id);
    setNombreProd(prod.nombre);
    setMarcaProd(prod.marca);
    setProveedorProdId(prod.proveedor_id);
    setProveedorProdNombre(prod.proveedor_nombre || '');
    setBusquedaProveedorModal('');
    setDropdownProveedorAbierto(false);
    setSkuProd(v.sku);
    setStockProd(String(v.stock_actual));
    setCostoUsdt(String(v.costo_unitario_usdt));
    // Al editar, mostramos el precio base original (sin el descuento temporal)
    const precioBase = v.precio_base_original_usd || v.precio_nominal_usd;
    setPrecioUsd(String(precioBase));
    setImagenUrlProd(v.imagen_url || prod.imagen_url || '');
    const attrsStr: Record<string, string> = {};
    Object.entries(v.atributos).forEach(([k, val]) => {
      attrsStr[k] = String(val);
    });
    setAtributosDinamicos(attrsStr);
    setErrorModalProd(null);
    setModalProducto(true);
  };

  const abrirModalDescuento = (prod: Producto, v: VarianteProducto) => {
    setItemDescuento({ producto: prod, variante: v });
    setTipoDescuento(v.descuento_tipo || 'PORCENTAJE');
    setValorDescuentoInput(v.descuento_valor ? String(v.descuento_valor) : '10');
    setErrorDescuento(null);
  };

  const aplicarPrecioSugeridoProtegido = () => {
    const costo = Math.max(0.01, parseFloat(costoUsdt) || 0);
    const margen = Math.min(95, Math.max(1, parseFloat(margenDeseado) || 35));
    const { precioProtegidoBcvUsd } = sugerirPrecioProtegidoUsd(
      costo,
      margen,
      tasaActiva.tasa_bcv_ves,
      tasaActiva.tasa_usdt_ves
    );
    setPrecioUsd(String(precioProtegidoBcvUsd));
  };

  const guardarProductoForm = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorModalProd(null);

    const validacion = validarNuevoProducto({
      nombre: nombreProd,
      sku: skuProd,
      marca: marcaProd,
      costoUsdtRaw: costoUsdt,
      stockRaw: stockProd,
      precioUsdRaw: precioUsd,
      productosExistentes: productos,
      varianteEditandoId: itemEditando?.variante.id,
    });

    if (!validacion.valido) {
      setErrorModalProd(validacion.error);
      return;
    }

    const resumenVariante =
      Object.values(atributosDinamicos).filter(Boolean).join(' - ') ||
      itemEditando?.variante.nombre_variante ||
      'Estándar';

    const payload = {
      categoriaId: catFormId,
      nombre: nombreProd.trim(),
      marca: marcaProd.trim() || 'Genérico',
      proveedorId: proveedorProdId,
      proveedorNombre: proveedorProdNombre.trim() || undefined,
      descripcion: itemEditando?.producto.descripcion || '',
      imagenUrl: imagenUrlProd.trim() || undefined,
      admiteApartado: itemEditando ? itemEditando.producto.admite_apartado : true,
      admiteCredito: itemEditando ? itemEditando.producto.admite_credito : true,
      sku: skuProd.trim().toUpperCase(),
      nombreVariante: resumenVariante,
      atributos: atributosDinamicos,
      stockActual: parseInt(stockProd, 10),
      stockMinimo: itemEditando?.variante.stock_minimo || 2,
      costoUnitarioUsdt: parseFloat(costoUsdt),
      precioNominalUsd: parseFloat(precioUsd),
    };

    if (itemEditando) {
      editarProductoConVariante(itemEditando.producto.id, itemEditando.variante.id, payload);
    } else {
      crearProductoConVariante(payload);
    }

    setModalProducto(false);
    setItemEditando(null);
    setNombreProd('');
    setSkuProd('');
    setImagenUrlProd('');
    setAtributosDinamicos({});
    setErrorModalProd(null);
  };

  const guardarDescuentoForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemDescuento) return;
    setErrorDescuento(null);

    const precioBase =
      itemDescuento.variante.precio_base_original_usd || itemDescuento.variante.precio_nominal_usd;

    const validacion = validarDescuentoProducto({
      precioBaseUsd: precioBase,
      tipo: tipoDescuento,
      valorRaw: valorDescuentoInput,
    });

    if (!validacion.valido) {
      setErrorDescuento(validacion.error);
      return;
    }

    aplicarDescuentoVariante(
      itemDescuento.variante.id,
      tipoDescuento,
      parseFloat(valorDescuentoInput)
    );
    setItemDescuento(null);
  };

  const guardarCategoriaJsonb = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorModalCat(null);
    const validacion = validarNuevoRubro(nombreCat, categorias);
    if (!validacion.valido) {
      setErrorModalCat(validacion.error);
      return;
    }
    agregarCategoria({
      nombre: nombreCat.trim(),
      descripcion: '',
      icono: 'Layers',
      esquema_atributos: camposJsonb.filter((c) => c.etiqueta.trim().length > 0),
    });
    setModalCategoria(false);
    setNombreCat('');
    setErrorModalCat(null);
  };

  // Verifica si una variante tiene ventas, compras o bajas asociadas (Integridad Referencial)
  const contarTransaccionesVariante = (v: VarianteProducto) => {
    const numVentas = ventas.filter((ve) =>
      ve.detalles.some((d) => d.variante_id === v.id || d.sku === v.sku)
    ).length;
    const numCompras = compras.filter((c) => c.sku === v.sku).length;
    const numBajas = bajasInventario.filter((b) => b.variante_id === v.id || b.sku === v.sku).length;
    return {
      total: numVentas + numCompras + numBajas,
      numVentas,
      numCompras,
      numBajas,
    };
  };

  const productosFiltrados =
    catActivaId === 'TODAS'
      ? productos
      : productos.filter((p) => p.categoria_id === catActivaId);

  const filasVariantes = productosFiltrados
    .flatMap((prod) => prod.variantes.map((v) => ({ prod, v })))
    .filter(({ v }) => {
      if (filtroEstado === 'ACTIVOS') return v.activo !== false;
      if (filtroEstado === 'INHABILITADOS') return v.activo === false;
      return true;
    });

  return (
    <div className="p-3 sm:p-5 max-w-[1440px] mx-auto w-full space-y-4">
      {/* Cabecera Minimalista + Filtros de Rubro y Estado */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setCatActivaId('TODAS')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                catActivaId === 'TODAS'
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
                  onClick={() => setCatActivaId(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                    catActivaId === cat.id
                      ? 'bg-amber-500 text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {cat.nombre}
                </button>
              ))}
          </div>

          <div className="flex items-center bg-stone-100 p-1 rounded-xl">
            {(
              [
                { id: 'TODOS', label: 'Todos' },
                { id: 'ACTIVOS', label: 'Activos' },
                { id: 'INHABILITADOS', label: 'Inhabilitados' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroEstado(f.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  filtroEstado === f.id
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setModalCategoria(true)}
            className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5 text-amber-600" /> + Rubro
          </button>
          <button
            onClick={abrirModalNuevoProducto}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Nuevo Producto
          </button>
        </div>
      </div>

      {/* Lista de Inventario: Tarjetas en Móvil, Tabla Limpia en Desktop */}
      <div className="bg-white border border-stone-200/90 rounded-2xl overflow-hidden">
        {/* Vista Móvil */}
        <div className="md:hidden divide-y divide-stone-100">
          {filasVariantes.map(({ prod, v }) => {
            const precioVes = redondear2(v.precio_nominal_usd * tasaActiva.tasa_bcv_ves);
            const tieneDescuento = Boolean(
              v.descuento_porcentaje &&
                v.descuento_porcentaje > 0 &&
                v.precio_base_original_usd &&
                v.precio_base_original_usd > v.precio_nominal_usd
            );
            const inhabilitado = v.activo === false;
            const rel = contarTransaccionesVariante(v);

            return (
              <div
                key={v.id}
                className={`p-3.5 space-y-2.5 ${inhabilitado ? 'bg-stone-50/70 opacity-75' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <label className="relative w-14 h-14 rounded-xl border border-stone-200 bg-stone-50 overflow-hidden shrink-0 flex items-center justify-center cursor-pointer">
                    {v.imagen_url || prod.imagen_url ? (
                      <img
                        src={v.imagen_url || prod.imagen_url}
                        alt={prod.nombre}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-stone-400" />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        manejarSubidaArchivo(e, (url) => actualizarFotoVariante(v.id, url))
                      }
                    />
                  </label>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-stone-900 text-base truncate">
                        {prod.nombre}
                      </span>
                      {inhabilitado && (
                        <span className="px-2 py-0.5 rounded bg-stone-200 text-stone-700 text-[10px] font-bold">
                          Inhabilitado
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-stone-500 truncate">
                      {v.sku} • {v.nombre_variante}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="text-xs font-black px-2 py-0.5 rounded-lg bg-stone-100 text-stone-800">
                        Stock: {v.stock_actual}
                      </span>
                      {tieneDescuento && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800">
                          -{v.descuento_porcentaje?.toFixed(0)}% OFERTA
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    {tieneDescuento && v.precio_base_original_usd && (
                      <div className="text-xs text-stone-400 line-through font-semibold">
                        {formatearUsd(v.precio_base_original_usd)}
                      </div>
                    )}
                    <div className="font-black text-stone-900 text-lg">
                      {formatearUsd(v.precio_nominal_usd)}
                    </div>
                    <div className="text-xs text-orange-600 font-bold">
                      {formatearVes(precioVes)}
                    </div>
                    {puedeVerCostosReales && (
                      <div className="text-xs text-stone-500 font-mono font-semibold">
                        Costo: {v.costo_unitario_usdt.toFixed(2)} USDT
                      </div>
                    )}
                  </div>
                </div>

                {/* Acciones Móvil */}
                <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs">
                  <span className="text-stone-400">
                    {rel.total > 0 ? `${rel.total} mov. asociados` : 'Sin movimientos'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => abrirModalDescuento(prod, v)}
                      className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 ${
                        tieneDescuento
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-stone-100 text-stone-700'
                      }`}
                    >
                      <Tag className="w-3.5 h-3.5" />
                      {tieneDescuento ? 'Oferta' : 'Descuento'}
                    </button>

                    <button
                      type="button"
                      onClick={() => abrirModalEditarProducto(prod, v)}
                      className="px-2.5 py-1 rounded-lg bg-stone-100 text-stone-700 font-bold flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Editar
                    </button>

                    <button
                      type="button"
                      onClick={() => alternarEstadoVarianteProducto(v.id)}
                      className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 ${
                        inhabilitado
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      {inhabilitado ? 'Habilitar' : 'Inhabilitar'}
                    </button>

                    {rel.total === 0 ? (
                      <button
                        type="button"
                        onClick={() => eliminarVarianteProducto(v.id)}
                        className="p-1.5 rounded-lg bg-red-50 text-red-600"
                        title="Eliminar producto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <span
                        className="p-1.5 rounded-lg bg-stone-100 text-stone-300 cursor-not-allowed"
                        title="No se puede eliminar porque tiene ventas o movimientos asociados; puedes inhabilitarlo."
                      >
                        <Lock className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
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
                <th className="py-3 px-4">Producto</th>
                <th className="py-3 px-4">Atributos</th>
                <th className="py-3 px-4 text-center">Disponible</th>
                <th className="py-3 px-4 text-center">En Apartado</th>
                <th className="py-3 px-4 text-right">Precio BCV</th>
                {puedeVerCostosReales && (
                  <th className="py-3 px-4 text-right">Costo USDT</th>
                )}
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filasVariantes.map(({ prod, v }) => {
                const precioEnVes = redondear2(v.precio_nominal_usd * tasaActiva.tasa_bcv_ves);
                const tieneDescuento = Boolean(
                  v.descuento_porcentaje &&
                    v.descuento_porcentaje > 0 &&
                    v.precio_base_original_usd &&
                    v.precio_base_original_usd > v.precio_nominal_usd
                );
                const inhabilitado = v.activo === false;
                const rel = contarTransaccionesVariante(v);

                return (
                  <tr
                    key={v.id}
                    className={`hover:bg-stone-50/70 transition ${
                      inhabilitado ? 'bg-stone-50/60 opacity-75' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <label
                          className="relative w-11 h-11 rounded-xl border border-stone-200 bg-stone-50 overflow-hidden shrink-0 flex items-center justify-center cursor-pointer group"
                          title="Cambiar foto"
                        >
                          {v.imagen_url || prod.imagen_url ? (
                            <img
                              src={v.imagen_url || prod.imagen_url}
                              alt={prod.nombre}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="w-4 h-4 text-stone-400" />
                          )}
                          <div className="absolute inset-0 bg-stone-900/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                            <Upload className="w-3.5 h-3.5" />
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              manejarSubidaArchivo(e, (url) => actualizarFotoVariante(v.id, url))
                            }
                          />
                        </label>

                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-stone-900 text-base">
                              {prod.nombre}
                            </span>
                            {inhabilitado && (
                              <span className="px-2 py-0.5 rounded-md bg-stone-200 text-stone-700 text-[10px] font-bold">
                                Inhabilitado
                              </span>
                            )}
                            {tieneDescuento && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black">
                                -{v.descuento_porcentaje?.toFixed(0)}% OFERTA
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-stone-500">
                            {v.sku} • {prod.marca} • {v.nombre_variante}
                            {prod.proveedor_nombre ? ` • Prov: ${prod.proveedor_nombre}` : ''}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        {Object.entries(v.atributos).map(([k, val]) => (
                          <span
                            key={k}
                            className="text-xs bg-stone-100 px-2.5 py-0.5 rounded-md text-stone-700 font-medium"
                          >
                            {val}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-lg font-black text-sm whitespace-nowrap ${
                          v.stock_actual <= v.stock_minimo
                            ? 'bg-red-50 text-red-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {v.stock_actual} uds
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      {v.stock_reservado > 0 ? (
                        <span className="inline-flex items-center px-3 py-1 rounded-lg bg-amber-100 text-amber-800 font-black text-sm whitespace-nowrap">
                          {v.stock_reservado} {v.stock_reservado === 1 ? 'reservada' : 'reservadas'}
                        </span>
                      ) : (
                        <span className="text-stone-300">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {tieneDescuento && v.precio_base_original_usd && (
                        <div className="text-xs text-stone-400 line-through font-semibold">
                          Antes: {formatearUsd(v.precio_base_original_usd)}
                        </div>
                      )}
                      <div
                        className={`font-black text-lg ${
                          tieneDescuento ? 'text-emerald-700' : 'text-stone-900'
                        }`}
                      >
                        {formatearUsd(v.precio_nominal_usd)}
                      </div>
                      <div className="text-xs font-bold text-orange-600">
                        {formatearVes(precioEnVes)}
                      </div>
                    </td>

                    {puedeVerCostosReales && (
                      <td className="py-3.5 px-4 text-right font-mono font-black text-base text-orange-600 whitespace-nowrap">
                        {v.costo_unitario_usdt.toFixed(2)} USDT
                      </td>
                    )}

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {/* Botón Aplicar / Editar Descuento */}
                        <button
                          type="button"
                          onClick={() => abrirModalDescuento(prod, v)}
                          className={`px-2.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 transition border ${
                            tieneDescuento
                              ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                              : 'bg-stone-100 hover:bg-stone-200 text-stone-700 border-stone-200'
                          }`}
                          title="Aplicar descuento por % o por monto en $ BCV"
                        >
                          <Tag className="w-3.5 h-3.5" />
                          <span>{tieneDescuento ? 'Oferta' : 'Descuento'}</span>
                        </button>

                        {/* Botón Editar Producto */}
                        <button
                          type="button"
                          onClick={() => abrirModalEditarProducto(prod, v)}
                          className="px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs flex items-center gap-1 transition"
                          title="Editar datos del producto"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>

                        {/* Botón Inhabilitar / Habilitar */}
                        <button
                          type="button"
                          onClick={() => alternarEstadoVarianteProducto(v.id)}
                          className={`px-2.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 transition border ${
                            inhabilitado
                              ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                          }`}
                          title={
                            inhabilitado
                              ? 'Reactivar producto para que vuelva a aparecer en el POS de Ventas'
                              : 'Inhabilitar producto (se oculta del POS pero conserva sus facturas e historial)'
                          }
                        >
                          <Power className="w-3.5 h-3.5" />
                          <span>{inhabilitado ? 'Habilitar' : 'Inhabilitar'}</span>
                        </button>

                        {/* Botón Eliminar (solo si no tiene ventas ni movimientos) */}
                        {rel.total === 0 ? (
                          <button
                            type="button"
                            onClick={() => eliminarVarianteProducto(v.id)}
                            className="p-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition"
                            title="Eliminar producto (sin transacciones asociadas)"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span
                            className="p-1.5 rounded-xl bg-stone-100 text-stone-300 border border-stone-200 cursor-not-allowed"
                            title={`Protegido por integridad de base de datos: tiene ${rel.numVentas} venta(s), ${rel.numCompras} compra(s) y ${rel.numBajas} baja(s). Solo puede inhabilitarse.`}
                          >
                            <Lock className="w-3.5 h-3.5" />
                          </span>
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

      {/* Modal Aplicar / Quitar Descuento Promocional */}
      {itemDescuento && (() => {
        const v = itemDescuento.variante;
        const prod = itemDescuento.producto;
        const precioBase = v.precio_base_original_usd || v.precio_nominal_usd;
        const valNum = Math.max(0, parseFloat(valorDescuentoInput) || 0);

        let descuentoUsdCalc = 0;
        let pctCalc = 0;
        if (tipoDescuento === 'PORCENTAJE') {
          pctCalc = Math.min(95, valNum);
          descuentoUsdCalc = redondear2(precioBase * (pctCalc / 100));
        } else {
          descuentoUsdCalc = Math.min(precioBase, valNum);
          pctCalc = precioBase > 0 ? redondear2((descuentoUsdCalc / precioBase) * 100) : 0;
        }

        const nuevoPrecioOfertaUsd = redondear2(Math.max(0.01, precioBase - descuentoUsdCalc));
        const nuevoPrecioOfertaVes = redondear2(nuevoPrecioOfertaUsd * tasaActiva.tasa_bcv_ves);
        // Cuántos USDT reales ingresan si el cliente paga el precio de oferta en Bs. a tasa BCV
        const ingresoRealUsdtSiPagaEnBs =
          tasaActiva.tasa_usdt_ves > 0
            ? redondear2(nuevoPrecioOfertaVes / tasaActiva.tasa_usdt_ves)
            : nuevoPrecioOfertaUsd;
        const gananciaRealUsdtEnBs = redondear2(
          ingresoRealUsdtSiPagaEnBs - v.costo_unitario_usdt
        );

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-xs p-4">
            <div className="bg-white border border-stone-200 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div>
                  <h3 className="font-bold text-stone-900 text-base flex items-center gap-1.5">
                    <Tag className="w-4 h-4 text-emerald-600" />
                    Descuento de Producto
                  </h3>
                  <p className="text-xs text-stone-500">
                    {prod.nombre} • {v.sku}
                  </p>
                </div>
                <button
                  onClick={() => setItemDescuento(null)}
                  className="text-stone-400 hover:text-stone-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={guardarDescuentoForm} className="space-y-4 text-xs">
                {/* Selector del Tipo de Descuento */}
                <div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTipoDescuento('PORCENTAJE');
                        setValorDescuentoInput('10');
                        setErrorDescuento(null);
                      }}
                      className={`px-3 py-2.5 rounded-xl font-bold border flex items-center justify-center gap-1.5 transition ${
                        tipoDescuento === 'PORCENTAJE'
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      <Percent className="w-3.5 h-3.5" />
                      Por Porcentaje
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTipoDescuento('MONTO_USD');
                        setValorDescuentoInput(String(redondear2(precioBase * 0.1)));
                        setErrorDescuento(null);
                      }}
                      className={`px-3 py-2.5 rounded-xl font-bold border flex items-center justify-center gap-1.5 transition ${
                        tipoDescuento === 'MONTO_USD'
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      <Tag className="w-3.5 h-3.5" />
                      Monto en Dólares
                    </button>
                  </div>
                </div>

                {/* Botones rápidos de porcentaje si está en modo PORCENTAJE */}
                {tipoDescuento === 'PORCENTAJE' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[5, 10, 15, 20, 25, 30].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => {
                          setValorDescuentoInput(String(pct));
                          setErrorDescuento(null);
                        }}
                        className={`px-2.5 py-1 rounded-lg font-bold text-xs transition ${
                          valorDescuentoInput === String(pct)
                            ? 'bg-amber-500 text-white'
                            : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                        }`}
                      >
                        -{pct}%
                      </button>
                    ))}
                  </div>
                )}

                {/* Input del valor */}
                <div>
                  <label className="block text-stone-600 font-bold mb-1">
                    {tipoDescuento === 'PORCENTAJE'
                      ? 'Porcentaje a descontar *'
                      : 'Monto en Dólares BCV a descontar *'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={valorDescuentoInput}
                    onChange={(e) => {
                      if (bloquearSignoNegativo(e.target.value)) return;
                      setErrorDescuento(null);
                      setValorDescuentoInput(e.target.value);
                    }}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-base font-black text-stone-900"
                  />
                </div>

                {/* Vista Previa Financiera del Descuento */}
                <div className="bg-stone-50 border border-stone-200 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-stone-600">
                    <span>Precio Base:</span>
                    <strong className="font-bold text-stone-900">
                      {formatearUsd(precioBase)} •{' '}
                      {formatearVes(redondear2(precioBase * tasaActiva.tasa_bcv_ves))}
                    </strong>
                  </div>

                  <div className="flex items-center justify-between text-emerald-700 font-bold">
                    <span>Descuento:</span>
                    <span>
                      -{formatearUsd(descuentoUsdCalc)} • -{pctCalc.toFixed(1)}%
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-stone-200 pt-2">
                    <span className="font-black text-stone-900 uppercase">
                      Precio Oferta:
                    </span>
                    <div className="text-right">
                      <div className="text-base font-black text-emerald-700">
                        {formatearUsd(nuevoPrecioOfertaUsd)}
                      </div>
                      <div className="text-[11px] font-bold text-orange-600">
                        {formatearVes(nuevoPrecioOfertaVes)}
                      </div>
                    </div>
                  </div>

                  {/* Alerta de Margen Real en USDT para el Admin */}
                  {puedeVerCostosReales && (
                    <div
                      className={`mt-2 pt-2 border-t border-dashed rounded-lg p-2 text-[11px] ${
                        gananciaRealUsdtEnBs < 0
                          ? 'bg-red-50 border-red-200 text-red-800'
                          : 'bg-amber-50/70 border-amber-200 text-stone-700'
                      }`}
                    >
                      <div className="flex justify-between">
                        <span>Costo reposición:</span>
                        <strong className="font-mono">
                          {v.costo_unitario_usdt.toFixed(2)} USDT
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Ingreso real en Bs:</span>
                        <strong className="font-mono">
                          {ingresoRealUsdtSiPagaEnBs.toFixed(2)} USDT
                        </strong>
                      </div>
                      <div className="flex justify-between font-bold mt-0.5">
                        <span>Margen neto real:</span>
                        <span
                          className={
                            gananciaRealUsdtEnBs < 0 ? 'text-red-700' : 'text-emerald-700'
                          }
                        >
                          {gananciaRealUsdtEnBs >= 0 ? '+' : ''}
                          {gananciaRealUsdtEnBs.toFixed(2)} USDT
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {errorDescuento && (
                  <div className="bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-xs font-bold text-red-700">
                    {errorDescuento}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-2">
                  {v.precio_base_original_usd ? (
                    <button
                      type="button"
                      onClick={() => {
                        quitarDescuentoVariante(v.id);
                        setItemDescuento(null);
                      }}
                      className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-bold flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Quitar Oferta
                    </button>
                  ) : (
                    <div />
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setItemDescuento(null)}
                      className="px-4 py-2 rounded-xl bg-stone-100 text-stone-600 font-semibold"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1"
                    >
                      <Check className="w-4 h-4" /> Aplicar Oferta
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Modal Nuevo / Editar Producto */}
      {modalProducto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-lg w-full p-5 space-y-4 my-8 shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-bold text-stone-900 text-base">
                {itemEditando ? 'Editar Producto' : 'Nuevo Producto'}
              </h3>
              <button
                onClick={() => {
                  setModalProducto(false);
                  setItemEditando(null);
                }}
                className="text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={guardarProductoForm} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-500 font-semibold mb-1">Rubro</label>
                  <select
                    value={catFormId}
                    onChange={(e) => {
                      const nuevoId = Number(e.target.value);
                      setCatFormId(nuevoId);
                      setAtributosDinamicos({});
                      const primeraMarca = marcas.find(
                        (m) =>
                          m.activo !== false &&
                          (m.categoria_id === nuevoId || m.categoria_id === undefined)
                      );
                      setMarcaProd(primeraMarca?.nombre || 'Genérico');
                    }}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold"
                  >
                    {categorias
                      .filter((c) => c.activo !== false)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-stone-500 font-semibold mb-1">Código SKU *</label>
                  <input
                    type="text"
                    required
                    placeholder="PERF-001"
                    value={skuProd}
                    onChange={(e) => setSkuProd(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-500 font-semibold mb-1">Nombre *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Club de Nuit"
                    value={nombreProd}
                    onChange={(e) => setNombreProd(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
                <div className="relative">
                  <label className="block text-stone-500 font-semibold mb-1">Marca *</label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={dropdownMarcaAbierto ? busquedaMarcaModal : marcaProd}
                      onFocus={() => {
                        setBusquedaMarcaModal('');
                        setDropdownMarcaAbierto(true);
                      }}
                      onChange={(e) => {
                        setBusquedaMarcaModal(e.target.value);
                        setDropdownMarcaAbierto(true);
                      }}
                      placeholder="Buscar marca..."
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-8 pr-3 py-2 text-stone-900 font-semibold focus:outline-none focus:border-amber-500 focus:bg-white"
                    />
                  </div>

                  {dropdownMarcaAbierto && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setDropdownMarcaAbierto(false)}
                      />
                      <div className="absolute z-20 mt-1 w-full bg-white border border-stone-200 rounded-xl shadow-lg max-h-44 overflow-y-auto divide-y divide-stone-100">
                        {marcas
                          .filter(
                            (m) =>
                              m.activo !== false &&
                              (m.categoria_id === catFormId || m.categoria_id === undefined) &&
                              m.nombre
                                .toLowerCase()
                                .includes(busquedaMarcaModal.toLowerCase())
                          )
                          .map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setMarcaProd(m.nombre);
                                setDropdownMarcaAbierto(false);
                                setBusquedaMarcaModal('');
                              }}
                              className={`w-full text-left px-3 py-2 text-xs hover:bg-amber-50 transition ${
                                m.nombre === marcaProd
                                  ? 'bg-amber-50 font-bold text-orange-700'
                                  : 'text-stone-800'
                              }`}
                            >
                              {m.nombre}
                            </button>
                          ))}
                        {marcas.filter(
                          (m) =>
                            m.activo !== false &&
                            (m.categoria_id === catFormId || m.categoria_id === undefined) &&
                            m.nombre.toLowerCase().includes(busquedaMarcaModal.toLowerCase())
                        ).length === 0 && (
                          <div className="p-2.5 text-center text-[11px] text-stone-500">
                            No encontrada. Agrégala en Configuración → Marcas.
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Proveedor con barra de búsqueda */}
              <div className="relative">
                <label className="block text-stone-500 font-semibold mb-1">
                  Proveedor (opcional)
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={
                      dropdownProveedorAbierto
                        ? busquedaProveedorModal
                        : proveedorProdNombre || 'Sin proveedor específico'
                    }
                    onFocus={() => {
                      setBusquedaProveedorModal('');
                      setDropdownProveedorAbierto(true);
                    }}
                    onChange={(e) => {
                      setBusquedaProveedorModal(e.target.value);
                      setDropdownProveedorAbierto(true);
                    }}
                    placeholder="Buscar proveedor (ej. Shein, Mayorista...)"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-8 pr-3 py-2 text-stone-900 font-semibold focus:outline-none focus:border-amber-500 focus:bg-white"
                  />
                </div>

                {dropdownProveedorAbierto && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setDropdownProveedorAbierto(false)}
                    />
                    <div className="absolute z-20 mt-1 w-full bg-white border border-stone-200 rounded-xl shadow-lg max-h-44 overflow-y-auto divide-y divide-stone-100">
                      <button
                        type="button"
                        onClick={() => {
                          setProveedorProdId(undefined);
                          setProveedorProdNombre('');
                          setDropdownProveedorAbierto(false);
                          setBusquedaProveedorModal('');
                        }}
                        className={`w-full text-left px-3 py-2 text-xs hover:bg-stone-50 transition ${
                          !proveedorProdId ? 'bg-stone-50 font-bold text-stone-700' : 'text-stone-500'
                        }`}
                      >
                        Sin proveedor específico
                      </button>
                      {proveedores
                        .filter(
                          (pr) =>
                            pr.activo !== false &&
                            (pr.tipo === undefined || pr.tipo === 'MERCANCIA' || pr.tipo === 'AMBOS') &&
                            (pr.nombre_empresa
                              .toLowerCase()
                              .includes(busquedaProveedorModal.toLowerCase()) ||
                              pr.contacto_nombre
                                .toLowerCase()
                                .includes(busquedaProveedorModal.toLowerCase()))
                        )
                        .map((pr) => (
                          <button
                            key={pr.id}
                            type="button"
                            onClick={() => {
                              setProveedorProdId(pr.id);
                              setProveedorProdNombre(pr.nombre_empresa);
                              setDropdownProveedorAbierto(false);
                              setBusquedaProveedorModal('');
                            }}
                            className={`w-full text-left px-3 py-2 text-xs hover:bg-amber-50 transition flex items-center justify-between gap-2 ${
                              pr.id === proveedorProdId
                                ? 'bg-amber-50 font-bold text-orange-700'
                                : 'text-stone-800'
                            }`}
                          >
                            <span className="truncate">{pr.nombre_empresa}</span>
                            {pr.contacto_nombre && (
                              <span className="text-[10px] text-stone-400 shrink-0">
                                {pr.contacto_nombre}
                              </span>
                            )}
                          </button>
                        ))}
                      {proveedores.filter(
                        (pr) =>
                          pr.activo !== false &&
                          (pr.tipo === undefined || pr.tipo === 'MERCANCIA' || pr.tipo === 'AMBOS') &&
                          (pr.nombre_empresa
                            .toLowerCase()
                            .includes(busquedaProveedorModal.toLowerCase()) ||
                            pr.contacto_nombre
                              .toLowerCase()
                              .includes(busquedaProveedorModal.toLowerCase()))
                      ).length === 0 && (
                        <div className="p-2.5 text-center text-[11px] text-stone-500">
                          No encontrado. Agrégalo en Configuración → Proveedores.
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Subir Foto Simple */}
              <div className="flex items-center gap-3 bg-stone-50 border border-stone-200 rounded-xl p-2.5">
                <div className="w-12 h-12 rounded-lg bg-white border border-stone-200 overflow-hidden shrink-0 flex items-center justify-center">
                  {imagenUrlProd ? (
                    <img src={imagenUrlProd} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="w-5 h-5 text-stone-300" />
                  )}
                </div>
                <div className="flex-1 space-y-1">
                  <label className="px-3 py-1.5 rounded-lg bg-amber-500 text-white font-bold text-xs cursor-pointer inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" /> Subir Foto
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => manejarSubidaArchivo(e, setImagenUrlProd)}
                    />
                  </label>
                  <input
                    type="text"
                    placeholder="O pegar URL de imagen..."
                    value={imagenUrlProd.startsWith('data:') ? '' : imagenUrlProd}
                    onChange={(e) => setImagenUrlProd(e.target.value)}
                    className="w-full bg-white border border-stone-200 rounded-lg px-2 py-1 text-[11px]"
                  />
                </div>
              </div>

              {/* Atributos del Rubro */}
              <div className="grid grid-cols-3 gap-2">
                {categoriaSeleccionadaForm?.esquema_atributos.map((campo) => (
                  <div key={campo.clave}>
                    <label className="block text-[11px] text-stone-500 font-semibold mb-1">
                      {campo.etiqueta}
                    </label>
                    {campo.tipo === 'select' && campo.opciones ? (
                      <select
                        required={campo.requerido}
                        value={atributosDinamicos[campo.clave] || ''}
                        onChange={(e) =>
                          setAtributosDinamicos((prev) => ({
                            ...prev,
                            [campo.clave]: e.target.value,
                          }))
                        }
                        className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2 py-1.5 text-stone-900"
                      >
                        <option value="">Elegir...</option>
                        {campo.opciones.map((op) => (
                          <option key={op} value={op}>
                            {op}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={campo.tipo === 'number' ? 'number' : 'text'}
                        required={campo.requerido}
                        value={atributosDinamicos[campo.clave] || ''}
                        onChange={(e) =>
                          setAtributosDinamicos((prev) => ({
                            ...prev,
                            [campo.clave]: e.target.value,
                          }))
                        }
                        className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2 py-1.5 text-stone-900"
                      />
                    )}
                  </div>
                ))}
              </div>

              {/* Costo, Stock y Precio */}
              <div className="grid grid-cols-3 gap-2.5 pt-1">
                <div>
                  <label className="block text-[11px] text-orange-700 font-bold mb-1">
                    Costo (USDT) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={costoUsdt}
                    onChange={(e) => {
                      if (bloquearSignoNegativo(e.target.value)) return;
                      setCostoUsdt(e.target.value);
                    }}
                    className="w-full bg-amber-50 border border-amber-300 rounded-xl px-2.5 py-1.5 text-orange-700 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-stone-500 font-semibold mb-1">
                    {itemEditando ? 'Stock Actual *' : 'Stock Inicial *'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={stockProd}
                    onChange={(e) => {
                      if (bloquearSignoNegativo(e.target.value)) return;
                      setStockProd(e.target.value);
                    }}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-stone-900 font-bold mb-1">
                    Precio Base ($ BCV) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={precioUsd}
                    onChange={(e) => {
                      if (bloquearSignoNegativo(e.target.value)) return;
                      setPrecioUsd(e.target.value);
                    }}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-2.5 py-1.5 text-stone-900 font-black"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between bg-amber-50/70 border border-amber-200 rounded-xl px-3 py-2">
                <span className="text-[11px] text-stone-600 flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5 text-amber-600" />
                  Proteger margen del
                  <input
                    type="number"
                    min="1"
                    max="95"
                    value={margenDeseado}
                    onChange={(e) => {
                      if (bloquearSignoNegativo(e.target.value)) return;
                      setMargenDeseado(e.target.value);
                    }}
                    className="w-12 bg-white border border-amber-300 rounded px-1 py-0.5 text-center font-bold"
                  />
                  % en Bs
                </span>
                <button
                  type="button"
                  onClick={aplicarPrecioSugeridoProtegido}
                  className="text-xs font-bold text-amber-700 hover:underline"
                >
                  Calcular $ BCV
                </button>
              </div>

              {errorModalProd && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-xs font-bold text-red-700">
                  {errorModalProd}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setModalProducto(false);
                    setItemEditando(null);
                    setErrorModalProd(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-stone-100 text-stone-600 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold flex items-center gap-1"
                >
                  <Check className="w-4 h-4" />
                  {itemEditando ? 'Guardar Cambios' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Nuevo Rubro */}
      {modalCategoria && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-bold text-stone-900 text-base">Nuevo Rubro</h3>
              <button
                onClick={() => {
                  setModalCategoria(false);
                  setErrorModalCat(null);
                }}
                className="text-stone-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={guardarCategoriaJsonb} className="space-y-3 text-xs">
              <div>
                <label className="block text-stone-500 font-semibold mb-1">Nombre del Rubro *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  placeholder="Ej: Calzado / Cosméticos"
                  value={nombreCat}
                  onChange={(e) => {
                    setErrorModalCat(null);
                    setNombreCat(e.target.value);
                  }}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="font-semibold text-stone-600">Campos del rubro:</span>
                  <button
                    type="button"
                    onClick={() =>
                      setCamposJsonb((prev) => [
                        ...prev,
                        { clave: `c_${prev.length}`, etiqueta: '', tipo: 'text', requerido: false },
                      ])
                    }
                    className="text-amber-600 font-bold"
                  >
                    + Añadir campo
                  </button>
                </div>
                {camposJsonb.map((c, idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={c.etiqueta}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCamposJsonb((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                etiqueta: val,
                                clave: val.toLowerCase().replace(/\s+/g, '_'),
                              }
                            : item
                        )
                      );
                    }}
                    placeholder="Ej: Talla, Sabor, Capacidad..."
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5 text-stone-900"
                  />
                ))}
              </div>

              {errorModalCat && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-xs font-bold text-red-700">
                  {errorModalCat}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setModalCategoria(false);
                    setErrorModalCat(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-stone-100 text-stone-600 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-500 text-white font-bold"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
