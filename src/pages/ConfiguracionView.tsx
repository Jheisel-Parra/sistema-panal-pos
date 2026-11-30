import React, { useState } from 'react';
import {
  Settings,
  Tags,
  Boxes,
  CreditCard,
  Truck,
  Trash2,
  CheckCircle2,
  XCircle,
  Lock,
  Sparkles,
  Shirt,
  Utensils,
  Smartphone,
  Palette,
  Home,
  Package,
  Bookmark,
  Search,
  DatabaseBackup,
  Download,
  Upload,
} from 'lucide-react';
import { usePanal } from '../context/PanalContext';
import { CampoAtributoCategoria, MonedaMetodoPago, TipoProveedor } from '../types/panal';
import {
  validarNuevaMarca,
  validarNuevoMetodoPago,
  validarNuevoProveedor,
  validarNuevoRubro,
  validarNuevoTipoInsumo,
} from '../validations';

type PestanaConfig = 'RUBROS' | 'MARCAS' | 'INSUMOS' | 'PAGOS' | 'PROVEEDORES' | 'RESPALDO';

const ICONOS_DISPONIBLES: {
  id: string;
  etiqueta: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'Sparkles', etiqueta: 'Perfumería / Belleza', Icon: Sparkles },
  { id: 'Shirt', etiqueta: 'Ropa / Calzado', Icon: Shirt },
  { id: 'Croissant', etiqueta: 'Panadería / Alimentos', Icon: Utensils },
  { id: 'Smartphone', etiqueta: 'Electrónica / Accesorios', Icon: Smartphone },
  { id: 'Palette', etiqueta: 'Maquillaje / Cuidado', Icon: Palette },
  { id: 'Home', etiqueta: 'Hogar / Regalos', Icon: Home },
  { id: 'Package', etiqueta: 'General / Otros', Icon: Package },
];

