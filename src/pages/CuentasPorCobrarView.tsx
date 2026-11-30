import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Printer,
  Ban,
  X,
} from 'lucide-react';
import { usePanal } from '../context/PanalContext';
import { Venta } from '../types/panal';
import { formatearUsd, formatearVes, redondear2 } from '../utils/finanzas';
import { validarAbonoCuentaPorCobrar, validarAnulacionVenta } from '../validations';
import { DocumentoImprimible, FacturaPdfModal } from '../components/factura/FacturaPdfModal';

export const CuentasPorCobrarView: React.FC = () => {
  const { ventas, metodosPago, tasaActiva, registrarAbono, anularVenta } = usePanal();

  const [ventaSeleccionadaId, setVentaSeleccionadaId] = useState<number | null>(null);
  const [historialExpandidoId, setHistorialExpandidoId] = useState<number | null>(null);
  const [metodoAbonoId, setMetodoAbonoId] = useState<number>(2);
  const [montoAbonoUsd, setMontoAbonoUsd] = useState<string>('');
  const [refAbono, setRefAbono] = useState<string>('');
  const [documentoPdf, setDocumentoPdf] = useState<DocumentoImprimible | null>(null);

  const [ventaAAnular, setVentaAAnular] = useState<Venta | null>(null);
  const [motivoAnulacion, setMotivoAnulacion] = useState<string>('');
  const [errorAnulacion, setErrorAnulacion] = useState<string | null>(null);

  const ventasConDeuda = ventas.filter(
    (v) => (v.modalidad === 'APARTADO' || v.modalidad === 'CREDITO') && v.estado !== 'ANULADA'
  );

  const ventaActiva = ventas.find((v) => v.id === ventaSeleccionadaId);
  const metodoSeleccionado = metodosPago.find((m) => m.id === metodoAbonoId) || metodosPago[0];
  const esMetodoVes = metodoSeleccionado?.moneda === 'VES';

  const valorEscrito = parseFloat(montoAbonoUsd) || 0;
  const montoAbonoConvertidoUsd = esMetodoVes
    ? redondear2(valorEscrito / tasaActiva.tasa_bcv_ves)
    : redondear2(valorEscrito);

  const maximoUsdPermitido = ventaActiva ? ventaActiva.saldo_pendiente_usd : 0;
  const maximoVesPermitido = ventaActiva
    ? redondear2(ventaActiva.saldo_pendiente_usd * tasaActiva.tasa_bcv_ves)
    : 0;

  const excedeDeuda =
    Boolean(ventaActiva) &&
    valorEscrito > 0 &&
    montoAbonoConvertidoUsd > redondear2(maximoUsdPermitido + 0.02);

  const handleConfirmarAbono = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ventaActiva) return;

    const validacion = validarAbonoCuentaPorCobrar({
      valorEscrito,
      montoConvertidoUsd: montoAbonoConvertidoUsd,
      saldoPendienteUsd: ventaActiva.saldo_pendiente_usd,
      esMetodoVes,
      tasaBcvVes: tasaActiva.tasa_bcv_ves,
    });

    if (!validacion.valido || validacion.valorAjustado === undefined) return;

    const res = registrarAbono(
      ventaActiva.id,
      metodoAbonoId,
      validacion.valorAjustado,
      refAbono.trim() || undefined
    );
    setMontoAbonoUsd('');
    setRefAbono('');
    setVentaSeleccionadaId(null);

    if (res) {
      setDocumentoPdf({
        tipo: 'ABONO',
        venta: res.ventaActualizada,
        pago: res.pagoRegistrado,
        saldoAnteriorUsd: res.saldoAnteriorUsd,
      });
    }
  };

  return (
    <div className="p-3 sm:p-5 max-w-[1440px] mx-auto w-full space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {ventasConDeuda.map((v) => {
          const pagada = v.saldo_pendiente_usd <= 0.01;
          const equivalenteHoyVes = redondear2(v.saldo_pendiente_usd * tasaActiva.tasa_bcv_ves);
          const expandido = historialExpandidoId === v.id;

          return (
            <div
              key={v.id}
              className={`rounded-2xl border p-4 space-y-3 transition ${
                pagada
                  ? 'bg-emerald-50/30 border-emerald-200'
                  : 'bg-white border-stone-200/90'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-orange-600 text-xs">
                      {v.numero_control}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        v.modalidad === 'APARTADO'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-orange-100 text-orange-800'
                      }`}
                    >
                      {v.modalidad}
                    </span>
                    {pagada && (
                      <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Pagado
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-stone-900 text-base mt-1">{v.cliente_nombre}</h3>
                  <p className="text-xs text-stone-500">
                    {v.detalles.map((d) => `${d.cantidad}x ${d.producto_nombre}`).join(', ')}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[11px] text-stone-400 block">Resta por pagar</span>
                  <div className={`text-xl font-black ${pagada ? 'text-emerald-600' : 'text-stone-900'}`}>
                    {formatearUsd(v.saldo_pendiente_usd)}
                  </div>
                  {!pagada && (
                    <div className="text-xs font-bold text-orange-600">
                      {formatearVes(equivalenteHoyVes)}
                    </div>
                  )}
                </div>
              </div>

              {/* Botón de Abonar + Desplegable de Pagos Previos */}
              <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setHistorialExpandidoId(expandido ? null : v.id)}
                  className="text-xs text-stone-500 hover:text-stone-800 font-semibold flex items-center gap-1"
                >
                  {expandido ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  Abonado: {formatearUsd(v.monto_abonado_usd)} • {v.pagos.length} pagos
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDocumentoPdf({ tipo: 'VENTA', venta: v })}
                    title="Ver o imprimir estado de cuenta / factura PDF"
                    className="px-2.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs inline-flex items-center gap-1 transition"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    PDF
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setVentaAAnular(v);
                      setMotivoAnulacion('');
                      setErrorAnulacion(null);
                    }}
                    title="Anular apartado/crédito y liberar productos al stock"
                    className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition"
                  >
                    <Ban className="w-3.5 h-3.5" />
                  </button>

                  {!pagada && (
                    <button
                      onClick={() => {
                        setVentaSeleccionadaId(v.id);
                        const met = metodosPago.find((m) => m.id === metodoAbonoId) || metodosPago[0];
                        if (met?.moneda === 'VES') {
                          setMontoAbonoUsd(String(redondear2(v.saldo_pendiente_usd * tasaActiva.tasa_bcv_ves)));
                        } else {
                          setMontoAbonoUsd(String(v.saldo_pendiente_usd));
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs"
                    >
                      Registrar Abono
                    </button>
                  )}
                </div>
              </div>

              {expandido && (
                <div className="space-y-1.5 pt-1">
                  {v.pagos.map((p) => {
                    const eqVes =
                      p.monto_recibido_ves || redondear2(p.monto_nominal_usd * p.tasa_bcv_snapshot);
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 bg-stone-50 border border-stone-200/70 px-3 py-2 rounded-xl text-xs"
                      >
                        <div className="min-w-0 flex items-center gap-2 flex-wrap">
                          <strong className="text-stone-800">
                            {p.metodo_nombre.replace(/\s*\([^)]*\)/g, '')}
                          </strong>
                          <span className="text-[11px] font-mono text-stone-400">
                            {p.fecha_pago.split(' ')[0]}
                          </span>
                          {p.referencia_bancaria && (
                            <span className="text-[11px] font-mono text-stone-500">
                              Ref {p.referencia_bancaria}
                            </span>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-bold text-emerald-700">
                            +{formatearUsd(p.monto_nominal_usd)}
                          </span>
                          <span className="text-[11px] font-semibold text-stone-500 ml-1.5">
                            • {formatearVes(eqVes)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal Abono Simple */}
      {ventaActiva && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl">
            <div className="border-b border-stone-100 pb-2.5">
              <h3 className="font-bold text-stone-900 text-base">Registrar Abono</h3>
              <p className="text-xs text-stone-500">
                {ventaActiva.cliente_nombre} • Debe{' '}
                <strong className="text-orange-600">{formatearUsd(ventaActiva.saldo_pendiente_usd)}</strong>{' '}
                <span className="text-stone-400">
                  • {formatearVes(redondear2(ventaActiva.saldo_pendiente_usd * tasaActiva.tasa_bcv_ves))}
                </span>
              </p>
            </div>

            <form onSubmit={handleConfirmarAbono} className="space-y-3 text-xs">
              <div>
                <label className="block text-stone-500 font-semibold mb-1">Método de Pago</label>
                <select
                  value={metodoAbonoId}
                  onChange={(e) => {
                    const nuevoId = Number(e.target.value);
                    setMetodoAbonoId(nuevoId);
                    const nuevoMet = metodosPago.find((m) => m.id === nuevoId);
                    if (nuevoMet?.moneda === 'VES') {
                      setMontoAbonoUsd(
                        String(redondear2(ventaActiva.saldo_pendiente_usd * tasaActiva.tasa_bcv_ves))
                      );
                    } else {
                      setMontoAbonoUsd(String(ventaActiva.saldo_pendiente_usd));
                    }
                  }}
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

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-stone-500 font-semibold mb-1">
                    {esMetodoVes ? 'Monto en Bolívares' : 'Monto en Dólares'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={esMetodoVes ? maximoVesPermitido : maximoUsdPermitido}
                    required
                    placeholder={esMetodoVes ? `Máx. ${maximoVesPermitido}` : `Máx. ${maximoUsdPermitido}`}
                    value={montoAbonoUsd}
                    onChange={(e) => {
                      if (e.target.value.startsWith('-')) return;
                      setMontoAbonoUsd(e.target.value);
                    }}
                    className={`w-full border rounded-xl px-3 py-2 font-black ${
                      excedeDeuda
                        ? 'bg-red-50 border-red-400 text-red-700'
                        : 'bg-amber-50 border-amber-300 text-stone-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-stone-500 font-semibold mb-1">
                    Referencia {metodoSeleccionado.requiere_referencia ? '*' : ''}
                  </label>
                  <input
                    type="text"
                    required={metodoSeleccionado.requiere_referencia}
                    placeholder={metodoSeleccionado.requiere_referencia ? 'Ej: 8821' : 'Opcional'}
                    value={refAbono}
                    onChange={(e) => setRefAbono(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
              </div>

              {excedeDeuda && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-2.5 text-[11px] text-red-700 space-y-1">
                  <div className="font-bold">
                    El abono supera la deuda pendiente de{' '}
                    {esMetodoVes
                      ? `${formatearVes(maximoVesPermitido)} (${formatearUsd(maximoUsdPermitido)})`
                      : formatearUsd(maximoUsdPermitido)}
                    .
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setMontoAbonoUsd(String(esMetodoVes ? maximoVesPermitido : maximoUsdPermitido))
                    }
                    className="underline font-black text-red-800"
                  >
                    Ajustar al saldo total restante
                  </button>
                </div>
              )}

              {esMetodoVes && valorEscrito > 0 && !excedeDeuda && (
                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-2.5 flex justify-between items-center">
                  <span className="text-stone-600">
                    Equivale a tasa BCV ({tasaActiva.tasa_bcv_ves}):
                  </span>
                  <strong className="text-emerald-700 text-sm">
                    {formatearUsd(montoAbonoConvertidoUsd)} BCV
                  </strong>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVentaSeleccionadaId(null)}
                  className="px-4 py-2 rounded-xl bg-stone-100 text-stone-600 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={valorEscrito <= 0 || excedeDeuda}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold"
                >
                  Confirmar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Anular Cuenta / Apartado / Crédito */}
      {ventaAAnular && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="font-bold text-stone-900 text-base flex items-center gap-1.5">
                  <Ban className="w-4 h-4 text-red-600" />
                  Anular {ventaAAnular.modalidad} • {ventaAAnular.numero_control}
                </h3>
                <p className="text-xs text-stone-500">
                  {ventaAAnular.cliente_nombre} • Pendiente{' '}
                  {formatearUsd(ventaAAnular.saldo_pendiente_usd)}
                </p>
              </div>
              <button
                onClick={() => setVentaAAnular(null)}
                className="text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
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
              }}
              className="space-y-3.5 text-xs"
            >
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-amber-900 space-y-1">
                <div className="font-bold">Se liberará el stock y la deuda:</div>
                <p className="text-[11px] text-amber-800">
                  Los productos reservados regresarán al inventario disponible y se descontará la
                  deuda pendiente del cliente.
                </p>
              </div>

              <div>
                <label className="block text-stone-600 font-bold mb-1">
                  Motivo de la anulación *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="Ej: Venció el plazo de apartado / Cliente desistió"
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

      <FacturaPdfModal
        documento={documentoPdf}
        onClose={() => setDocumentoPdf(null)}
      />
    </div>
  );
};
