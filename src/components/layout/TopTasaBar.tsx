import React, { useState } from 'react';
import {
  RefreshCw,
  Edit3,
  Check,
  X,
} from 'lucide-react';
import { usePanal } from '../../context/PanalContext';
import { bloquearSignoNegativo, validarTasasCambiarias } from '../../validations';

export const TopTasaBar: React.FC = () => {
  const {
    tasaActiva,
    monedaBasePrecios,
    actualizarTasas,
    sincronizarTasasConApiReal,
  } = usePanal();

  const dolarBcvOficial = tasaActiva.tasa_dolar_bcv_oficial_ves || tasaActiva.tasa_bcv_ves;
  const euroBcvOficial = tasaActiva.tasa_euro_bcv_ves || dolarBcvOficial * 1.08;

  const [modalAbierto, setModalAbierto] = useState(false);
  const [bcvInput, setBcvInput] = useState(String(dolarBcvOficial));
  const [usdtInput, setUsdtInput] = useState(String(tasaActiva.tasa_usdt_ves));
  const [obsInput, setObsInput] = useState('');
  const [errorTasa, setErrorTasa] = useState<string | null>(null);
  const [sincronizando, setSincronizando] = useState(false);

  const abrirModal = () => {
    setBcvInput(String(dolarBcvOficial));
    setUsdtInput(String(tasaActiva.tasa_usdt_ves));
    setObsInput('');
    setErrorTasa(null);
    setModalAbierto(true);
  };

  const guardarManual = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorTasa(null);
    const validacion = validarTasasCambiarias(bcvInput, usdtInput);
    if (!validacion.valido) {
      setErrorTasa(validacion.error);
      return;
    }
    actualizarTasas(
      parseFloat(bcvInput),
      parseFloat(usdtInput),
      'MANUAL',
      obsInput.trim() || 'Ajuste manual'
    );
    setModalAbierto(false);
  };

  const simularSyncApi = async () => {
    setSincronizando(true);
    await sincronizarTasasConApiReal();
    setSincronizando(false);
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-stone-200/80 px-3 py-2 lg:px-6">
        <div className="flex items-center justify-between gap-2">
          {/* Píldoras Minimalistas de Tasas (Solo lectura) */}
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto">
            <div
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 whitespace-nowrap border ${
                monedaBasePrecios === 'USD_BCV'
                  ? 'bg-emerald-50 border-emerald-300 text-stone-900'
                  : 'bg-stone-100 border-transparent text-stone-600'
              }`}
            >
              {monedaBasePrecios === 'USD_BCV' && (
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
              )}
              <span className="text-[11px] font-medium">USD BCV:</span>
              <span className="text-xs sm:text-sm font-black">
                Bs. {dolarBcvOficial.toFixed(2)}
              </span>
            </div>

            <div
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 whitespace-nowrap border ${
                monedaBasePrecios === 'EUR_BCV'
                  ? 'bg-emerald-50 border-emerald-300 text-stone-900'
                  : 'bg-stone-100 border-transparent text-stone-600'
              }`}
            >
              {monedaBasePrecios === 'EUR_BCV' && (
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
              )}
              <span className="text-[11px] font-medium">EUR BCV:</span>
              <span className="text-xs sm:text-sm font-black">
                Bs. {euroBcvOficial.toFixed(2)}
              </span>
            </div>

            <div
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 whitespace-nowrap border ${
                monedaBasePrecios === 'USDT'
                  ? 'bg-emerald-50 border-emerald-300 text-stone-900'
                  : 'bg-amber-50 border-amber-200 text-orange-700'
              }`}
            >
              {monedaBasePrecios === 'USDT' && (
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
              )}
              <span className="text-[11px] font-medium">USDT:</span>
              <span className="text-xs sm:text-sm font-black">
                Bs. {tasaActiva.tasa_usdt_ves.toFixed(2)}
              </span>
            </div>

            <span className="hidden md:inline-flex text-xs font-bold text-stone-500 bg-stone-100 px-2 py-1 rounded-lg">
              Brecha +{tasaActiva.brecha_porcentaje.toFixed(1)}%
            </span>

            <div className="flex items-center gap-1">
              <button
                onClick={simularSyncApi}
                disabled={sincronizando}
                className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-600 transition"
                title="Sincronizar tasas BCV/USDT"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${sincronizando ? 'animate-spin text-amber-600' : ''}`} />
              </button>
              <button
                onClick={abrirModal}
                className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white transition text-xs font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <Edit3 className="w-3 h-3" />
                <span className="hidden sm:inline">Tasa</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Modal Ajuste Manual de Tasas */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-sm w-full p-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-stone-100">
              <h3 className="font-bold text-stone-900 text-sm">Ajustar Tasas del Día</h3>
              <button onClick={() => setModalAbierto(false)} className="text-stone-400 hover:text-stone-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={guardarManual} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-stone-500 mb-1 font-medium">
                    BCV Oficial (Bs) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={bcvInput}
                    onChange={(e) => {
                      if (e.target.value.startsWith('-')) return;
                      setErrorTasa(null);
                      setBcvInput(e.target.value);
                    }}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-stone-900 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs text-amber-700 mb-1 font-medium">
                    USDT Paralelo (Bs) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={usdtInput}
                    onChange={(e) => {
                      if (e.target.value.startsWith('-')) return;
                      setErrorTasa(null);
                      setUsdtInput(e.target.value);
                    }}
                    className="w-full bg-amber-50 border border-amber-300 rounded-xl px-3 py-2 text-orange-700 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-stone-500 mb-1">Nota (Opcional)</label>
                <input
                  type="text"
                  placeholder="Ej: Tasa tarde"
                  value={obsInput}
                  onChange={(e) => setObsInput(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900"
                />
              </div>

              {errorTasa && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-xs font-bold text-red-700">
                  {errorTasa}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="px-3 py-2 rounded-xl bg-stone-100 text-stone-600 font-semibold text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