export const ConfiguracionView: React.FC = () => {
  const {
    categorias,
    marcas,
    productos,
    insumos,
    metodosPago,
    proveedores,
    ventas,
    compras,
    gastos,
    agregarCategoria,
    alternarEstadoCategoria,
    eliminarCategoria,
    agregarMarca,
    alternarEstadoMarca,
    eliminarMarca,
    crearInsumo,
    alternarEstadoInsumo,
    eliminarInsumo,
    agregarMetodoPago,
    alternarEstadoMetodoPago,
    eliminarMetodoPago,
    agregarProveedor,
    alternarEstadoProveedor,
    eliminarProveedor,
    exportarRespaldoJson,
    restaurarRespaldoJson,
  } = usePanal();

  const [pestana, setPestana] = useState<PestanaConfig>('RUBROS');
  const [errorConfig, setErrorConfig] = useState<string | null>(null);
  const [mensajeRespaldo, setMensajeRespaldo] = useState<{
    tipo: 'ok' | 'error';
    texto: string;
  } | null>(null);

  // =========================================================================
  // 1. ESTADO: NUEVO RUBRO / CATEGORÍA
  // =========================================================================
  const [nombreRubro, setNombreRubro] = useState('');
  const [descRubro, setDescRubro] = useState('');
  const [iconoRubro, setIconoRubro] = useState('Croissant');
  const [mostrarCaracteristicas, setMostrarCaracteristicas] = useState(false);
  const [nuevaCaracteristica, setNuevaCaracteristica] = useState('');
  const [caracteristicasRubro, setCaracteristicasRubro] = useState<string[]>([]);

  const handleAgregarCaracteristicaLista = () => {
    const limpia = nuevaCaracteristica.trim();
    if (!limpia || caracteristicasRubro.includes(limpia)) return;
    setCaracteristicasRubro((prev) => [...prev, limpia]);
    setNuevaCaracteristica('');
  };

  const handleCrearRubro = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorConfig(null);
    const validacion = validarNuevoRubro(nombreRubro, categorias);
    if (!validacion.valido) {
      setErrorConfig(validacion.error);
      return;
    }

    const limpio = nombreRubro.trim();
    const esquema: CampoAtributoCategoria[] = caracteristicasRubro.map((etiqueta) => ({
      clave: etiqueta
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '_'),
      etiqueta,
      tipo: 'text',
      requerido: false,
    }));

    agregarCategoria({
      nombre: limpio,
      descripcion: descRubro.trim() || `Productos de ${limpio}`,
      icono: iconoRubro,
      esquema_atributos: esquema,
      activo: true,
    });

    setNombreRubro('');
    setDescRubro('');
    setCaracteristicasRubro([]);
    setMostrarCaracteristicas(false);
  };

  // =========================================================================
  // 1B. ESTADO: NUEVA MARCA POR RUBRO
  // =========================================================================
  const [nombreMarca, setNombreMarca] = useState('');
  const [categoriaMarcaId, setCategoriaMarcaId] = useState<string>(
    String(categorias[0]?.id || 1)
  );
  const [filtroRubroMarca, setFiltroRubroMarca] = useState<string>('TODAS');
  const [busquedaMarcaConfig, setBusquedaMarcaConfig] = useState<string>('');

  const handleCrearMarca = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorConfig(null);
    const validacion = validarNuevaMarca(nombreMarca, marcas);
    if (!validacion.valido) {
      setErrorConfig(validacion.error);
      return;
    }

    agregarMarca({
      nombre: nombreMarca.trim(),
      categoria_id: categoriaMarcaId === 'GENERAL' ? undefined : Number(categoriaMarcaId),
      activo: true,
    });

    setNombreMarca('');
  };

  // =========================================================================
  // 2. ESTADO: NUEVO TIPO DE INSUMO
  // =========================================================================
  const [nombreInsumo, setNombreInsumo] = useState('');
  const [unidadInsumo, setUnidadInsumo] = useState('UNIDAD');
  const [stockInicialInsumo, setStockInicialInsumo] = useState('50');
  const [costoInsumoUsdt, setCostoInsumoUsdt] = useState('0.25');

  const handleCrearTipoInsumo = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorConfig(null);
    const validacion = validarNuevoTipoInsumo({
      nombre: nombreInsumo,
      stockInicialRaw: stockInicialInsumo,
      costoUsdtRaw: costoInsumoUsdt,
      insumosExistentes: insumos,
    });
    if (!validacion.valido) {
      setErrorConfig(validacion.error);
      return;
    }

    const limpio = nombreInsumo.trim();
    const prefijo = limpio
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
    const codigoAuto = `INS-${prefijo || 'EMP'}-${Math.floor(10 + Math.random() * 89)}`;

    crearInsumo(
      limpio,
      codigoAuto,
      parseInt(stockInicialInsumo, 10),
      parseFloat(costoInsumoUsdt),
      unidadInsumo
    );

    setNombreInsumo('');
    setStockInicialInsumo('50');
    setCostoInsumoUsdt('0.25');
  };

  // =========================================================================
  // 3. ESTADO: NUEVO MÉTODO DE PAGO / MONEDA
  // =========================================================================
  const [nombreMetodo, setNombreMetodo] = useState('');
  const [monedaMetodo, setMonedaMetodo] = useState<MonedaMetodoPago>('VES');
  const [codigoMonedaExtra, setCodigoMonedaExtra] = useState('EUR');
  const [tasaMonedaExtra, setTasaMonedaExtra] = useState('1.00');
  const [pideReferencia, setPideReferencia] = useState(true);

  const handleCrearMetodoPago = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorConfig(null);
    const validacion = validarNuevoMetodoPago({
      nombre: nombreMetodo,
      moneda: monedaMetodo,
      codigoMonedaExtra,
      tasaMonedaExtraRaw: tasaMonedaExtra,
      metodosExistentes: metodosPago,
    });
    if (!validacion.valido) {
      setErrorConfig(validacion.error);
      return;
    }

    const limpio = nombreMetodo.trim();
    const nombreFinal =
      monedaMetodo === 'OTRA' && codigoMonedaExtra.trim()
        ? `${limpio} (${codigoMonedaExtra.trim().toUpperCase()})`
        : limpio;

    agregarMetodoPago({
      nombre: nombreFinal,
      moneda: monedaMetodo,
      codigo_moneda_personalizada:
        monedaMetodo === 'OTRA' ? codigoMonedaExtra.trim().toUpperCase() : undefined,
      tasa_respecto_usd:
        monedaMetodo === 'OTRA' ? Math.max(0.0001, parseFloat(tasaMonedaExtra) || 1) : undefined,
      requiere_referencia: pideReferencia,
      comision_porcentaje: 0,
      activo: true,
    });

    setNombreMetodo('');
  };

  // =========================================================================
  // 4. ESTADO: NUEVO PROVEEDOR COMERCIAL
  // =========================================================================
  const [nombreProveedor, setNombreProveedor] = useState('');
  const [rifProveedor, setRifProveedor] = useState('');
  const [contactoProveedor, setContactoProveedor] = useState('');
  const [telefonoProveedor, setTelefonoProveedor] = useState('');
  const [tipoProveedor, setTipoProveedor] = useState<TipoProveedor>('MERCANCIA');
  const [filtroTipoProveedor, setFiltroTipoProveedor] = useState<'TODOS' | TipoProveedor>('TODOS');

  const handleCrearProveedor = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorConfig(null);
    const validacion = validarNuevoProveedor(nombreProveedor, proveedores);
    if (!validacion.valido) {
      setErrorConfig(validacion.error);
      return;
    }

    agregarProveedor({
      nombre_empresa: nombreProveedor.trim(),
      rif_cedula: rifProveedor.trim() || 'J-00000000-0',
      contacto_nombre: contactoProveedor.trim() || 'Ventas',
      telefono: telefonoProveedor.trim() || 'S/N',
      tipo: tipoProveedor,
      activo: true,
    });

    setNombreProveedor('');
    setRifProveedor('');
    setContactoProveedor('');
    setTelefonoProveedor('');
    setTipoProveedor('MERCANCIA');
  };

  const renderizarIconoRubro = (iconoId: string) => {
    const encontrado = ICONOS_DISPONIBLES.find((i) => i.id === iconoId);
    const IconoComponente = encontrado?.Icon || Package;
    return <IconoComponente className="w-4 h-4 text-stone-700" />;
  };

  return (
    <div className="p-3 sm:p-5 max-w-[1440px] mx-auto w-full space-y-4">
      {/* Cabecera Minimalista */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-orange-500" />
            Configuración y Ajustes del Negocio
          </h1>
          <p className="text-xs text-stone-500">
            Los elementos vinculados a ventas o compras quedan protegidos contra borrado y solo pueden inhabilitarse.
          </p>
        </div>
      </div>

      {/* 6 Pestañas Superiores */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 bg-white border border-stone-200 rounded-2xl p-1.5 shadow-2xs">
        <button
          type="button"
          onClick={() => {
            setErrorConfig(null);
            setPestana('RUBROS');
          }}
          className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            pestana === 'RUBROS'
              ? 'bg-amber-500 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <span className="flex items-center gap-1.5 truncate">
            <Tags className="w-4 h-4 shrink-0" />
            <span className="truncate">Rubros</span>
          </span>
          <span
            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
              pestana === 'RUBROS'
                ? 'bg-white text-orange-600'
                : 'bg-stone-100 text-stone-600'
            }`}
          >
            {categorias.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setErrorConfig(null);
            setPestana('MARCAS');
          }}
          className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            pestana === 'MARCAS'
              ? 'bg-amber-500 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <span className="flex items-center gap-1.5 truncate">
            <Bookmark className="w-4 h-4 shrink-0" />
            <span className="truncate">Marcas</span>
          </span>
          <span
            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
              pestana === 'MARCAS'
                ? 'bg-white text-orange-600'
                : 'bg-stone-100 text-stone-600'
            }`}
          >
            {marcas.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setErrorConfig(null);
            setPestana('INSUMOS');
          }}
          className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            pestana === 'INSUMOS'
              ? 'bg-amber-500 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <span className="flex items-center gap-1.5 truncate">
            <Boxes className="w-4 h-4 shrink-0" />
            <span className="truncate">Insumos</span>
          </span>
          <span
            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
              pestana === 'INSUMOS'
                ? 'bg-white text-orange-600'
                : 'bg-stone-100 text-stone-600'
            }`}
          >
            {insumos.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setErrorConfig(null);
            setPestana('PAGOS');
          }}
          className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            pestana === 'PAGOS'
              ? 'bg-amber-500 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <span className="flex items-center gap-1.5 truncate">
            <CreditCard className="w-4 h-4 shrink-0" />
            <span className="truncate">Pagos y Monedas</span>
          </span>
          <span
            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
              pestana === 'PAGOS'
                ? 'bg-white text-orange-600'
                : 'bg-stone-100 text-stone-600'
            }`}
          >
            {metodosPago.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setErrorConfig(null);
            setPestana('PROVEEDORES');
          }}
          className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            pestana === 'PROVEEDORES'
              ? 'bg-amber-500 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <span className="flex items-center gap-1.5 truncate">
            <Truck className="w-4 h-4 shrink-0" />
            <span className="truncate">Proveedores</span>
          </span>
          <span
            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
              pestana === 'PROVEEDORES'
                ? 'bg-white text-orange-600'
                : 'bg-stone-100 text-stone-600'
            }`}
          >
            {proveedores.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setErrorConfig(null);
            setMensajeRespaldo(null);
            setPestana('RESPALDO');
          }}
          className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            pestana === 'RESPALDO'
              ? 'bg-amber-500 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <span className="flex items-center gap-1.5 truncate">
            <DatabaseBackup className="w-4 h-4 shrink-0" />
            <span className="truncate">Respaldo DB</span>
          </span>
        </button>
      </div>

      {errorConfig && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-xs font-bold text-red-700 flex items-center justify-between">
          <span>{errorConfig}</span>
          <button
            type="button"
            onClick={() => setErrorConfig(null)}
            className="text-red-500 hover:text-red-800"
          >
            ✕
          </button>
        </div>
      )}

      {/* =====================================================================
          PESTAÑA 1: RUBROS / CATEGORÍAS DE PRODUCTOS
         ===================================================================== */}
      {pestana === 'RUBROS' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCrearRubro}
            className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3.5 shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-stone-900 text-sm sm:text-base">
                Crear Nuevo Rubro o Categoría
              </h2>
              <button
                type="button"
                onClick={() => setMostrarCaracteristicas(!mostrarCaracteristicas)}
                className="text-xs font-bold text-orange-600 hover:underline"
              >
                {mostrarCaracteristicas
                  ? 'Ocultar características opcionales'
                  : '+ Agregar características (ej. Talla, Sabor, Peso)'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs items-end">
              <div className="sm:col-span-4">
                <label className="block text-stone-600 font-semibold mb-1">
                  Nombre del Rubro *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Panadería, Calzado, Electrónica..."
                  value={nombreRubro}
                  onChange={(e) => setNombreRubro(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold focus:outline-none focus:border-amber-500 focus:bg-white"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-stone-600 font-semibold mb-1">Ícono</label>
                <select
                  value={iconoRubro}
                  onChange={(e) => setIconoRubro(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold"
                >
                  {ICONOS_DISPONIBLES.map((ic) => (
                    <option key={ic.id} value={ic.id}>
                      {ic.etiqueta}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <label className="block text-stone-600 font-semibold mb-1">
                  Descripción corta (Opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ej: Panes frescos, dulces y tortas"
                  value={descRubro}
                  onChange={(e) => setDescRubro(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition"
                >
                  + Crear Rubro
                </button>
              </div>
            </div>

            {mostrarCaracteristicas && (
              <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-3 space-y-2.5 text-xs">
                <div className="text-stone-700 font-semibold">
                  ¿Qué características especiales tienen los productos de este rubro? (Opcional)
                </div>
                <div className="flex gap-2 max-w-md">
                  <input
                    type="text"
                    placeholder="Ej: Sabor, Peso, Talla, Voltaje..."
                    value={nuevaCaracteristica}
                    onChange={(e) => setNuevaCaracteristica(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAgregarCaracteristicaLista();
                      }
                    }}
                    className="flex-1 bg-white border border-stone-200 rounded-xl px-3 py-1.5 text-stone-900"
                  />
                  <button
                    type="button"
                    onClick={handleAgregarCaracteristicaLista}
                    className="px-3 py-1.5 rounded-xl bg-stone-800 text-white font-bold text-xs"
                  >
                    Añadir
                  </button>
                </div>

                {caracteristicasRubro.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {caracteristicasRubro.map((c) => (
                      <span
                        key={c}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-orange-800 font-bold text-xs"
                      >
                        {c}
                        <button
                          type="button"
                          onClick={() =>
                            setCaracteristicasRubro((prev) => prev.filter((item) => item !== c))
                          }
                          className="text-stone-400 hover:text-red-600"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </form>

          {/* Lista de Rubros Registrados */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {categorias.map((cat) => {
              const cantProductos = productos.filter((p) => p.categoria_id === cat.id).length;
              const estaCasado = cantProductos > 0;
              const esActivo = cat.activo !== false;

              return (
                <div
                  key={cat.id}
                  className={`bg-white border rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-2xs ${
                    esActivo ? 'border-stone-200' : 'border-stone-200 opacity-60'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center shrink-0">
                          {renderizarIconoRubro(cat.icono)}
                        </div>
                        <div>
                          <h3 className="font-bold text-stone-900 text-sm">{cat.nombre}</h3>
                          <span className="text-[11px] text-stone-500">
                            {cantProductos} producto(s) asociados
                          </span>
                        </div>
                      </div>

                      {estaCasado ? (
                        <span
                          title="Protegido: tiene productos o ventas asociadas y no se puede eliminar, solo inhabilitar."
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-stone-100 text-stone-500 text-[10px] font-bold shrink-0"
                        >
                          <Lock className="w-3 h-3" /> Protegido
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => eliminarCategoria(cat.id)}
                          title="Eliminar rubro sin registros"
                          className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    {cat.descripcion && (
                      <p className="text-xs text-stone-500">{cat.descripcion}</p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => alternarEstadoCategoria(cat.id)}
                      className={`inline-flex items-center gap-1 font-bold text-xs px-2.5 py-1 rounded-lg transition ${
                        esActivo
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-stone-100 text-stone-500 hover:bg-stone-200'
                      }`}
                    >
                      {esActivo ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Activo
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" /> Inhabilitado
                        </>
                      )}
                    </button>

                    {cat.esquema_atributos.length > 0 && (
                      <div className="flex flex-wrap gap-1 justify-end">
                        {cat.esquema_atributos.slice(0, 2).map((attr) => (
                          <span
                            key={attr.clave}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-orange-700 font-semibold"
                          >
                            {attr.etiqueta}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          PESTAÑA 1B: MARCAS POR RUBRO
         ===================================================================== */}
      {pestana === 'MARCAS' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCrearMarca}
            className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3 shadow-2xs"
          >
            <h2 className="font-bold text-stone-900 text-sm sm:text-base">
              Registrar Nueva Marca
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs items-end">
              <div className="sm:col-span-5">
                <label className="block text-stone-600 font-semibold mb-1">
                  Nombre de la Marca *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Lattafa, Zara, Apple, Bimbo..."
                  value={nombreMarca}
                  onChange={(e) => setNombreMarca(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold focus:outline-none focus:border-amber-500 focus:bg-white"
                />
              </div>

              <div className="sm:col-span-5">
                <label className="block text-stone-600 font-semibold mb-1">
                  Rubro al que pertenece *
                </label>
                <select
                  value={categoriaMarcaId}
                  onChange={(e) => setCategoriaMarcaId(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold"
                >
                  {categorias.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.nombre}
                    </option>
                  ))}
                  <option value="GENERAL">Todos los Rubros / Marca General</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition"
                >
                  + Agregar Marca
                </button>
              </div>
            </div>
          </form>

          {/* Barra de filtro por Rubro y Búsqueda de Marca */}
          <div className="bg-white border border-stone-200 rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <button
                type="button"
                onClick={() => setFiltroRubroMarca('TODAS')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  filtroRubroMarca === 'TODAS'
                    ? 'bg-amber-500 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                Todas
              </button>
              {categorias.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFiltroRubroMarca(String(c.id))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                    filtroRubroMarca === String(c.id)
                      ? 'bg-amber-500 text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {c.nombre}
                </button>
              ))}
            </div>

            <div className="relative sm:w-64">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar marca..."
                value={busquedaMarcaConfig}
                onChange={(e) => setBusquedaMarcaConfig(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-stone-900 focus:outline-none focus:border-amber-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Lista de Marcas Registradas */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {marcas
              .filter((m) => {
                if (
                  filtroRubroMarca !== 'TODAS' &&
                  m.categoria_id !== undefined &&
                  String(m.categoria_id) !== filtroRubroMarca
                ) {
                  return false;
                }
                if (
                  busquedaMarcaConfig.trim() &&
                  !m.nombre.toLowerCase().includes(busquedaMarcaConfig.toLowerCase())
                ) {
                  return false;
                }
                return true;
              })
              .map((m) => {
                const cantProductosMarca = productos.filter(
                  (p) => p.marca.toLowerCase() === m.nombre.toLowerCase()
                ).length;
                const estaCasada = cantProductosMarca > 0;
                const esActiva = m.activo !== false;
                const catObj = categorias.find((c) => c.id === m.categoria_id);

                return (
                  <div
                    key={m.id}
                    className={`bg-white border rounded-2xl p-4 flex flex-col justify-between gap-2.5 shadow-2xs text-xs ${
                      esActiva ? 'border-stone-200' : 'border-stone-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-orange-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          {catObj ? catObj.nombre : 'Todos los rubros'}
                        </span>
                        <h3 className="font-bold text-stone-900 text-sm mt-1.5">{m.nombre}</h3>
                        <span className="text-[11px] text-stone-500">
                          {cantProductosMarca} producto(s) asociados
                        </span>
                      </div>

                      {estaCasada ? (
                        <span
                          title="Protegida: tiene productos registrados y solo puede inhabilitarse."
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-stone-100 text-stone-500 text-[10px] font-bold shrink-0"
                        >
                          <Lock className="w-3 h-3" /> Protegida
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => eliminarMarca(m.id)}
                          title="Eliminar marca sin productos"
                          className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => alternarEstadoMarca(m.id)}
                        className={`inline-flex items-center gap-1 font-bold text-xs px-2.5 py-1 rounded-lg transition ${
                          esActiva
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-stone-100 text-stone-500 hover:bg-stone-200'
                        }`}
                      >
                        {esActiva ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Activa
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5" /> Inhabilitada
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* =====================================================================
          PESTAÑA 2: TIPOS DE INSUMOS Y EMPAQUES
         ===================================================================== */}
      {pestana === 'INSUMOS' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCrearTipoInsumo}
            className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3 shadow-2xs"
          >
            <h2 className="font-bold text-stone-900 text-sm sm:text-base">
              Agregar Nuevo Tipo de Insumo o Empaque
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 text-xs items-end">
              <div className="sm:col-span-2 lg:col-span-5">
                <label className="block text-stone-600 font-semibold mb-1">
                  Nombre del Insumo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Bolsa de Papel Panadería, Vaso Térmico, Etiqueta..."
                  value={nombreInsumo}
                  onChange={(e) => setNombreInsumo(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold focus:outline-none focus:border-amber-500 focus:bg-white"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-stone-600 font-semibold mb-1">Unidad</label>
                <select
                  value={unidadInsumo}
                  onChange={(e) => setUnidadInsumo(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold"
                >
                  <option value="UNIDAD">Unidad (c/u)</option>
                  <option value="PAQUETE">Paquete</option>
                  <option value="CAJA">Caja</option>
                  <option value="ROLLO">Rollo / Metro</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2 lg:col-span-3">
                <div>
                  <label className="block text-stone-600 font-semibold mb-1">Stock Inicial</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={stockInicialInsumo}
                    onChange={(e) => setStockInicialInsumo(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-2 text-stone-900 font-bold text-center"
                  />
                </div>
                <div>
                  <label className="block text-orange-700 font-semibold mb-1">Costo c/u $</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={costoInsumoUsdt}
                    onChange={(e) => setCostoInsumoUsdt(e.target.value)}
                    className="w-full bg-amber-50 border border-amber-300 rounded-xl px-2.5 py-2 text-orange-700 font-bold text-right"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 lg:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition"
                >
                  + Crear Insumo
                </button>
              </div>
            </div>
          </form>

          {/* Lista de Insumos Registrados */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {insumos.map((ins) => {
              const usadoEnVenta = ventas.some((v) =>
                v.insumos_utilizados.some((iu) => iu.insumo_id === ins.id)
              );
              const usadoEnCompra = compras.some((c) => c.sku === ins.codigo);
              const estaCasado = usadoEnVenta || usadoEnCompra;
              const esActivo = ins.activo !== false;

              return (
                <div
                  key={ins.id}
                  className={`bg-white border rounded-2xl p-4 flex flex-col justify-between gap-2.5 shadow-2xs text-xs ${
                    esActivo ? 'border-stone-200' : 'border-stone-200 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] font-bold text-orange-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        {ins.codigo}
                      </span>
                      <h3 className="font-bold text-stone-900 text-sm mt-1.5">{ins.nombre}</h3>
                    </div>

                    {estaCasado ? (
                      <span
                        title="Protegido: este insumo ya tiene ventas o entradas registradas y solo puede inhabilitarse."
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-stone-100 text-stone-500 text-[10px] font-bold shrink-0"
                      >
                        <Lock className="w-3 h-3" /> Protegido
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => eliminarInsumo(ins.id)}
                        title="Eliminar insumo sin movimientos"
                        className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="font-bold text-emerald-700">
                      Stock: {ins.stock_actual} ({ins.unidad_medida})
                    </span>
                    <span className="font-mono font-bold text-stone-700">
                      {ins.costo_unitario_usdt.toFixed(2)} $ c/u
                    </span>
                  </div>

                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => alternarEstadoInsumo(ins.id)}
                      className={`inline-flex items-center gap-1 font-bold text-xs px-2.5 py-1 rounded-lg transition ${
                        esActivo
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-stone-100 text-stone-500 hover:bg-stone-200'
                      }`}
                    >
                      {esActivo ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Activo
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" /> Inhabilitado
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          PESTAÑA 3: MÉTODOS DE PAGO Y MONEDAS
         ===================================================================== */}
      {pestana === 'PAGOS' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCrearMetodoPago}
            className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3 shadow-2xs"
          >
            <h2 className="font-bold text-stone-900 text-sm sm:text-base">
              Agregar Método de Pago o Nueva Moneda
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 text-xs items-end">
              <div className="lg:col-span-4">
                <label className="block text-stone-600 font-semibold mb-1">
                  Nombre del Método de Pago *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Cashea, PayPal, Euros Efectivo, Pesos..."
                  value={nombreMetodo}
                  onChange={(e) => setNombreMetodo(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold focus:outline-none focus:border-amber-500 focus:bg-white"
                />
              </div>

              <div className="lg:col-span-3">
                <label className="block text-stone-600 font-semibold mb-1">
                  Moneda en que opera *
                </label>
                <select
                  value={monedaMetodo}
                  onChange={(e) => setMonedaMetodo(e.target.value as MonedaMetodoPago)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold"
                >
                  <option value="VES">Bolívares (Bs — Calcula a Tasa BCV)</option>
                  <option value="USD">Dólares ($ — Efectivo / Zelle / Banesco PA)</option>
                  <option value="USDT">USDT / Cripto (1:1 Reposición)</option>
                  <option value="OTRA">Otra Moneda Nueva (Ej. EUR, COP, BRL)</option>
                </select>
              </div>

              {monedaMetodo === 'OTRA' && (
                <div className="grid grid-cols-2 gap-2 sm:col-span-2 lg:col-span-2">
                  <div>
                    <label className="block text-orange-700 font-semibold mb-1">Sigla</label>
                    <input
                      type="text"
                      required
                      placeholder="EUR / COP"
                      value={codigoMonedaExtra}
                      onChange={(e) => setCodigoMonedaExtra(e.target.value)}
                      className="w-full bg-amber-50 border border-amber-300 rounded-xl px-2.5 py-2 text-orange-800 font-bold uppercase text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-orange-700 font-semibold mb-1">Tasa x 1$</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={tasaMonedaExtra}
                      onChange={(e) => setTasaMonedaExtra(e.target.value)}
                      className="w-full bg-amber-50 border border-amber-300 rounded-xl px-2.5 py-2 text-orange-800 font-bold text-right"
                    />
                  </div>
                </div>
              )}

              <div className={monedaMetodo === 'OTRA' ? 'lg:col-span-1' : 'lg:col-span-3'}>
                <label className="flex items-center gap-2 cursor-pointer py-2 px-3 rounded-xl bg-stone-50 border border-stone-200">
                  <input
                    type="checkbox"
                    checked={pideReferencia}
                    onChange={(e) => setPideReferencia(e.target.checked)}
                    className="rounded text-amber-500"
                  />
                  <span className="font-semibold text-stone-700 truncate">
                    Pedir N° Referencia
                  </span>
                </label>
              </div>

              <div className="sm:col-span-2 lg:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition"
                >
                  + Agregar Método
                </button>
              </div>
            </div>
          </form>

          {/* Lista de Métodos de Pago */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {metodosPago.map((m) => {
              const usadoEnVenta = ventas.some((v) =>
                v.pagos.some((p) => p.metodo_pago_id === m.id || p.metodo_nombre === m.nombre)
              );
              const usadoEnGasto = gastos.some((g) => g.metodo_pago_nombre === m.nombre);
              const estaCasado = usadoEnVenta || usadoEnGasto;

              return (
                <div
                  key={m.id}
                  className={`bg-white border rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-2xs text-xs ${
                    m.activo ? 'border-stone-200' : 'border-stone-200 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-orange-700 font-bold text-[10px]">
                          {m.moneda === 'OTRA'
                            ? `${m.codigo_moneda_personalizada || 'MONEDA'} (Tasa: ${m.tasa_respecto_usd})`
                            : m.moneda}
                        </span>
                        {m.requiere_referencia && (
                          <span className="text-[10px] text-stone-500 bg-stone-100 px-1.5 py-0.5 rounded">
                            Pide Ref.
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-stone-900 text-sm mt-1.5">{m.nombre}</h3>
                    </div>

                    {estaCasado ? (
                      <span
                        title="Protegido: este método tiene pagos o gastos registrados y solo puede inhabilitarse."
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-stone-100 text-stone-500 text-[10px] font-bold shrink-0"
                      >
                        <Lock className="w-3 h-3" /> Protegido
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => eliminarMetodoPago(m.id)}
                        title="Eliminar método sin transacciones"
                        className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => alternarEstadoMetodoPago(m.id)}
                      className={`inline-flex items-center gap-1 font-bold text-xs px-2.5 py-1 rounded-lg transition ${
                        m.activo
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-stone-100 text-stone-500 hover:bg-stone-200'
                      }`}
                    >
                      {m.activo ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Activo en Caja
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" /> Inhabilitado
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          PESTAÑA 4: PROVEEDORES COMERCIALES
         ===================================================================== */}
      {pestana === 'PROVEEDORES' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCrearProveedor}
            className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3 shadow-2xs"
          >
            <h2 className="font-bold text-stone-900 text-sm sm:text-base">
              Registrar Nuevo Proveedor o Distribuidor
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 text-xs items-end">
              <div className="lg:col-span-3">
                <label className="block text-stone-600 font-semibold mb-1">
                  Nombre de la Empresa / Proveedor *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Shein / Distribuidora"
                  value={nombreProveedor}
                  onChange={(e) => setNombreProveedor(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold focus:outline-none focus:border-amber-500 focus:bg-white"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-stone-600 font-semibold mb-1">Tipo *</label>
                <select
                  value={tipoProveedor}
                  onChange={(e) => setTipoProveedor(e.target.value as TipoProveedor)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold"
                >
                  <option value="MERCANCIA">Mercancía / Productos</option>
                  <option value="INSUMOS_GASTOS">Insumos / Gastos</option>
                  <option value="AMBOS">Ambos</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-stone-600 font-semibold mb-1">RIF / Cédula</label>
                <input
                  type="text"
                  placeholder="J-12345678-9"
                  value={rifProveedor}
                  onChange={(e) => setRifProveedor(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-stone-600 font-semibold mb-1">Contacto</label>
                <input
                  type="text"
                  placeholder="Ej: Sr. Carlos"
                  value={contactoProveedor}
                  onChange={(e) => setContactoProveedor(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="lg:col-span-1">
                <label className="block text-stone-600 font-semibold mb-1">Teléfono</label>
                <input
                  type="text"
                  placeholder="+58..."
                  value={telefonoProveedor}
                  onChange={(e) => setTelefonoProveedor(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition"
                >
                  + Guardar
                </button>
              </div>
            </div>
          </form>

          {/* Filtro por tipo de proveedor */}
          <div className="flex flex-wrap items-center gap-1.5 bg-white border border-stone-200 rounded-xl p-1.5 w-fit text-xs font-bold">
            {(
              [
                { id: 'TODOS', label: 'Todos' },
                { id: 'MERCANCIA', label: 'Mercancía' },
                { id: 'INSUMOS_GASTOS', label: 'Insumos / Gastos' },
                { id: 'AMBOS', label: 'Ambos' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroTipoProveedor(f.id)}
                className={`px-3 py-1.5 rounded-lg transition ${
                  filtroTipoProveedor === f.id
                    ? 'bg-amber-500 text-white'
                    : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Lista de Proveedores */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {proveedores
              .filter((p) => {
                const tipoActual = p.tipo || 'MERCANCIA';
                if (filtroTipoProveedor === 'TODOS') return true;
                return tipoActual === filtroTipoProveedor;
              })
              .map((p) => {
              const estaCasado = compras.some((c) => c.proveedor_nombre === p.nombre_empresa);
              const esActivo = p.activo !== false;
              const tipoActual: TipoProveedor = p.tipo || 'MERCANCIA';

              return (
                <div
                  key={p.id}
                  className={`bg-white border rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-2xs text-xs ${
                    esActivo ? 'border-stone-200' : 'border-stone-200 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[10px] font-bold text-stone-500 bg-stone-100 px-2 py-0.5 rounded">
                          {p.rif_cedula}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            tipoActual === 'MERCANCIA'
                              ? 'bg-amber-50 text-orange-700'
                              : tipoActual === 'INSUMOS_GASTOS'
                              ? 'bg-sky-50 text-sky-700'
                              : 'bg-purple-50 text-purple-700'
                          }`}
                        >
                          {tipoActual === 'MERCANCIA'
                            ? 'Mercancía'
                            : tipoActual === 'INSUMOS_GASTOS'
                            ? 'Insumos / Gastos'
                            : 'Ambos'}
                        </span>
                      </div>
                      <h3 className="font-bold text-stone-900 text-sm pt-0.5">
                        {p.nombre_empresa}
                      </h3>
                      <div className="text-stone-500">
                        Contacto: <strong className="text-stone-700">{p.contacto_nombre}</strong> •{' '}
                        {p.telefono}
                      </div>
                    </div>

                    {estaCasado ? (
                      <span
                        title="Protegido: este proveedor tiene entradas de almacén registradas y solo puede inhabilitarse."
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-stone-100 text-stone-500 text-[10px] font-bold shrink-0"
                      >
                        <Lock className="w-3 h-3" /> Protegido
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => eliminarProveedor(p.id)}
                        title="Eliminar proveedor sin compras"
                        className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => alternarEstadoProveedor(p.id)}
                      className={`inline-flex items-center gap-1 font-bold text-xs px-2.5 py-1 rounded-lg transition ${
                        esActivo
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-stone-100 text-stone-500 hover:bg-stone-200'
                      }`}
                    >
                      {esActivo ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Activo
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" /> Inhabilitado
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          PESTAÑA 6: RESPALDO Y RESTAURACIÓN DE BASE DE DATOS EN 1 CLIC
      ===================================================================== */}
      {pestana === 'RESPALDO' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-orange-700 flex items-center justify-center shrink-0">
                <Download className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-stone-900 text-base">
                  Exportar Respaldo Completo
                </h2>
                <p className="text-xs text-stone-500">
                  Descarga una copia de seguridad (.json) con todo tu negocio en 1 clic.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs">
              <div>
                <div className="font-black text-stone-900 text-base">{productos.length}</div>
                <div className="text-[11px] text-stone-500">Productos</div>
              </div>
              <div>
                <div className="font-black text-stone-900 text-base">{ventas.length}</div>
                <div className="text-[11px] text-stone-500">Ventas</div>
              </div>
              <div>
                <div className="font-black text-stone-900 text-base">{proveedores.length}</div>
                <div className="text-[11px] text-stone-500">Proveedores</div>
              </div>
              <div>
                <div className="font-black text-stone-900 text-base">{compras.length}</div>
                <div className="text-[11px] text-stone-500">Compras</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                exportarRespaldoJson();
                setMensajeRespaldo({
                  tipo: 'ok',
                  texto: 'Respaldo descargado correctamente y registrado en Auditoría.',
                });
              }}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              <Download className="w-4 h-4" /> Descargar Respaldo en 1 Clic
            </button>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-stone-900 text-base">
                  Restaurar desde Respaldo
                </h2>
                <p className="text-xs text-stone-500">
                  Carga un archivo .json generado previamente para recuperar tus datos.
                </p>
              </div>
            </div>

            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
              Al restaurar un archivo, los datos actuales del navegador serán reemplazados por los
              del respaldo seleccionado.
            </div>

            {mensajeRespaldo && (
              <div
                className={`rounded-xl px-3.5 py-2.5 text-xs font-bold border ${
                  mensajeRespaldo.tipo === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {mensajeRespaldo.texto}
              </div>
            )}

            <label className="w-full py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition">
              <Upload className="w-4 h-4" /> Seleccionar Archivo de Respaldo (.json)
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const contenido = typeof reader.result === 'string' ? reader.result : '';
                    const res = restaurarRespaldoJson(contenido);
                    if (res.ok) {
                      setMensajeRespaldo({
                        tipo: 'ok',
                        texto: 'Base de datos restaurada con éxito desde el respaldo.',
                      });
                    } else {
                      setMensajeRespaldo({
                        tipo: 'error',
                        texto: res.error || 'No se pudo restaurar el respaldo.',
                      });
                    }
                  };
                  reader.readAsText(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
