import React, { useState } from 'react';
import {
  Building2,
  Upload,
  Trash2,
  Check,
  Printer,
  Receipt,
  FileText,
  CheckCircle2,
} from 'lucide-react';
import { usePanal } from '../context/PanalContext';
import { DatosEmpresa, FormatoFacturaPdf, MonedaBasePrecios } from '../types/panal';
import { validarDatosEmpresa } from '../validations';
import { FacturaPdfModal } from '../components/factura/FacturaPdfModal';
import {
  formatearUsd,
  formatearVes,
  obtenerEtiquetaMonedaBase,
} from '../utils/finanzas';

export const MiEmpresaView: React.FC = () => {
  const {
    datosEmpresa,
    actualizarDatosEmpresa,
    monedaBasePrecios,
    cambiarMonedaBasePrecios,
    ventas,
    tasaActiva,
  } = usePanal();

  const [form, setForm] = useState<DatosEmpresa>({ ...datosEmpresa });
  const [error, setError] = useState<string | null>(null);
  const [guardadoExitoso, setGuardadoExitoso] = useState(false);
  const [mostrarModalPrueba, setMostrarModalPrueba] = useState(false);

  const manejarSubidaLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, logo_url: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGuardar = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setGuardadoExitoso(false);

    const datosNormalizados: DatosEmpresa = {
      ...form,
      nombre_comercial: form.nombre_comercial.trim(),
      rif: form.rif.trim().toUpperCase(),
      direccion_fiscal: form.direccion_fiscal.trim(),
      telefono_contacto: form.telefono_contacto.trim(),
      correo_instagram: form.correo_instagram.trim(),
      mensaje_pie_factura: form.mensaje_pie_factura.trim(),
    };

    const validacion = validarDatosEmpresa(datosNormalizados);
    if (!validacion.valido) {
      setError(validacion.error);
      return;
    }

    actualizarDatosEmpresa(datosNormalizados);
    setForm(datosNormalizados);
    setGuardadoExitoso(true);
    setTimeout(() => setGuardadoExitoso(false), 3500);
  };

  const ventaEjemplo = ventas[0];

  return (
    <div className="p-3 sm:p-5 max-w-[1440px] mx-auto w-full space-y-4">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-orange-500" />
            Mi Empresa y Diseño de Factura PDF
          </h1>
          <p className="text-xs text-stone-500">
            Configura el nombre, RIF, ubicación y logo que aparecerán automáticamente en tus facturas, recibos de abono y órdenes de compra.
          </p>
        </div>

        {ventaEjemplo && (
          <button
            type="button"
            onClick={() => setMostrarModalPrueba(true)}
            className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs flex items-center gap-1.5 self-start sm:self-auto transition"
          >
            <Printer className="w-3.5 h-3.5" />
            Probar Factura PDF
          </button>
        )}
      </div>

      {guardadoExitoso && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 text-xs font-bold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          Datos de la empresa actualizados. Todas las facturas nuevas usarán esta información.
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-xs font-bold text-red-700 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-red-500 hover:text-red-800">
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Columna Izquierda: Formulario de Datos del Comercio (7 columnas) */}
        <form
          onSubmit={handleGuardar}
          className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-5 space-y-4 shadow-2xs text-xs"
        >
          <h2 className="font-bold text-stone-900 text-sm border-b border-stone-100 pb-2.5">
            Información Fiscal y Comercial
          </h2>

          {/* Subida de Logo */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 bg-stone-50 border border-stone-200 rounded-xl p-3.5">
            <div className="w-16 h-16 rounded-xl bg-white border border-stone-200 overflow-hidden shrink-0 flex items-center justify-center">
              {form.logo_url ? (
                <img
                  src={form.logo_url}
                  alt="Logo empresa"
                  className="w-full h-full object-contain"
                />
              ) : (
                <Building2 className="w-7 h-7 text-stone-300" />
              )}
            </div>

            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs cursor-pointer inline-flex items-center gap-1.5 transition">
                  <Upload className="w-3.5 h-3.5" />
                  Subir Logo de la Empresa
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={manejarSubidaLogo}
                  />
                </label>

                {form.logo_url && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, logo_url: undefined }))}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-200/70 hover:bg-red-50 text-stone-600 hover:text-red-600 font-semibold text-xs inline-flex items-center gap-1 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Quitar Logo
                  </button>
                )}
              </div>

              <input
                type="text"
                placeholder="O pega la URL directa de tu logo (https://...)"
                value={form.logo_url && !form.logo_url.startsWith('data:') ? form.logo_url : ''}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, logo_url: e.target.value || undefined }))
                }
                className="w-full bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-[11px] text-stone-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-7">
              <label className="block text-stone-600 font-semibold mb-1">
                Nombre Comercial / Razón Social *
              </label>
              <input
                type="text"
                required
                minLength={2}
                placeholder="Ej: Inversiones Panal C.A."
                value={form.nombre_comercial}
                onChange={(e) => {
                  setError(null);
                  setForm((prev) => ({ ...prev, nombre_comercial: e.target.value }));
                }}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-bold focus:outline-none focus:border-amber-500 focus:bg-white"
              />
            </div>

            <div className="sm:col-span-5">
              <label className="block text-stone-600 font-semibold mb-1">
                RIF del Comercio *
              </label>
              <input
                type="text"
                required
                placeholder="Ej: J-50482910-3"
                value={form.rif}
                onChange={(e) => {
                  setError(null);
                  setForm((prev) => ({
                    ...prev,
                    rif: e.target.value.toUpperCase().replace(/[^JVEGP0-9-]/g, ''),
                  }));
                }}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono font-bold focus:outline-none focus:border-amber-500 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-stone-600 font-semibold mb-1">
              Ubicación / Dirección Fiscal *
            </label>
            <input
              type="text"
              required
              minLength={5}
              placeholder="Ej: Av. Principal, Centro Comercial Nivel PB, Local 14, Ciudad"
              value={form.direccion_fiscal}
              onChange={(e) => {
                setError(null);
                setForm((prev) => ({ ...prev, direccion_fiscal: e.target.value }));
              }}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 focus:outline-none focus:border-amber-500 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-stone-600 font-semibold mb-1">
                Teléfono / WhatsApp *
              </label>
              <input
                type="text"
                required
                minLength={7}
                placeholder="+58 412-9001122"
                value={form.telefono_contacto}
                onChange={(e) => {
                  setError(null);
                  setForm((prev) => ({ ...prev, telefono_contacto: e.target.value }));
                }}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold focus:outline-none focus:border-amber-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-stone-600 font-semibold mb-1">
                Instagram / Correo / Web (Opcional)
              </label>
              <input
                type="text"
                placeholder="@mitienda.ve"
                value={form.correo_instagram}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, correo_instagram: e.target.value }))
                }
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 focus:outline-none focus:border-amber-500 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-stone-600 font-semibold mb-1">
              Mensaje al Pie de la Factura (Garantías / Agradecimiento)
            </label>
            <textarea
              rows={2}
              placeholder="Ej: Gracias por su compra. Conserve esta nota para cambios o garantías..."
              value={form.mensaje_pie_factura}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, mensaje_pie_factura: e.target.value }))
              }
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 focus:outline-none focus:border-amber-500 focus:bg-white"
            />
          </div>

          {/* Moneda y Tasa Base para Vender Productos */}
          <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="block text-stone-900 font-bold text-xs">
                Moneda y Tasa Base para Vender Productos
              </label>
              <span className="px-2 py-0.5 rounded-md bg-white border border-amber-300 text-orange-700 font-bold text-[11px]">
                Activa: {obtenerEtiquetaMonedaBase(monedaBasePrecios)} • Bs.{' '}
                {tasaActiva.tasa_bcv_ves.toFixed(2)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  {
                    id: 'USD_BCV',
                    titulo: 'Dólar BCV',
                    tasa: tasaActiva.tasa_dolar_bcv_oficial_ves || tasaActiva.tasa_bcv_ves,
                    simbolo: '$',
                  },
                  {
                    id: 'EUR_BCV',
                    titulo: 'Euro BCV',
                    tasa: tasaActiva.tasa_euro_bcv_ves || tasaActiva.tasa_bcv_ves * 1.08,
                    simbolo: '€',
                  },
                  {
                    id: 'USDT',
                    titulo: 'USDT Paralelo',
                    tasa: tasaActiva.tasa_usdt_ves,
                    simbolo: 'USDT',
                  },
                ] as {
                  id: MonedaBasePrecios;
                  titulo: string;
                  tasa: number;
                  simbolo: string;
                }[]
              ).map((op) => {
                const activo = (form.moneda_base_precios || monedaBasePrecios) === op.id;
                return (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({ ...prev, moneda_base_precios: op.id }));
                      cambiarMonedaBasePrecios(op.id);
                    }}
                    className={`text-left p-2.5 rounded-xl border transition flex items-center justify-between ${
                      activo
                        ? 'bg-stone-900 border-stone-900 text-white'
                        : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-xs">{op.titulo}</div>
                      <div
                        className={`text-[11px] font-mono ${
                          activo ? 'text-amber-300' : 'text-stone-500'
                        }`}
                      >
                        Bs. {op.tasa.toFixed(2)}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-lg font-black text-xs ${
                        activo ? 'bg-amber-500 text-white' : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {op.simbolo}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-stone-600 font-semibold mb-1.5">
              Formato Predeterminado al Abrir Facturas PDF
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  {
                    id: 'TICKET_80MM',
                    titulo: 'Ticket POS (80mm)',
                    sub: 'Compacto vertical para WhatsApp y tickera',
                    Icon: Receipt,
                  },
                  {
                    id: 'CARTA_A4',
                    titulo: 'Hoja Carta / A4',
                    sub: 'Formato ancho formal con tabla detallada',
                    Icon: FileText,
                  },
                ] as {
                  id: FormatoFacturaPdf;
                  titulo: string;
                  sub: string;
                  Icon: React.FC<{ className?: string }>;
                }[]
              ).map((op) => {
                const seleccionado = form.formato_predeterminado === op.id;
                const Icono = op.Icon;
                return (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, formato_predeterminado: op.id }))
                    }
                    className={`text-left p-3 rounded-xl border transition flex items-start gap-2.5 ${
                      seleccionado
                        ? 'bg-amber-50/70 border-amber-500 text-stone-900'
                        : 'bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    <Icono
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        seleccionado ? 'text-orange-600' : 'text-stone-400'
                      }`}
                    />
                    <div>
                      <div className="font-bold text-xs">{op.titulo}</div>
                      <div className="text-[10px] text-stone-500 leading-tight mt-0.5">
                        {op.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs flex items-center gap-1.5 transition"
            >
              <Check className="w-4 h-4" />
              Guardar Datos de Mi Empresa
            </button>
          </div>
        </form>

        {/* Columna Derecha: Vista Previa en Vivo del Encabezado y Pie de Factura (5 columnas) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
              <span className="text-xs font-bold text-stone-700">
                Vista Previa del Recibo • {obtenerEtiquetaMonedaBase(monedaBasePrecios)} + Bs.
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                {form.formato_predeterminado === 'TICKET_80MM' ? 'Ticket 80mm' : 'Hoja Carta'}
              </span>
            </div>

            {/* Simulación en vivo con los datos escritos en el formulario */}
            <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-3 text-xs">
              <div className="text-center border-b border-dashed border-stone-300 pb-3 space-y-1">
                {form.logo_url ? (
                  <img
                    src={form.logo_url}
                    alt="Logo preview"
                    className="w-14 h-14 object-contain rounded-lg border border-stone-200 bg-white mx-auto"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-stone-900 text-white flex items-center justify-center mx-auto">
                    <Building2 className="w-5 h-5" />
                  </div>
                )}
                <h3 className="font-black text-stone-900 text-sm uppercase pt-1">
                  {form.nombre_comercial || 'NOMBRE DE TU EMPRESA'}
                </h3>
                <div className="font-mono font-bold text-xs text-stone-700">
                  RIF: {form.rif || 'J-00000000-0'}
                </div>
                <div className="text-[11px] text-stone-600 leading-snug">
                  {form.direccion_fiscal || 'Dirección fiscal del comercio'}
                </div>
                <div className="text-[11px] text-stone-500">
                  Tel: {form.telefono_contacto || '+58 000-0000000'}
                  {form.correo_instagram ? ` • ${form.correo_instagram}` : ''}
                </div>
              </div>

              <div className="space-y-1 text-[11px] border-b border-dashed border-stone-300 pb-2">
                <div className="flex justify-between font-bold">
                  <span>NOTA DE ENTREGA</span>
                  <span className="font-mono">PNL-000101</span>
                </div>
                <div className="flex justify-between text-stone-500">
                  <span>Tasa {obtenerEtiquetaMonedaBase(monedaBasePrecios)}:</span>
                  <span className="font-bold text-stone-800">
                    Bs. {tasaActiva.tasa_bcv_ves.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="font-semibold text-stone-800">1x Producto de Ejemplo</span>
                  <span className="font-bold text-stone-900">{formatearUsd(45)}</span>
                </div>
                <div className="flex justify-between text-[10px] text-stone-500">
                  <span>Equivalente en Bs.</span>
                  <span>{formatearVes(45 * tasaActiva.tasa_bcv_ves)}</span>
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-lg p-2.5 space-y-1">
                <div className="flex justify-between font-black text-stone-900 text-xs">
                  <span>TOTAL {obtenerEtiquetaMonedaBase(monedaBasePrecios)}:</span>
                  <span>{formatearUsd(45)}</span>
                </div>
                <div className="flex justify-between font-black text-orange-700 text-xs">
                  <span>TOTAL Bs.:</span>
                  <span>{formatearVes(45 * tasaActiva.tasa_bcv_ves)}</span>
                </div>
              </div>

              {form.mensaje_pie_factura && (
                <div className="pt-2 border-t border-dashed border-stone-300 text-center text-[10px] text-stone-500">
                  {form.mensaje_pie_factura}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {mostrarModalPrueba && ventaEjemplo && (
        <FacturaPdfModal
          documento={{ tipo: 'VENTA', venta: ventaEjemplo }}
          empresaOverride={form}
          onClose={() => setMostrarModalPrueba(false)}
        />
      )}
    </div>
  );
};
