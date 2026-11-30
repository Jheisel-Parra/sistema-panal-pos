import React, { useState, useRef } from 'react';
import {
  Printer,
  FileText,
  Receipt,
  X,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import { usePanal } from '../../context/PanalContext';
import {
  CompraRegistrada,
  DatosEmpresa,
  FormatoFacturaPdf,
  PagoVenta,
  Venta,
} from '../../types/panal';
import {
  formatearUsd,
  formatearVes,
  obtenerEtiquetaMonedaBase,
  obtenerSimboloMonedaBase,
  redondear2,
} from '../../utils/finanzas';

export type DocumentoImprimible =
  | { tipo: 'VENTA'; venta: Venta }
  | { tipo: 'ABONO'; venta: Venta; pago: PagoVenta; saldoAnteriorUsd: number }
  | { tipo: 'COMPRA'; compra: CompraRegistrada };

interface FacturaPdfModalProps {
  documento: DocumentoImprimible | null;
  onClose: () => void;
  empresaOverride?: DatosEmpresa;
}

export const FacturaPdfModal: React.FC<FacturaPdfModalProps> = ({
  documento,
  onClose,
  empresaOverride,
}) => {
  const { datosEmpresa, clientes } = usePanal();
  const empresa = empresaOverride || datosEmpresa;
  const etiquetaBase = obtenerEtiquetaMonedaBase(empresa.moneda_base_precios);
  const simboloBase = obtenerSimboloMonedaBase(empresa.moneda_base_precios);

  const [formato, setFormato] = useState<FormatoFacturaPdf>(
    empresa.formato_predeterminado || 'TICKET_80MM'
  );
  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!documento) return null;

  const handleImprimirPdf = () => {
    if (!printAreaRef.current) return;
    const contenidoHtml = printAreaRef.current.innerHTML;

    const tituloDoc =
      documento.tipo === 'VENTA'
        ? `Factura_${documento.venta.numero_control}`
        : documento.tipo === 'ABONO'
        ? `Recibo_Abono_${documento.venta.numero_control}_${documento.pago.id}`
        : `Comprobante_Compra_${documento.compra.codigo_compra}`;

    const ventanaImpresion = window.open('', '_blank', 'width=850,height=900');
    if (!ventanaImpresion) {
      window.print();
      return;
    }

    const esTicket = formato === 'TICKET_80MM';

    ventanaImpresion.document.write(`
      <!DOCTYPE html>
      <html lang="es">
        <head>
          <meta charset="UTF-8" />
          <title>${tituloDoc} - ${empresa.nombre_comercial}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            @page {
              size: ${esTicket ? '80mm auto' : 'letter'};
              margin: ${esTicket ? '4mm' : '12mm'};
            }
            body {
              font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              background: #ffffff;
              color: #1c1917;
              margin: 0;
              padding: ${esTicket ? '4px' : '16px'};
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          </style>
        </head>
        <body>
          <div style="max-width: ${esTicket ? '310px' : '760px'}; margin: 0 auto;">
            ${contenidoHtml}
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.focus();
                window.print();
              }, 350);
            };
          </script>
        </body>
      </html>
    `);
    ventanaImpresion.document.close();
  };

  const formatearFechaCorta = (fechaStr: string) => {
    // Convierte "2026-11-19 04:52" -> "19/11/26 04:52" o "2026-11-19" -> "19/11/26"
    const partes = fechaStr.trim().split(' ');
    const fecha = partes[0]?.split('-');
    if (fecha && fecha.length === 3) {
      const anioCorto = fecha[0].slice(-2);
      return `${fecha[2]}/${fecha[1]}/${anioCorto}${partes[1] ? ` ${partes[1]}` : ''}`;
    }
    return fechaStr;
  };

  const formatearSoloFecha = (fechaStr: string) => {
    // Convierte "2026-11-19 04:52" -> "19/11/2026" (sin hora)
    const soloFecha = fechaStr.trim().split(' ')[0];
    const partes = soloFecha?.split('-');
    if (partes && partes.length === 3) {
      return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    return soloFecha || fechaStr;
  };

  // Renderizado del encabezado de la empresa
  const renderCabeceraEmpresa = (esTicket: boolean) => (
    <div
      className={
        esTicket
          ? 'text-center border-b border-dashed border-stone-300 pb-2 space-y-0.5'
          : 'flex items-start justify-between border-b-2 border-stone-800 pb-4 gap-4'
      }
    >
      <div className={esTicket ? 'flex flex-col items-center gap-1' : 'flex items-center gap-3.5'}>
        {empresa.logo_url ? (
          <img
            src={empresa.logo_url}
            alt={empresa.nombre_comercial}
            className={
              esTicket
                ? 'w-11 h-11 object-contain rounded-lg border border-stone-200 mx-auto'
                : 'w-16 h-16 object-contain rounded-xl border border-stone-200 shrink-0'
            }
          />
        ) : (
          <div
            className={
              esTicket
                ? 'w-9 h-9 rounded-lg bg-stone-900 text-white flex items-center justify-center mx-auto'
                : 'w-14 h-14 rounded-xl bg-stone-900 text-white flex items-center justify-center shrink-0'
            }
          >
            <Building2 className={esTicket ? 'w-4 h-4' : 'w-7 h-7'} />
          </div>
        )}
        <div className={esTicket ? 'text-center' : 'text-left'}>
          <h2 className={`font-black text-stone-900 uppercase leading-tight ${esTicket ? 'text-xs' : 'text-lg'}`}>
            {empresa.nombre_comercial}
          </h2>
          <div className="font-mono font-bold text-[11px] text-stone-700">
            RIF: {empresa.rif} • Tel: {empresa.telefono_contacto}
          </div>
          <div className="text-[10px] text-stone-500 max-w-md leading-tight">
            {empresa.direccion_fiscal}
            {empresa.correo_instagram ? ` • ${empresa.correo_instagram}` : ''}
          </div>
        </div>
      </div>

      {!esTicket && (
        <div className="text-right shrink-0 space-y-0.5">
          <span className="inline-block px-2.5 py-0.5 rounded bg-stone-900 text-white font-black text-[11px] uppercase tracking-wider">
            {documento.tipo === 'VENTA'
              ? documento.venta.modalidad === 'CONTADO'
                ? 'Factura / Nota de Entrega'
                : `Comprobante de ${documento.venta.modalidad}`
              : documento.tipo === 'ABONO'
              ? 'Recibo de Abono'
              : 'Orden de Entrada / Compra'}
          </span>
          <div className="font-mono font-black text-base text-orange-600 pt-1">
            N°{' '}
            {documento.tipo === 'VENTA'
              ? documento.venta.numero_control
              : documento.tipo === 'ABONO'
              ? documento.pago.id
              : documento.compra.codigo_compra}
          </div>
          <div className="text-[11px] text-stone-500">
            Fecha:{' '}
            {documento.tipo === 'VENTA'
              ? documento.venta.fecha_venta
              : documento.tipo === 'ABONO'
              ? documento.pago.fecha_pago
              : documento.compra.fecha_compra}
          </div>
          <div className="text-[11px] font-bold text-stone-700">
            Tasa {etiquetaBase}: Bs.{' '}
            {(documento.tipo === 'VENTA'
              ? documento.venta.tasa_bcv_snapshot
              : documento.tipo === 'ABONO'
              ? documento.pago.tasa_bcv_snapshot
              : documento.compra.tasa_bcv_snapshot
            ).toFixed(2)}
          </div>
        </div>
      )}
    </div>
  );

  // =========================================================================
  // CONTENIDO 1: FACTURA / NOTA DE ENTREGA DE VENTA POS
  // =========================================================================
  const renderContenidoVenta = (venta: Venta, esTicket: boolean) => {
    const clienteObj = clientes.find((c) => c.id === venta.cliente_id);
    const tasaBcv = venta.tasa_bcv_snapshot;
    const abonadoVes = redondear2(venta.monto_abonado_usd * tasaBcv);
    const pendienteVes = redondear2(venta.saldo_pendiente_usd * tasaBcv);

    return (
      <div className={`${esTicket ? 'space-y-2' : 'space-y-3'} text-xs text-stone-800`}>
        {renderCabeceraEmpresa(esTicket)}

        {venta.estado === 'ANULADA' && (
          <div
            className={`border-2 border-red-600 bg-red-50 text-red-700 rounded-lg text-center ${
              esTicket ? 'p-1.5' : 'p-2.5'
            }`}
          >
            <div className={`font-black uppercase tracking-widest ${esTicket ? 'text-xs' : 'text-sm'}`}>
              FACTURA ANULADA
            </div>
            {venta.motivo_anulacion && (
              <div className="text-[10px] font-semibold text-red-600 mt-0.5">
                Motivo: {venta.motivo_anulacion}
                {venta.fecha_anulacion ? ` • ${venta.fecha_anulacion}` : ''}
              </div>
            )}
          </div>
        )}

        {/* Datos del Documento y Cliente */}
        {esTicket ? (
          <div className="border-b border-dashed border-stone-300 pb-1.5 space-y-0.5 text-[11px]">
            <div className="flex justify-between font-bold">
              <span>
                {venta.modalidad === 'CONTADO' ? 'NOTA DE ENTREGA' : `VENTA A ${venta.modalidad}`}
              </span>
              <span className="font-mono text-stone-900">{venta.numero_control}</span>
            </div>
            <div className="flex justify-between text-[10px] text-stone-500">
              <span>Fecha: {formatearFechaCorta(venta.fecha_venta)}</span>
              <span>
                Tasa {etiquetaBase}: Bs. {tasaBcv.toFixed(2)}
              </span>
            </div>
            <div className="text-[10px] text-stone-700 truncate">
              <strong>Cliente:</strong> {venta.cliente_nombre}
              {clienteObj && !clienteObj.es_cliente_general ? ` (${clienteObj.cedula_rif})` : ''}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs">
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-stone-400 block">
                Datos del Cliente
              </span>
              <div className="font-bold text-stone-900 text-sm">{venta.cliente_nombre}</div>
              <div className="text-stone-600 font-mono">
                CI / RIF: {clienteObj?.cedula_rif || 'V-00000000'}
              </div>
              {clienteObj?.direccion && (
                <div className="text-stone-500">Dirección: {clienteObj.direccion}</div>
              )}
            </div>
            <div className="space-y-0.5 text-right">
              <span className="text-[10px] uppercase font-bold text-stone-400 block">
                Condición de Operación
              </span>
              <div className="font-bold text-stone-900">Modalidad: {venta.modalidad}</div>
              <div className="text-stone-600">Atendido por: {venta.usuario_nombre}</div>
              {venta.fecha_vencimiento && (
                <div className="text-orange-700 font-semibold">
                  Vencimiento: {venta.fecha_vencimiento}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tabla de Productos (Dual: $ BCV y Bs.) */}
        {esTicket ? (
          <div className="border-b border-dashed border-stone-300 pb-2.5 space-y-2">
            <div className="flex justify-between text-[10px] font-bold uppercase text-stone-500 border-b border-stone-200 pb-1">
              <span>Cant. / Descripción</span>
              <span>Subtotal ({simboloBase} / Bs)</span>
            </div>
            {venta.detalles.map((d, i) => {
              const subVes = redondear2(d.subtotal_nominal_usd * tasaBcv);
              const unitVes = redondear2(d.precio_nominal_usd * tasaBcv);
              return (
                <div key={i} className="flex justify-between items-start gap-3 text-[11px]">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-stone-900">
                      {d.cantidad}x {d.producto_nombre}
                    </div>
                    <div className="text-[10px] text-stone-500">
                      {d.nombre_variante} ({d.sku})
                      {d.cantidad > 1
                        ? ` • ${formatearUsd(d.precio_nominal_usd)} (${formatearVes(unitVes)}) c/u`
                        : ''}
                    </div>
                  </div>
                  <div className="text-right shrink-0 whitespace-nowrap">
                    <div className="font-black text-stone-900">
                      {formatearUsd(d.subtotal_nominal_usd)}
                    </div>
                    <div className="text-[10px] font-semibold text-stone-600">
                      {formatearVes(subVes)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b-2 border-stone-800 text-stone-600 uppercase text-[10px]">
                <th className="py-2 px-2">Código</th>
                <th className="py-2 px-2">Descripción / Variante</th>
                <th className="py-2 px-2 text-center">Cant.</th>
                <th className="py-2 px-2 text-right">Precio Unit. ($ / Bs)</th>
                <th className="py-2 px-2 text-right">Subtotal ($ / Bs)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 border-b border-stone-300">
              {venta.detalles.map((d, i) => {
                const unitVes = redondear2(d.precio_nominal_usd * tasaBcv);
                const subVes = redondear2(d.subtotal_nominal_usd * tasaBcv);
                return (
                  <tr key={i}>
                    <td className="py-2 px-2 font-mono text-[11px] text-stone-600">{d.sku}</td>
                    <td className="py-2 px-2">
                      <div className="font-bold text-stone-900">{d.producto_nombre}</div>
                      <div className="text-[11px] text-stone-500">{d.nombre_variante}</div>
                    </td>
                    <td className="py-2 px-2 text-center font-bold">{d.cantidad}</td>
                    <td className="py-2 px-2 text-right">
                      <div className="font-semibold text-stone-900">
                        {formatearUsd(d.precio_nominal_usd)}
                      </div>
                      <div className="text-[10px] text-stone-500">{formatearVes(unitVes)}</div>
                    </td>
                    <td className="py-2 px-2 text-right">
                      <div className="font-black text-stone-900">
                        {formatearUsd(d.subtotal_nominal_usd)}
                      </div>
                      <div className="text-[10px] font-semibold text-stone-600">
                        {formatearVes(subVes)}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {/* Totales Duales ($ BCV y Bolívares Bs.) Compactos */}
        <div className="bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-2 space-y-1">
          {venta.descuento_nominal_usd > 0 && (
            <div className="flex justify-between text-[11px] text-stone-600">
              <span>Descuento:</span>
              <span className="whitespace-nowrap">-{formatearUsd(venta.descuento_nominal_usd)}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="font-black text-stone-900 text-xs uppercase">
              Total ({etiquetaBase}):
            </span>
            <span className="font-black text-stone-900 text-sm sm:text-base whitespace-nowrap">
              {formatearUsd(venta.total_nominal_usd)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-stone-200 pt-1">
            <span className="font-bold text-stone-700 text-[11px] uppercase">
              Total Bs. (Tasa {tasaBcv.toFixed(2)}):
            </span>
            <span className="font-black text-orange-700 text-xs sm:text-sm whitespace-nowrap">
              {formatearVes(venta.total_equivalente_ves)}
            </span>
          </div>

          {venta.modalidad !== 'CONTADO' && (
            <div className="pt-1 border-t border-dashed border-stone-300 space-y-0.5 text-[11px]">
              <div className="flex items-center justify-between gap-2 text-emerald-700 font-bold">
                <span>Abonado:</span>
                <span className="whitespace-nowrap text-right">
                  {formatearUsd(venta.monto_abonado_usd)} ({formatearVes(abonadoVes)})
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-orange-700 font-black">
                <span>Pendiente:</span>
                <span className="whitespace-nowrap text-right">
                  {formatearUsd(venta.saldo_pendiente_usd)} ({formatearVes(pendienteVes)})
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Desglose de Pagos Recibidos (Tabla ultra-compacta de 1 línea por pago) */}
        <div className="space-y-1">
          <div className="text-[10px] font-bold uppercase text-stone-500">
            Pagos Recibidos ({venta.pagos.length})
          </div>
          <div className="border border-stone-200 rounded-lg divide-y divide-stone-100 bg-white overflow-hidden">
            {venta.pagos.map((p) => {
              const eqVes =
                p.monto_recibido_ves || redondear2(p.monto_nominal_usd * p.tasa_bcv_snapshot);
              const metodoCorto = p.metodo_nombre.replace(/\s*\([^)]*\)/g, '');
              return (
                <div
                  key={p.id}
                  className="px-2 py-1 flex items-center justify-between gap-1.5 text-[10px] leading-tight"
                >
                  <div className="min-w-0 flex-1 truncate">
                    <strong className="text-stone-900">{metodoCorto}</strong>
                    <span className="text-stone-400 font-mono ml-1.5">
                      {formatearSoloFecha(p.fecha_pago)}
                    </span>
                  </div>
                  <div className="font-bold whitespace-nowrap shrink-0 text-right">
                    {p.moneda === 'VES' ? (
                      <span className="text-orange-700">
                        {formatearVes(eqVes)}{' '}
                        <span className="text-stone-500 font-normal">
                          ({formatearUsd(p.monto_nominal_usd)})
                        </span>
                      </span>
                    ) : (
                      <span className="text-stone-900">
                        {formatearUsd(p.monto_nominal_usd)}{' '}
                        <span className="text-stone-500 font-normal">({formatearVes(eqVes)})</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pie de Factura */}
        {empresa.mensaje_pie_factura && (
          <div className="pt-1.5 border-t border-dashed border-stone-300 text-center text-[10px] text-stone-500 leading-tight">
            {empresa.mensaje_pie_factura}
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // CONTENIDO 2: COMPROBANTE DE ABONO DE CUENTA POR COBRAR
  // =========================================================================
  const renderContenidoAbono = (
    venta: Venta,
    pago: PagoVenta,
    saldoAnteriorUsd: number,
    esTicket: boolean
  ) => {
    const tasaBcv = pago.tasa_bcv_snapshot;
    const saldoAnteriorVes = redondear2(saldoAnteriorUsd * tasaBcv);
    const abonoVes = pago.monto_recibido_ves || redondear2(pago.monto_nominal_usd * tasaBcv);
    const nuevoSaldoVes = redondear2(venta.saldo_pendiente_usd * tasaBcv);

    return (
      <div className="space-y-3 text-xs text-stone-800">
        {renderCabeceraEmpresa(esTicket)}

        <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 space-y-1.5">
          <div className="flex justify-between">
            <span className="text-stone-500">Comprobante de Abono:</span>
            <strong className="font-mono text-stone-900">{pago.id}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Cuenta / Venta Asociada:</span>
            <strong className="font-mono text-orange-600">
              {venta.numero_control} ({venta.modalidad})
            </strong>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Cliente:</span>
            <strong className="text-stone-900">{venta.cliente_nombre}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Fecha y Tasa BCV del Abono:</span>
            <strong className="text-stone-800">
              {pago.fecha_pago} • Bs. {tasaBcv.toFixed(2)} / $
            </strong>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Método de Pago:</span>
            <strong className="text-stone-900">
              {pago.metodo_nombre}
              {pago.referencia_bancaria ? ` (Ref: ${pago.referencia_bancaria})` : ''}
            </strong>
          </div>
        </div>

        {/* Resumen de Saldos Dual ($ BCV y Bs.) */}
        <div className="border border-stone-300 rounded-xl p-3 space-y-2">
          <div className="flex justify-between text-xs text-stone-600">
            <span>Deuda Anterior:</span>
            <span className="font-bold">
              {formatearUsd(saldoAnteriorUsd)} ({formatearVes(saldoAnteriorVes)})
            </span>
          </div>

          <div className="flex justify-between items-center border-y border-stone-200 py-2">
            <span className="font-black text-emerald-700 uppercase">Abono Recibido Hoy:</span>
            <div className="text-right">
              <div className="font-black text-emerald-700 text-base">
                +{formatearUsd(pago.monto_nominal_usd)} BCV
              </div>
              <div className="font-bold text-stone-700 text-xs">{formatearVes(abonoVes)}</div>
            </div>
          </div>

          <div className="flex justify-between items-center pt-0.5">
            <span className="font-black text-stone-900 uppercase">Nuevo Saldo Pendiente:</span>
            <div className="text-right">
              <div className="font-black text-orange-700 text-sm">
                {formatearUsd(venta.saldo_pendiente_usd)}
              </div>
              <div className="text-[11px] font-semibold text-stone-600">
                {formatearVes(nuevoSaldoVes)}
              </div>
            </div>
          </div>
        </div>

        {/* Historial completo de pagos de esta cuenta (Apartado / Crédito) en tabla compacta */}
        <div className="space-y-1">
          <div className="text-[10px] font-bold uppercase text-stone-500">
            Historial de Pagos ({venta.pagos.length})
          </div>
          <div className="border border-stone-200 rounded-lg divide-y divide-stone-100 bg-white overflow-hidden">
            {venta.pagos.map((p) => {
              const eqVes =
                p.monto_recibido_ves || redondear2(p.monto_nominal_usd * p.tasa_bcv_snapshot);
              const esEsteAbono = p.id === pago.id;
              const metodoCorto = p.metodo_nombre.replace(/\s*\([^)]*\)/g, '');
              return (
                <div
                  key={p.id}
                  className={`px-2 py-1 flex items-center justify-between gap-1.5 text-[10px] leading-tight ${
                    esEsteAbono ? 'bg-emerald-50/70' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1 truncate">
                    <strong className="text-stone-900">{metodoCorto}</strong>
                    <span className="text-stone-400 font-mono ml-1.5">
                      {formatearSoloFecha(p.fecha_pago)}
                    </span>
                  </div>
                  <div className="font-bold whitespace-nowrap shrink-0 text-right">
                    {p.moneda === 'VES' ? (
                      <span className="text-orange-700">
                        {formatearVes(eqVes)}{' '}
                        <span className="text-stone-500 font-normal">
                          ({formatearUsd(p.monto_nominal_usd)})
                        </span>
                      </span>
                    ) : (
                      <span className="text-stone-900">
                        {formatearUsd(p.monto_nominal_usd)}{' '}
                        <span className="text-stone-500 font-normal">({formatearVes(eqVes)})</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {empresa.mensaje_pie_factura && (
          <div className="pt-2 border-t border-dashed border-stone-300 text-center text-[11px] text-stone-500">
            {empresa.mensaje_pie_factura}
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // CONTENIDO 3: COMPROBANTE DE COMPRA / ENTRADA DE ALMACÉN
  // =========================================================================
  const renderContenidoCompra = (compra: CompraRegistrada, esTicket: boolean) => {
    const tasaBcv = compra.tasa_bcv_snapshot;
    const costoUnitVes = redondear2(compra.costo_unitario_usdt * tasaBcv);
    const totalVes = redondear2(compra.total_compra_usdt * tasaBcv);

    return (
      <div className="space-y-3 text-xs text-stone-800">
        {renderCabeceraEmpresa(esTicket)}

        <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 space-y-1">
          <div className="flex justify-between">
            <span className="text-stone-500">Código de Entrada:</span>
            <strong className="font-mono text-stone-900">{compra.codigo_compra}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Proveedor / Distribuidor:</span>
            <strong className="text-stone-900">{compra.proveedor_nombre}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">N° Factura Proveedor:</span>
            <strong className="font-mono text-stone-800">{compra.numero_factura || 'S/N'}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Fecha y Tasa BCV:</span>
            <strong className="text-stone-800">
              {compra.fecha_compra} • Bs. {tasaBcv.toFixed(2)}
            </strong>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Registrado por:</span>
            <strong className="text-stone-800">{compra.usuario_nombre}</strong>
          </div>
        </div>

        <div className="border border-stone-300 rounded-xl p-3 space-y-2">
          <div className="font-bold text-stone-900 text-sm">{compra.producto_nombre}</div>
          <div className="text-[11px] text-stone-500">
            SKU: <span className="font-mono font-bold">{compra.sku}</span> • {compra.nombre_variante}
          </div>

          <div className="border-t border-stone-200 pt-2 space-y-1">
            <div className="flex justify-between">
              <span className="text-stone-600">Cantidad Ingresada:</span>
              <strong className="text-emerald-700">+{compra.cantidad} unidades</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-600">Costo Unitario:</span>
              <strong className="text-stone-900">
                {formatearUsd(compra.costo_unitario_usdt)} ({formatearVes(costoUnitVes)})
              </strong>
            </div>
            <div className="flex justify-between items-center border-t border-stone-200 pt-1.5">
              <span className="font-black text-stone-900 uppercase">Total Compra:</span>
              <div className="text-right">
                <div className="font-black text-stone-900 text-base">
                  {formatearUsd(compra.total_compra_usdt)}
                </div>
                <div className="font-bold text-orange-700 text-xs">{formatearVes(totalVes)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const esTicket = formato === 'TICKET_80MM';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-stone-200 rounded-2xl max-w-3xl w-full p-4 sm:p-5 space-y-4 my-auto shadow-2xl max-h-[92vh] flex flex-col">
        {/* Barra Superior de Controles del Modal */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3 shrink-0">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="font-black text-stone-900 text-sm sm:text-base">
                {documento.tipo === 'VENTA'
                  ? 'Factura / Nota de Entrega Lista'
                  : documento.tipo === 'ABONO'
                  ? 'Comprobante de Abono Listo'
                  : 'Comprobante de Entrada de Almacén'}
              </h3>
              <p className="text-[11px] text-stone-500">
                Elige el formato y presiona «Imprimir / Guardar PDF»
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Selector de Formato: Ticket 80mm vs Hoja Carta / A4 */}
            <div className="inline-flex bg-stone-100 p-1 rounded-xl border border-stone-200 text-xs">
              <button
                type="button"
                onClick={() => setFormato('TICKET_80MM')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold transition ${
                  esTicket ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                Ticket 80mm
              </button>
              <button
                type="button"
                onClick={() => setFormato('CARTA_A4')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold transition ${
                  !esTicket ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Hoja Carta / A4
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Lienzo de Vista Previa del Documento */}
        <div className="flex-1 overflow-y-auto bg-stone-100/80 border border-stone-200/80 rounded-xl p-4 flex justify-center">
          <div
            ref={printAreaRef}
            className={`bg-white border border-stone-200/90 rounded-xl shadow-xs p-5 transition-all ${
              esTicket ? 'w-full max-w-[380px]' : 'w-full max-w-[720px]'
            }`}
          >
            {documento.tipo === 'VENTA' && renderContenidoVenta(documento.venta, esTicket)}
            {documento.tipo === 'ABONO' &&
              renderContenidoAbono(
                documento.venta,
                documento.pago,
                documento.saldoAnteriorUsd,
                esTicket
              )}
            {documento.tipo === 'COMPRA' && renderContenidoCompra(documento.compra, esTicket)}
          </div>
        </div>

        {/* Botones de Acción Inferior */}
        <div className="flex items-center justify-end gap-2.5 pt-1 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs transition"
          >
            Cerrar
          </button>
          <button
            type="button"
            onClick={handleImprimirPdf}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs flex items-center gap-2 shadow-xs transition"
          >
            <Printer className="w-4 h-4" />
            Imprimir / Guardar PDF
          </button>
        </div>
      </div>
    </div>
  );
};
