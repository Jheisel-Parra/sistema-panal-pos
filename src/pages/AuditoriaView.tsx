import React, { useMemo, useState } from 'react';
import { ShieldAlert, History, CheckCircle2, Search } from 'lucide-react';
import { usePanal } from '../context/PanalContext';

const formatearValoresAuditoria = (valores: Record<string, unknown>) => {
  return Object.entries(valores)
    .map(
      ([clave, valor]) =>
        `${clave}: ${typeof valor === 'object' ? JSON.stringify(valor) : String(valor)}`
    )
    .join(' • ');
};

export const AuditoriaView: React.FC = () => {
  const { bitacora, historialTasas } = usePanal();
  const [busqueda, setBusqueda] = useState('');

  const bitacoraFiltrada = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return bitacora;
    return bitacora.filter(
      (item) =>
        item.accion.toLowerCase().includes(q) ||
        item.entidad.toLowerCase().includes(q) ||
        item.entidad_id.toLowerCase().includes(q) ||
        item.usuario_nombre.toLowerCase().includes(q)
    );
  }, [bitacora, busqueda]);

  return (
    <div className="p-3 sm:p-5 max-w-[1440px] mx-auto w-full lg:h-[calc(100vh-64px)] flex flex-col">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0">
        {/* Registro de Actividad (8 columnas, altura completa) */}
        <div className="lg:col-span-8 bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-2xs flex flex-col min-h-[420px] lg:min-h-0">
          <div className="px-4 py-3 border-b border-stone-100 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <h1 className="font-bold text-stone-900 text-sm sm:text-base flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-orange-500" />
              Actividad del Sistema
              <span className="text-xs font-semibold text-stone-400">
                {bitacoraFiltrada.length} registros
              </span>
            </h1>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Filtrar acción, entidad o usuario..."
                className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:border-amber-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="divide-y divide-stone-100 flex-1 overflow-y-auto">
            {bitacoraFiltrada.length === 0 ? (
              <div className="p-8 text-center text-xs text-stone-400">
                No se encontraron eventos de auditoría con ese filtro.
              </div>
            ) : (
              bitacoraFiltrada.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 space-y-2 hover:bg-stone-50/60 transition text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-orange-700 font-bold text-[11px]">
                        {item.accion}
                      </span>
                      <span className="text-stone-600 font-semibold">
                        {item.entidad} #{item.entidad_id}
                      </span>
                    </div>
                    <div className="text-stone-400 text-[11px]">
                      {item.usuario_nombre} • {item.creado_en}
                    </div>
                  </div>

                  {(item.valores_anteriores || item.valores_nuevos) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {item.valores_anteriores && (
                        <div className="bg-stone-50 border border-stone-200 rounded-xl p-2.5 font-mono text-[11px] text-stone-600 break-words">
                          <span className="text-[10px] uppercase text-stone-400 font-sans font-bold block mb-0.5">
                            Antes
                          </span>
                          {formatearValoresAuditoria(item.valores_anteriores)}
                        </div>
                      )}
                      {item.valores_nuevos && (
                        <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-2.5 font-mono text-[11px] text-stone-800 break-words">
                          <span className="text-[10px] uppercase text-orange-600 font-sans font-bold block mb-0.5">
                            Nuevo
                          </span>
                          {formatearValoresAuditoria(item.valores_nuevos)}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Historial de Tasas de Cambio (4 columnas, altura completa) */}
        <div className="lg:col-span-4 bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-2xs flex flex-col min-h-[360px] lg:min-h-0">
          <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between shrink-0">
            <h2 className="font-bold text-stone-900 text-sm sm:text-base flex items-center gap-2">
              <History className="w-4 h-4 text-orange-500" />
              Historial de Tasas
              <span className="text-xs font-semibold text-stone-400">
                {historialTasas.length}
              </span>
            </h2>
          </div>

          <div className="p-3.5 space-y-2.5 flex-1 overflow-y-auto">
            {historialTasas.map((t, idx) => (
              <div
                key={t.id}
                className={`rounded-xl border p-3 text-xs space-y-1 ${
                  idx === 0
                    ? 'bg-amber-50/70 border-amber-300'
                    : 'bg-stone-50 border-stone-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-stone-900">
                    BCV: Bs.{t.tasa_bcv_ves.toFixed(2)} • USDT: Bs.{t.tasa_usdt_ves.toFixed(2)}
                  </span>
                  {idx === 0 && (
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md font-bold flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> Activa
                    </span>
                  )}
                </div>
                <div className="text-orange-700 font-semibold text-[11px]">
                  Brecha: +{t.brecha_porcentaje.toFixed(1)}% •{' '}
                  {t.fuente === 'API_AUTOMATICA' ? 'API' : 'Manual'}
                </div>
                {t.observacion && (
                  <div className="text-stone-500 text-[11px]">{t.observacion}</div>
                )}
                <div className="text-[10px] text-stone-400">{t.creado_en}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
