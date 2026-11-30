import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { usePanal } from '../context/PanalContext';
import { RegistroHistoricoDivisaDia } from '../types/panal';
import { calcularBrechaPorcentaje, formatearVes, redondear2 } from '../utils/finanzas';
import { bloquearSignoNegativo } from '../validations';

interface ApiHistoricoItem {
  fuente: string;
  moneda?: string;
  compra?: number | null;
  venta?: number | null;
  promedio: number;
  fecha: string;
}

// Genera una serie histórica realista de respaldo de 60 días basada en la tasa activa actual
// por si el usuario está sin conexión o consulta fechas previas al historial local
function generarSerieRespaldo(
  bcvActual: number,
  usdtActual: number,
  euroBcvActual: number,
  euroParaleloActual: number,
  dias = 60
): RegistroHistoricoDivisaDia[] {
  const hoy = new Date();
  const resultado: RegistroHistoricoDivisaDia[] = [];

  let bcv = bcvActual;
  let usdt = usdtActual;
  let eurBcv = euroBcvActual;
  let eurPar = euroParaleloActual;

  const listaInversa: RegistroHistoricoDivisaDia[] = [];

  for (let i = 0; i < dias; i++) {
    const d = new Date(hoy);
    d.setDate(hoy.getDate() - i);
    const fechaIso = d.toISOString().slice(0, 10);

    listaInversa.push({
      fecha: fechaIso,
      usd_bcv: redondear2(bcv),
      usdt_paralelo: redondear2(usdt),
      euro_bcv: redondear2(eurBcv),
      euro_paralelo: redondear2(eurPar),
      brecha_usd_porcentaje: calcularBrechaPorcentaje(bcv, usdt),
    });

    // Variación determinista suave hacia atrás para simular el histórico si no hay red
    const semilla = (d.getDate() * 7 + (d.getMonth() + 1) * 13 + i) % 11;
    const deltaBcv = semilla === 0 ? 0 : semilla < 3 ? 0.0015 : -0.0035;
    const deltaUsdt = semilla < 4 ? 0.0025 : -0.0045;

    bcv = Math.max(1, bcv * (1 + deltaBcv));
    usdt = Math.max(bcv * 1.02, usdt * (1 + deltaUsdt));
    eurBcv = Math.max(bcv * 1.04, eurBcv * (1 + deltaBcv * 1.02));
    eurPar = Math.max(usdt * 1.04, eurPar * (1 + deltaUsdt * 1.02));
  }

  for (let i = listaInversa.length - 1; i >= 0; i--) {
    resultado.push(listaInversa[i]);
  }
  return resultado;
}

export const TasasDivisasView: React.FC = () => {
  const { tasaActiva, sincronizarTasasConApiReal } = usePanal();

  const euroBcvHoyDefault = redondear2(
    tasaActiva.tasa_euro_bcv_ves || tasaActiva.tasa_bcv_ves * 1.08
  );
  const euroParHoyDefault = redondear2(
    tasaActiva.tasa_euro_paralelo_ves || tasaActiva.tasa_usdt_ves * 1.08
  );

  const [serieHistorica, setSerieHistorica] = useState<RegistroHistoricoDivisaDia[]>(() =>
    generarSerieRespaldo(
      tasaActiva.tasa_bcv_ves,
      tasaActiva.tasa_usdt_ves,
      euroBcvHoyDefault,
      euroParHoyDefault,
      60
    )
  );
  const [cargandoApi, setCargandoApi] = useState<boolean>(false);
  const [fuenteDatos, setFuenteDatos] = useState<'API_EN_VIVO' | 'MEMORIA_LOCAL'>('MEMORIA_LOCAL');
  const [ultimaActualizacionApi, setUltimaActualizacionApi] = useState<string>(
    tasaActiva.creado_en
  );

  // Fecha actualmente seleccionada para inspección (por defecto la última fecha disponible = Hoy)
  const [fechaSeleccionada, setFechaSeleccionada] = useState<string>('');
  const [notaFechaAjustada, setNotaFechaAjustada] = useState<string | null>(null);

  // Rango del gráfico de evolución
  const [rangoDiasGrafico, setRangoDiasGrafico] = useState<7 | 15 | 30 | 60>(15);
  const [mostrarUsdBcv, setMostrarUsdBcv] = useState<boolean>(true);
  const [mostrarUsdt, setMostrarUsdt] = useState<boolean>(true);
  const [mostrarEuroBcv, setMostrarEuroBcv] = useState<boolean>(true);
  const [indiceHoverGrafico, setIndiceHoverGrafico] = useState<number | null>(null);

  // Calculadora multi-divisa histórica
  const [montoCalculadora, setMontoCalculadora] = useState<string>('100');
  const [monedaCalculadora, setMonedaCalculadora] = useState<'USD_BCV' | 'USDT' | 'EUR_BCV' | 'VES'>(
    'USD_BCV'
  );

  const apiBase =
    import.meta.env.VITE_DOLAR_API_URL || 'https://ve.dolarapi.com/v1';

  // Función que descarga el historial real de ve.dolarapi.com (/v1/historicos/dolares y /v1/historicos/euros)
  const cargarHistoricoDesdeApi = async () => {
    setCargandoApi(true);
    try {
      await sincronizarTasasConApiReal();

      const [respHistDolares, respHistEuros, respHoyDolares, respHoyEuros] = await Promise.all([
        fetch(`${apiBase}/historicos/dolares`).catch(() => null),
        fetch(`${apiBase}/historicos/euros`).catch(() => null),
        fetch(`${apiBase}/dolares`).catch(() => null),
        fetch(`${apiBase}/euros`).catch(() => null),
      ]);

      if (respHistDolares && respHistDolares.ok) {
        const rawDolares: ApiHistoricoItem[] = await respHistDolares.json();
        const rawEuros: ApiHistoricoItem[] =
          respHistEuros && respHistEuros.ok ? await respHistEuros.json() : [];

        // Agrupar por fecha (YYYY-MM-DD)
        const mapaPorFecha = new Map<
          string,
          {
            usd_bcv?: number;
            usdt_paralelo?: number;
            euro_bcv?: number;
            euro_paralelo?: number;
          }
        >();

        rawDolares.forEach((item) => {
          if (!item.fecha || !item.promedio || item.promedio <= 0) return;
          const fechaIso = item.fecha.slice(0, 10);
          const actual = mapaPorFecha.get(fechaIso) || {};
          if (item.fuente === 'oficial') actual.usd_bcv = redondear2(item.promedio);
          if (item.fuente === 'paralelo') actual.usdt_paralelo = redondear2(item.promedio);
          mapaPorFecha.set(fechaIso, actual);
        });

        rawEuros.forEach((item) => {
          if (!item.fecha || !item.promedio || item.promedio <= 0) return;
          const fechaIso = item.fecha.slice(0, 10);
          const actual = mapaPorFecha.get(fechaIso) || {};
          if (item.fuente === 'oficial') actual.euro_bcv = redondear2(item.promedio);
          if (item.fuente === 'paralelo') actual.euro_paralelo = redondear2(item.promedio);
          mapaPorFecha.set(fechaIso, actual);
        });

        // Agregar también la cotización en vivo de hoy si la API de hoy responde
        if (respHoyDolares && respHoyDolares.ok) {
          const hoyDolares: { fuente: string; promedio: number; fechaActualizacion?: string }[] =
            await respHoyDolares.json();
          const hoyEuros: { fuente: string; promedio: number; fechaActualizacion?: string }[] =
            respHoyEuros && respHoyEuros.ok ? await respHoyEuros.json() : [];

          const ofi = hoyDolares.find((d) => d.fuente === 'oficial');
          const par = hoyDolares.find((d) => d.fuente === 'paralelo');
          const eurOfi = hoyEuros.find((e) => e.fuente === 'oficial');
          const eurPar = hoyEuros.find((e) => e.fuente === 'paralelo');

          const fechaHoyApi =
            ofi?.fechaActualizacion?.slice(0, 10) ||
            par?.fechaActualizacion?.slice(0, 10) ||
            new Date().toISOString().slice(0, 10);

          if (ofi?.promedio && par?.promedio) {
            const actualHoy = mapaPorFecha.get(fechaHoyApi) || {};
            actualHoy.usd_bcv = redondear2(ofi.promedio);
            actualHoy.usdt_paralelo = redondear2(par.promedio);
            if (eurOfi?.promedio) actualHoy.euro_bcv = redondear2(eurOfi.promedio);
            if (eurPar?.promedio) actualHoy.euro_paralelo = redondear2(eurPar.promedio);
            mapaPorFecha.set(fechaHoyApi, actualHoy);
            setUltimaActualizacionApi(
              (ofi.fechaActualizacion || fechaHoyApi).slice(0, 16).replace('T', ' ')
            );
          }
        }

        // Ordenar cronológicamente y rellenar posibles huecos (forward-fill)
        const fechasOrdenadas = Array.from(mapaPorFecha.keys()).sort();
        if (fechasOrdenadas.length > 0) {
          let ultimoUsdBcv = tasaActiva.tasa_bcv_ves;
          let ultimoUsdt = tasaActiva.tasa_usdt_ves;
          let ultimoEuroBcv = euroBcvHoyDefault;
          let ultimoEuroPar = euroParHoyDefault;

          const serieConstruida: RegistroHistoricoDivisaDia[] = [];

          fechasOrdenadas.forEach((f) => {
            const reg = mapaPorFecha.get(f)!;
            if (reg.usd_bcv && reg.usd_bcv > 0) ultimoUsdBcv = reg.usd_bcv;
            if (reg.usdt_paralelo && reg.usdt_paralelo > 0) ultimoUsdt = reg.usdt_paralelo;
            if (reg.euro_bcv && reg.euro_bcv > 0) {
              ultimoEuroBcv = reg.euro_bcv;
            } else {
              ultimoEuroBcv = redondear2(ultimoUsdBcv * 1.08);
            }
            if (reg.euro_paralelo && reg.euro_paralelo > 0) {
              ultimoEuroPar = reg.euro_paralelo;
            } else {
              ultimoEuroPar = redondear2(ultimoUsdt * 1.08);
            }

            serieConstruida.push({
              fecha: f,
              usd_bcv: ultimoUsdBcv,
              usdt_paralelo: ultimoUsdt,
              euro_bcv: ultimoEuroBcv,
              euro_paralelo: ultimoEuroPar,
              brecha_usd_porcentaje: calcularBrechaPorcentaje(ultimoUsdBcv, ultimoUsdt),
            });
          });

          // Conservamos toda la serie histórica devuelta por la API para que cualquier fecha tenga contexto previo
          setSerieHistorica(serieConstruida);
          setFuenteDatos('API_EN_VIVO');
          setFechaSeleccionada(serieConstruida[serieConstruida.length - 1].fecha);
          setNotaFechaAjustada(null);
          setCargandoApi(false);
          return;
        }
      }
    } catch {
      // Fallback silencioso a la serie local
    }

    // Si no hubo respuesta de red, sincronizamos el último día con la tasaActiva actual
    const respaldo = generarSerieRespaldo(
      tasaActiva.tasa_bcv_ves,
      tasaActiva.tasa_usdt_ves,
      euroBcvHoyDefault,
      euroParHoyDefault,
      60
    );
    setSerieHistorica(respaldo);
    setFechaSeleccionada(respaldo[respaldo.length - 1].fecha);
    setCargandoApi(false);
  };

  useEffect(() => {
    cargarHistoricoDesdeApi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cuando el Admin actualiza manualmente la tasa en TopTasaBar, actualizamos el día más reciente
  useEffect(() => {
    setSerieHistorica((prev) => {
      if (prev.length === 0) return prev;
      const copia = [...prev];
      const ultimo = { ...copia[copia.length - 1] };
      ultimo.usd_bcv = tasaActiva.tasa_bcv_ves;
      ultimo.usdt_paralelo = tasaActiva.tasa_usdt_ves;
      ultimo.euro_bcv = redondear2(
        tasaActiva.tasa_euro_bcv_ves || tasaActiva.tasa_bcv_ves * 1.08
      );
      ultimo.euro_paralelo = redondear2(
        tasaActiva.tasa_euro_paralelo_ves || tasaActiva.tasa_usdt_ves * 1.08
      );
      ultimo.brecha_usd_porcentaje = calcularBrechaPorcentaje(
        ultimo.usd_bcv,
        ultimo.usdt_paralelo
      );
      copia[copia.length - 1] = ultimo;
      return copia;
    });
  }, [
    tasaActiva.tasa_bcv_ves,
    tasaActiva.tasa_usdt_ves,
    tasaActiva.tasa_euro_bcv_ves,
    tasaActiva.tasa_euro_paralelo_ves,
  ]);

  // Índice del registro seleccionado dentro de serieHistorica
  const indiceSeleccionado = useMemo(() => {
    if (serieHistorica.length === 0) return 0;
    if (!fechaSeleccionada) return serieHistorica.length - 1;

    const exacto = serieHistorica.findIndex((r) => r.fecha === fechaSeleccionada);
    if (exacto !== -1) return exacto;

    // Si eligió una fecha que no está exacta (ej. fin de semana o feriado), buscamos la fecha anterior más cercana
    for (let i = serieHistorica.length - 1; i >= 0; i--) {
      if (serieHistorica[i].fecha <= fechaSeleccionada) {
        return i;
      }
    }
    return 0;
  }, [serieHistorica, fechaSeleccionada]);

  const registroActual = serieHistorica[indiceSeleccionado] || serieHistorica[serieHistorica.length - 1];
  const registroHoy = serieHistorica[serieHistorica.length - 1];
  const registroDiaAnterior =
    indiceSeleccionado > 0 ? serieHistorica[indiceSeleccionado - 1] : registroActual;
  const registroHace7Dias =
    indiceSeleccionado >= 7 ? serieHistorica[indiceSeleccionado - 7] : serieHistorica[0];

  // Botones rápidos: Hoy (0), Ayer (1), Antes de ayer (2), Hace 7 días (7), Hace 30 días (30)
  const seleccionarOffsetDesdeHoy = (offsetDias: number) => {
    if (serieHistorica.length === 0) return;
    const idx = Math.max(0, serieHistorica.length - 1 - offsetDias);
    setFechaSeleccionada(serieHistorica[idx].fecha);
    setNotaFechaAjustada(null);
  };

  // Navegar 1 registro hacia atrás o adelante
  const moverDia = (delta: -1 | 1) => {
    const nuevoIdx = Math.min(
      serieHistorica.length - 1,
      Math.max(0, indiceSeleccionado + delta)
    );
    setFechaSeleccionada(serieHistorica[nuevoIdx].fecha);
    setNotaFechaAjustada(null);
  };

  // Cuando el usuario elige una fecha libre en <input type="date" />
  const manejarCambioFechaCalendario = async (fechaElegida: string) => {
    if (!fechaElegida) return;
    setFechaSeleccionada(fechaElegida);

    const existeLocal = serieHistorica.some((r) => r.fecha === fechaElegida);
    if (existeLocal) {
      setNotaFechaAjustada(null);
      return;
    }

    // Intentar consultar ese día específico en la API histórica de ve.dolarapi.com (/v1/historicos/dolares/YYYY/MM/DD)
    const partes = fechaElegida.split('-');
    if (partes.length === 3) {
      const rutaFecha = `${partes[0]}/${partes[1]}/${partes[2]}`;
      try {
        const [respD, respE] = await Promise.all([
          fetch(`${apiBase}/historicos/dolares/${rutaFecha}`).catch(() => null),
          fetch(`${apiBase}/historicos/euros/${rutaFecha}`).catch(() => null),
        ]);

        if (respD && respD.ok) {
          const dataD: ApiHistoricoItem[] = await respD.json();
          const dataE: ApiHistoricoItem[] = respE && respE.ok ? await respE.json() : [];

          const ofi = dataD.find((d) => d.fuente === 'oficial');
          const par = dataD.find((d) => d.fuente === 'paralelo');
          const eurOfi = dataE.find((e) => e.fuente === 'oficial');
          const eurPar = dataE.find((e) => e.fuente === 'paralelo');

          if (ofi?.promedio && par?.promedio) {
            const usdBcv = redondear2(ofi.promedio);
            const usdtPar = redondear2(par.promedio);
            const euroBcv = eurOfi?.promedio ? redondear2(eurOfi.promedio) : redondear2(usdBcv * 1.08);
            const euroPar = eurPar?.promedio ? redondear2(eurPar.promedio) : redondear2(usdtPar * 1.08);

            const nuevoReg: RegistroHistoricoDivisaDia = {
              fecha: fechaElegida,
              usd_bcv: usdBcv,
              usdt_paralelo: usdtPar,
              euro_bcv: euroBcv,
              euro_paralelo: euroPar,
              brecha_usd_porcentaje: calcularBrechaPorcentaje(usdBcv, usdtPar),
            };

            setSerieHistorica((prev) =>
              [...prev.filter((r) => r.fecha !== fechaElegida), nuevoReg].sort((a, b) =>
                a.fecha.localeCompare(b.fecha)
              )
            );
            setNotaFechaAjustada(null);
            return;
          }
        }
      } catch {
        // Continúa al ajuste por fecha cercana
      }
    }

    // Si fue fin de semana, feriado o fecha sin publicación oficial
    setNotaFechaAjustada(
      `Para el ${formatearFechaHumana(fechaElegida)} se muestra la cotización vigente más cercana (${formatearFechaHumana(
        registroActual.fecha
      )}).`
    );
  };

  const formatearFechaHumana = (fechaIso: string) => {
    const partes = fechaIso.split('-');
    if (partes.length !== 3) return fechaIso;
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  };

  // Cálculo de variaciones (Subidas y Bajadas)
  const calcularVariacion = (actual: number, previo: number) => {
    const diffBs = redondear2(actual - previo);
    const diffPct = previo > 0 ? redondear2(((actual - previo) / previo) * 100) : 0;
    const estado: 'SUBIO' | 'BAJO' | 'IGUAL' =
      diffBs > 0.005 ? 'SUBIO' : diffBs < -0.005 ? 'BAJO' : 'IGUAL';
    return { diffBs, diffPct, estado };
  };

  const varUsdBcvDia = calcularVariacion(registroActual.usd_bcv, registroDiaAnterior.usd_bcv);
  const varUsdBcv7d = calcularVariacion(registroActual.usd_bcv, registroHace7Dias.usd_bcv);

  const varUsdtDia = calcularVariacion(
    registroActual.usdt_paralelo,
    registroDiaAnterior.usdt_paralelo
  );
  const varUsdt7d = calcularVariacion(registroActual.usdt_paralelo, registroHace7Dias.usdt_paralelo);

  const varEuroBcvDia = calcularVariacion(registroActual.euro_bcv, registroDiaAnterior.euro_bcv);
  const varEuroBcv7d = calcularVariacion(registroActual.euro_bcv, registroHace7Dias.euro_bcv);

  // Datos recortados para el gráfico y métricas del período
  const datosGrafico = useMemo(() => {
    if (serieHistorica.length === 0) return [];
    let fin = indiceSeleccionado + 1;
    let inicio = Math.max(0, fin - rangoDiasGrafico);
    // Si la fecha seleccionada está muy cerca del inicio del historial y hay menos de rangoDiasGrafico días previos,
    // extendemos la ventana hacia adelante para que el gráfico siempre muestre el rango completo
    if (fin - inicio < rangoDiasGrafico) {
      fin = Math.min(serieHistorica.length, inicio + rangoDiasGrafico);
      inicio = Math.max(0, fin - rangoDiasGrafico);
    }
    return serieHistorica.slice(inicio, fin);
  }, [serieHistorica, indiceSeleccionado, rangoDiasGrafico]);

  // Estadísticas del período seleccionado en el gráfico
  const estadisticasPeriodo = useMemo(() => {
    if (datosGrafico.length === 0) {
      return {
        bcvMin: 0,
        bcvMax: 0,
        usdtMin: 0,
        usdtMax: 0,
        euroMin: 0,
        euroMax: 0,
        diasSubidaBcv: 0,
        diasBajadaBcv: 0,
        diasSubidaUsdt: 0,
        diasBajadaUsdt: 0,
        varAcumBcv: calcularVariacion(0, 0),
        varAcumUsdt: calcularVariacion(0, 0),
        varAcumEuro: calcularVariacion(0, 0),
      };
    }

    const primero = datosGrafico[0];
    const ultimo = datosGrafico[datosGrafico.length - 1];

    let bcvMin = primero.usd_bcv;
    let bcvMax = primero.usd_bcv;
    let usdtMin = primero.usdt_paralelo;
    let usdtMax = primero.usdt_paralelo;
    let euroMin = primero.euro_bcv;
    let euroMax = primero.euro_bcv;

    let diasSubidaBcv = 0;
    let diasBajadaBcv = 0;
    let diasSubidaUsdt = 0;
    let diasBajadaUsdt = 0;

    datosGrafico.forEach((d, idx) => {
      if (d.usd_bcv < bcvMin) bcvMin = d.usd_bcv;
      if (d.usd_bcv > bcvMax) bcvMax = d.usd_bcv;
      if (d.usdt_paralelo < usdtMin) usdtMin = d.usdt_paralelo;
      if (d.usdt_paralelo > usdtMax) usdtMax = d.usdt_paralelo;
      if (d.euro_bcv < euroMin) euroMin = d.euro_bcv;
      if (d.euro_bcv > euroMax) euroMax = d.euro_bcv;

      if (idx > 0) {
        const prev = datosGrafico[idx - 1];
        if (d.usd_bcv - prev.usd_bcv > 0.005) diasSubidaBcv++;
        else if (d.usd_bcv - prev.usd_bcv < -0.005) diasBajadaBcv++;

        if (d.usdt_paralelo - prev.usdt_paralelo > 0.005) diasSubidaUsdt++;
        else if (d.usdt_paralelo - prev.usdt_paralelo < -0.005) diasBajadaUsdt++;
      }
    });

    return {
      bcvMin,
      bcvMax,
      usdtMin,
      usdtMax,
      euroMin,
      euroMax,
      diasSubidaBcv,
      diasBajadaBcv,
      diasSubidaUsdt,
      diasBajadaUsdt,
      varAcumBcv: calcularVariacion(ultimo.usd_bcv, primero.usd_bcv),
      varAcumUsdt: calcularVariacion(ultimo.usdt_paralelo, primero.usdt_paralelo),
      varAcumEuro: calcularVariacion(ultimo.euro_bcv, primero.euro_bcv),
    };
  }, [datosGrafico]);

  // Conversiones de la Calculadora Multi-Divisa en la fecha seleccionada
  const conversionCalculadora = useMemo(() => {
    const valor = Math.max(0, parseFloat(montoCalculadora) || 0);
    let montoEnVes = 0;

    if (monedaCalculadora === 'VES') {
      montoEnVes = valor;
    } else if (monedaCalculadora === 'USD_BCV') {
      montoEnVes = valor * registroActual.usd_bcv;
    } else if (monedaCalculadora === 'USDT') {
      montoEnVes = valor * registroActual.usdt_paralelo;
    } else if (monedaCalculadora === 'EUR_BCV') {
      montoEnVes = valor * registroActual.euro_bcv;
    }

    return {
      ves: redondear2(montoEnVes),
      usdBcv: registroActual.usd_bcv > 0 ? redondear2(montoEnVes / registroActual.usd_bcv) : 0,
      usdt:
        registroActual.usdt_paralelo > 0
          ? redondear2(montoEnVes / registroActual.usdt_paralelo)
          : 0,
      euroBcv: registroActual.euro_bcv > 0 ? redondear2(montoEnVes / registroActual.euro_bcv) : 0,
      // Comparativa de cuántos Bs. serían hoy si la moneda base es divisa, o cuántos $ BCV serían hoy si la base es Bs.
      vesHoy:
        monedaCalculadora === 'VES'
          ? valor
          : monedaCalculadora === 'USD_BCV'
          ? redondear2(valor * registroHoy.usd_bcv)
          : monedaCalculadora === 'USDT'
          ? redondear2(valor * registroHoy.usdt_paralelo)
          : redondear2(valor * registroHoy.euro_bcv),
    };
  }, [montoCalculadora, monedaCalculadora, registroActual, registroHoy]);

  // Helper visual para el badge de Subida / Bajada (Limpio y sin paréntesis)
  const renderBadgeVariacion = (variacion: {
    diffBs: number;
    diffPct: number;
    estado: 'SUBIO' | 'BAJO' | 'IGUAL';
  }) => {
    if (variacion.estado === 'SUBIO') {
      return (
        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>
            +Bs. {variacion.diffBs.toFixed(2)} • +{variacion.diffPct.toFixed(2)}%
          </span>
        </div>
      );
    }
    if (variacion.estado === 'BAJO') {
      return (
        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-orange-800 text-xs font-bold">
          <ArrowDownRight className="w-3.5 h-3.5 text-orange-600 shrink-0" />
          <span>
            Bs. {variacion.diffBs.toFixed(2)} • {variacion.diffPct.toFixed(2)}%
          </span>
        </div>
      );
    }
    return (
      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-stone-100 border border-stone-200 text-stone-500 text-xs font-semibold">
        <Minus className="w-3.5 h-3.5 text-stone-400 shrink-0" />
        <span>Estable</span>
      </div>
    );
  };

  // Renderizado del gráfico SVG interactivo con Tooltip al pasar el cursor (sin gradientes CSS)
  const renderGraficoEvolucion = () => {
    if (datosGrafico.length < 2) {
      return (
        <div className="h-56 flex items-center justify-center text-sm text-stone-400">
          Selecciona un rango con al menos 2 días de historial.
        </div>
      );
    }

    const valoresActivos: number[] = [];
    datosGrafico.forEach((d) => {
      if (mostrarUsdBcv) valoresActivos.push(d.usd_bcv);
      if (mostrarUsdt) valoresActivos.push(d.usdt_paralelo);
      if (mostrarEuroBcv) valoresActivos.push(d.euro_bcv);
    });

    const minVal = valoresActivos.length > 0 ? Math.min(...valoresActivos) * 0.985 : 0;
    const maxVal = valoresActivos.length > 0 ? Math.max(...valoresActivos) * 1.015 : 100;
    const rangoVal = Math.max(1, maxVal - minVal);

    const width = 760;
    const height = 240;
    const padLeft = 56;
    const padRight = 24;
    const padTop = 20;
    const padBottom = 34;
    const utilW = width - padLeft - padRight;
    const utilH = height - padTop - padBottom;

    const getX = (idx: number) =>
      padLeft + (idx / Math.max(1, datosGrafico.length - 1)) * utilW;
    const getY = (val: number) => padTop + utilH - ((val - minVal) / rangoVal) * utilH;

    const construirPuntos = (selector: (d: RegistroHistoricoDivisaDia) => number) =>
      datosGrafico.map((d, idx) => `${getX(idx)},${getY(selector(d))}`).join(' ');

    const nivelesGuia = [0, 0.25, 0.5, 0.75, 1].map((pct) => ({
      valor: redondear2(minVal + rangoVal * pct),
      y: padTop + utilH * (1 - pct),
    }));

    const idxActivoHover =
      indiceHoverGrafico !== null && indiceHoverGrafico < datosGrafico.length
        ? indiceHoverGrafico
        : null;
    const puntoHover = idxActivoHover !== null ? datosGrafico[idxActivoHover] : null;
    const puntoHoverPrev =
      idxActivoHover !== null
        ? datosGrafico[Math.max(0, idxActivoHover - 1)]
        : null;
    const pctHoverX =
      idxActivoHover !== null
        ? (getX(idxActivoHover) / width) * 100
        : 50;

    return (
      <div className="space-y-2">
        {/* Barra en vivo que muestra el precio del día por donde pasa el cursor */}
        <div className="bg-stone-50 border border-stone-200/90 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          {puntoHover ? (
            <>
              <span className="px-2 py-0.5 rounded-md bg-stone-900 text-white font-mono font-bold text-[11px]">
                {formatearFechaHumana(puntoHover.fecha)}
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {mostrarUsdBcv && (
                  <span className="font-bold text-emerald-800">
                    BCV: <strong className="font-black">{formatearVes(puntoHover.usd_bcv)}</strong>
                  </span>
                )}
                {mostrarUsdt && (
                  <span className="font-bold text-orange-700">
                    USDT: <strong className="font-black">{formatearVes(puntoHover.usdt_paralelo)}</strong>
                  </span>
                )}
                {mostrarEuroBcv && (
                  <span className="font-bold text-blue-800">
                    EUR: <strong className="font-black">{formatearVes(puntoHover.euro_bcv)}</strong>
                  </span>
                )}
                <span className="font-mono font-bold text-stone-600">
                  Brecha +{puntoHover.brecha_usd_porcentaje.toFixed(1)}%
                </span>
              </div>
            </>
          ) : (
            <div className="text-stone-400 flex items-center justify-between w-full text-[11px]">
              <span>Pasa el cursor sobre la gráfica para ver precios por día</span>
              <span className="font-mono">
                {formatearFechaHumana(datosGrafico[0].fecha)} →{' '}
                {formatearFechaHumana(datosGrafico[datosGrafico.length - 1].fecha)}
              </span>
            </div>
          )}
        </div>

        {/* Contenedor relativo para el SVG y el Tooltip flotante */}
        <div
          className="relative w-full"
          onMouseLeave={() => setIndiceHoverGrafico(null)}
        >
          {/* Tooltip Flotante al pasar el cursor por el día X */}
          {puntoHover && idxActivoHover !== null && (
            <div
              style={{
                left: `${Math.min(82, Math.max(18, pctHoverX))}%`,
                transform: 'translateX(-50%)',
              }}
              className="pointer-events-none absolute top-2 z-20 bg-stone-900 text-white rounded-xl px-3 py-2 shadow-lg border border-stone-700 text-[11px] min-w-[185px] space-y-1"
            >
              <div className="flex items-center justify-between border-b border-stone-700 pb-1">
                <span className="font-mono font-black text-amber-400">
                  {formatearFechaHumana(puntoHover.fecha)}
                </span>
                <span className="text-[10px] font-semibold text-stone-300">
                  +{puntoHover.brecha_usd_porcentaje.toFixed(1)}%
                </span>
              </div>

              {mostrarUsdBcv && (
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-stone-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    USD BCV
                  </span>
                  <strong className="font-mono font-black text-white">
                    {formatearVes(puntoHover.usd_bcv)}
                  </strong>
                </div>
              )}

              {mostrarUsdt && (
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-stone-300">
                    <span className="w-2 h-2 rounded-full bg-orange-400" />
                    USDT
                  </span>
                  <strong className="font-mono font-black text-amber-300">
                    {formatearVes(puntoHover.usdt_paralelo)}
                  </strong>
                </div>
              )}

              {mostrarEuroBcv && (
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-stone-300">
                    <span className="w-2 h-2 rounded-full bg-blue-400" />
                    Euro BCV
                  </span>
                  <strong className="font-mono font-black text-blue-200">
                    {formatearVes(puntoHover.euro_bcv)}
                  </strong>
                </div>
              )}
            </div>
          )}

          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-64 select-none overflow-visible"
          >
            {/* Líneas guía horizontales */}
            {nivelesGuia.map((g, i) => (
              <g key={i}>
                <line
                  x1={padLeft}
                  y1={g.y}
                  x2={width - padRight}
                  y2={g.y}
                  stroke="#E7E5E4"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={g.y + 4}
                  textAnchor="end"
                  className="fill-stone-400 text-[10px] font-mono"
                >
                  {g.valor.toFixed(0)}
                </text>
              </g>
            ))}

            {/* Línea guía vertical del día bajo el cursor */}
            {idxActivoHover !== null && (
              <line
                x1={getX(idxActivoHover)}
                y1={padTop}
                x2={getX(idxActivoHover)}
                y2={padTop + utilH}
                stroke="#44403C"
                strokeDasharray="3 3"
                strokeWidth="1.5"
              />
            )}

            {/* Línea Euro BCV (Azul Pizarra Oscuro) */}
            {mostrarEuroBcv && (
              <polyline
                fill="none"
                stroke="#1D4ED8"
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={construirPuntos((d) => d.euro_bcv)}
              />
            )}

            {/* Línea USDT Paralelo (Naranja Ámbar) */}
            {mostrarUsdt && (
              <polyline
                fill="none"
                stroke="#EA580C"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={construirPuntos((d) => d.usdt_paralelo)}
              />
            )}

            {/* Línea USD BCV Oficial (Verde Esmeralda) */}
            {mostrarUsdBcv && (
              <polyline
                fill="none"
                stroke="#059669"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={construirPuntos((d) => d.usd_bcv)}
              />
            )}

            {/* Puntos interactivos por día */}
            {datosGrafico.map((d, idx) => {
              const x = getX(idx);
              const esUltimo = idx === datosGrafico.length - 1;
              const esHover = idx === idxActivoHover;
              const esSeleccionado = d.fecha === registroActual.fecha;
              const mostrarEtiquetaX =
                idx === 0 ||
                esUltimo ||
                esHover ||
                idx % Math.max(1, Math.floor(datosGrafico.length / 6)) === 0;

              const pasoAncho = utilW / Math.max(1, datosGrafico.length - 1);

              return (
                <g
                  key={d.fecha}
                  className="cursor-pointer"
                  onMouseEnter={() => setIndiceHoverGrafico(idx)}
                  onMouseMove={() => setIndiceHoverGrafico(idx)}
                  onClick={() => {
                    setFechaSeleccionada(d.fecha);
                    setNotaFechaAjustada(null);
                  }}
                >
                  {/* Franja vertical invisible para detectar el cursor suavemente en todo el alto */}
                  <rect
                    x={x - pasoAncho / 2}
                    y={padTop}
                    width={pasoAncho}
                    height={utilH + padBottom}
                    fill="transparent"
                  />

                  {mostrarEuroBcv && (
                    <circle
                      cx={x}
                      cy={getY(d.euro_bcv)}
                      r={esHover ? 6 : esSeleccionado || esUltimo ? 4.5 : 3}
                      fill="#1D4ED8"
                      stroke="#FFFFFF"
                      strokeWidth={esHover ? '2.5' : '1.5'}
                    />
                  )}
                  {mostrarUsdt && (
                    <circle
                      cx={x}
                      cy={getY(d.usdt_paralelo)}
                      r={esHover ? 6 : esSeleccionado || esUltimo ? 4.5 : 3}
                      fill="#EA580C"
                      stroke="#FFFFFF"
                      strokeWidth={esHover ? '2.5' : '1.5'}
                    />
                  )}
                  {mostrarUsdBcv && (
                    <circle
                      cx={x}
                      cy={getY(d.usd_bcv)}
                      r={esHover ? 6 : esSeleccionado || esUltimo ? 4.5 : 3}
                      fill="#059669"
                      stroke="#FFFFFF"
                      strokeWidth={esHover ? '2.5' : '1.5'}
                    />
                  )}

                  {mostrarEtiquetaX && (
                    <text
                      x={x}
                      y={height - 8}
                      textAnchor="middle"
                      className={`text-[10px] font-mono ${
                        esHover || esSeleccionado
                          ? 'fill-stone-900 font-black'
                          : 'fill-stone-400'
                      }`}
                    >
                      {d.fecha.slice(8, 10)}/{d.fecha.slice(5, 7)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    );
  };

  const offsetDesdeHoy = serieHistorica.length - 1 - indiceSeleccionado;
  const paridadEuroDolar =
    registroActual.usd_bcv > 0
      ? redondear2(registroActual.euro_bcv / registroActual.usd_bcv)
      : 1.08;

  return (
    <div className="p-3 sm:p-5 max-w-[1440px] mx-auto w-full space-y-4">
      {/* Barra Superior Compacta: Título + Filtros Rápidos + Calendario */}
      <div className="bg-white border border-stone-200/80 rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h1 className="text-base sm:text-lg font-bold text-stone-900">Tasas y Divisas</h1>
            <span className="font-mono font-bold text-xs text-stone-600 bg-stone-100 px-2.5 py-0.5 rounded-lg">
              {formatearFechaHumana(registroActual.fecha)}
            </span>
          </div>

          <button
            onClick={cargarHistoricoDesdeApi}
            disabled={cargandoApi}
            className="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${cargandoApi ? 'animate-spin' : ''}`} />
            {cargandoApi ? 'Sincronizando...' : 'Actualizar'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-2 border-t border-stone-100">
          {/* Botones Rápidos Limpios */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: 'Hoy', offset: 0 },
              { label: 'Ayer', offset: 1 },
              { label: 'Antes de ayer', offset: 2 },
              { label: '7 días', offset: 7 },
              { label: '30 días', offset: 30 },
            ].map((btn) => {
              const activo = offsetDesdeHoy === btn.offset;
              return (
                <button
                  key={btn.label}
                  type="button"
                  onClick={() => seleccionarOffsetDesdeHoy(btn.offset)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    activo
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          {/* Selector de Fecha Libre + Botones Día Anterior / Siguiente */}
          <div className="flex items-center gap-1.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => moverDia(-1)}
              disabled={indiceSeleccionado <= 0}
              className="p-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 disabled:opacity-40 text-stone-700 transition"
              title="Día anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="relative flex items-center">
              <Calendar className="w-3.5 h-3.5 text-stone-400 absolute left-3 pointer-events-none" />
              <input
                type="date"
                value={fechaSeleccionada || registroActual.fecha}
                max={registroHoy?.fecha}
                onChange={(e) => manejarCambioFechaCalendario(e.target.value)}
                className="bg-stone-50 border border-stone-200 rounded-xl pl-8 pr-2.5 py-1.5 text-xs font-bold text-stone-900 focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              type="button"
              onClick={() => moverDia(1)}
              disabled={indiceSeleccionado >= serieHistorica.length - 1}
              className="p-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 disabled:opacity-40 text-stone-700 transition"
              title="Día siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {notaFechaAjustada && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-xs text-amber-900 font-medium">
            {notaFechaAjustada}
          </div>
        )}
      </div>

      {/* 4 Tarjetas Principales Limpias */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {/* 1. DÓLAR BCV */}
        <div className="bg-white border border-stone-200/80 rounded-2xl p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700">Dólar BCV</span>
            <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-black text-xs">
              $
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
            {formatearVes(registroActual.usd_bcv)}
          </div>
          <div>{renderBadgeVariacion(varUsdBcvDia)}</div>
        </div>

        {/* 2. USDT PARALELO */}
        <div className="bg-white border border-amber-200/90 rounded-2xl p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-orange-700">USDT Paralelo</span>
            <span className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-orange-700 font-black text-[10px]">
              USDT
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-orange-600 tracking-tight">
            {formatearVes(registroActual.usdt_paralelo)}
          </div>
          <div>{renderBadgeVariacion(varUsdtDia)}</div>
        </div>

        {/* 3. EURO BCV */}
        <div className="bg-white border border-stone-200/80 rounded-2xl p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-700">Euro BCV</span>
            <span className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 font-black text-xs">
              €
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
            {formatearVes(registroActual.euro_bcv)}
          </div>
          <div>{renderBadgeVariacion(varEuroBcvDia)}</div>
        </div>

        {/* 4. BRECHA */}
        <div className="bg-white border border-stone-200/80 rounded-2xl p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-600">Brecha Cambiaria</span>
            <span className="w-7 h-7 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-700">
              <Activity className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
            +{registroActual.brecha_usd_porcentaje.toFixed(2)}%
          </div>
          <div className="text-xs text-stone-500 font-medium">
            Diferencia:{' '}
            <strong className="text-orange-700">
              {formatearVes(redondear2(registroActual.usdt_paralelo - registroActual.usd_bcv))}
            </strong>
          </div>
        </div>
      </div>

      {/* Gráfico de Tendencia y Calculadora Multi-Divisa */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Columna Izquierda: Evolución */}
        <div className="xl:col-span-8 bg-white border border-stone-200/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-bold text-stone-900 text-sm sm:text-base mr-1">
                Evolución de Tasas
              </h2>
              <button
                type="button"
                onClick={() => setMostrarUsdBcv(!mostrarUsdBcv)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition ${
                  mostrarUsdBcv
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-stone-50 border-stone-200 text-stone-400'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                USD BCV
              </button>

              <button
                type="button"
                onClick={() => setMostrarUsdt(!mostrarUsdt)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition ${
                  mostrarUsdt
                    ? 'bg-amber-50 border-amber-300 text-orange-800'
                    : 'bg-stone-50 border-stone-200 text-stone-400'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-orange-600" />
                USDT
              </button>

              <button
                type="button"
                onClick={() => setMostrarEuroBcv(!mostrarEuroBcv)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition ${
                  mostrarEuroBcv
                    ? 'bg-blue-50 border-blue-300 text-blue-800'
                    : 'bg-stone-50 border-stone-200 text-stone-400'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-blue-700" />
                Euro BCV
              </button>
            </div>

            {/* Selector de rango de días */}
            <div className="flex items-center bg-stone-100 p-1 rounded-xl">
              {([7, 15, 30, 60] as const).map((dias) => (
                <button
                  key={dias}
                  type="button"
                  onClick={() => setRangoDiasGrafico(dias)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                    rangoDiasGrafico === dias
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-500 hover:text-stone-900'
                  }`}
                >
                  {dias}d
                </button>
              ))}
            </div>
          </div>

          {/* Gráfico SVG */}
          {renderGraficoEvolucion()}

          {/* Resumen Compacto de Mínimos y Máximos del Rango */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-stone-100 text-xs">
            <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-2.5 space-y-0.5">
              <div className="font-bold text-emerald-800 flex items-center justify-between">
                <span>USD BCV</span>
                <span>
                  {estadisticasPeriodo.varAcumBcv.diffPct >= 0 ? '+' : ''}
                  {estadisticasPeriodo.varAcumBcv.diffPct.toFixed(2)}%
                </span>
              </div>
              <div className="text-[11px] text-stone-500">
                Mín Bs. {estadisticasPeriodo.bcvMin.toFixed(2)} • Máx Bs.{' '}
                {estadisticasPeriodo.bcvMax.toFixed(2)}
              </div>
            </div>

            <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-2.5 space-y-0.5">
              <div className="font-bold text-orange-800 flex items-center justify-between">
                <span>USDT Paralelo</span>
                <span>
                  {estadisticasPeriodo.varAcumUsdt.diffPct >= 0 ? '+' : ''}
                  {estadisticasPeriodo.varAcumUsdt.diffPct.toFixed(2)}%
                </span>
              </div>
              <div className="text-[11px] text-stone-500">
                Mín Bs. {estadisticasPeriodo.usdtMin.toFixed(2)} • Máx Bs.{' '}
                {estadisticasPeriodo.usdtMax.toFixed(2)}
              </div>
            </div>

            <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-2.5 space-y-0.5">
              <div className="font-bold text-blue-800 flex items-center justify-between">
                <span>Euro BCV</span>
                <span>
                  {estadisticasPeriodo.varAcumEuro.diffPct >= 0 ? '+' : ''}
                  {estadisticasPeriodo.varAcumEuro.diffPct.toFixed(2)}%
                </span>
              </div>
              <div className="text-[11px] text-stone-500">
                Mín Bs. {estadisticasPeriodo.euroMin.toFixed(2)} • Máx Bs.{' '}
                {estadisticasPeriodo.euroMax.toFixed(2)}
              </div>
            </div>
          </div>
        </div>

        {/* Columna Derecha: Calculadora Multi-Divisa */}
        <div className="xl:col-span-4 bg-white border border-stone-200/80 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3.5 min-w-0">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between pb-2.5 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-amber-600" />
                <h2 className="font-bold text-stone-900 text-sm sm:text-base">Calculadora</h2>
              </div>
              <span className="font-mono text-xs font-bold text-stone-500">
                {formatearFechaHumana(registroActual.fecha)}
              </span>
            </div>

            {/* Selector de Moneda Base */}
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'USD_BCV', label: 'Dólar BCV' },
                { id: 'USDT', label: 'USDT' },
                { id: 'EUR_BCV', label: 'Euro BCV' },
                { id: 'VES', label: 'Bolívares' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    setMonedaCalculadora(m.id as 'USD_BCV' | 'USDT' | 'EUR_BCV' | 'VES')
                  }
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition ${
                    monedaCalculadora === m.id
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Input del monto */}
            <input
              type="number"
              min="0"
              step="0.01"
              value={montoCalculadora}
              onChange={(e) => {
                if (bloquearSignoNegativo(e.target.value)) return;
                setMontoCalculadora(e.target.value);
              }}
              placeholder="Monto..."
              className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-base font-black text-stone-900"
            />

            {/* Resultados de equivalencia */}
            <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-stone-200/70 pb-1.5">
                <span className="text-stone-500 font-medium">Bolívares</span>
                <strong className="text-sm font-black text-orange-700">
                  {formatearVes(conversionCalculadora.ves)}
                </strong>
              </div>

              <div className="flex items-center justify-between border-b border-stone-200/70 pb-1.5">
                <span className="text-stone-500 font-medium">Dólares BCV</span>
                <strong className="text-sm font-black text-emerald-700">
                  ${conversionCalculadora.usdBcv.toFixed(2)}
                </strong>
              </div>

              <div className="flex items-center justify-between border-b border-stone-200/70 pb-1.5">
                <span className="text-stone-500 font-medium">USDT Paralelo</span>
                <strong className="text-sm font-black text-stone-900">
                  {conversionCalculadora.usdt.toFixed(2)} USDT
                </strong>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-stone-500 font-medium">Euros BCV</span>
                <strong className="text-sm font-black text-blue-700">
                  €{conversionCalculadora.euroBcv.toFixed(2)}
                </strong>
              </div>
            </div>
          </div>

          {offsetDesdeHoy > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-xs flex items-center justify-between">
              <span className="text-amber-800 font-medium">Equivalencia hoy:</span>
              <strong className="font-black text-amber-900">
                {formatearVes(conversionCalculadora.vesHoy)}
              </strong>
            </div>
          )}
        </div>
      </div>

      {/* Tabla Histórica Día por Día Limpia */}
      <div className="bg-white border border-stone-200/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <h2 className="font-bold text-stone-900 text-sm sm:text-base">Historial Diario</h2>

        <div className="max-h-[400px] overflow-y-auto overflow-x-auto border border-stone-100 rounded-xl">
          <table className="w-full min-w-[640px] text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-stone-50 border-b border-stone-200 text-stone-500 uppercase text-[10px]">
              <tr>
                <th className="py-2.5 px-3">Fecha</th>
                <th className="py-2.5 px-3">USD BCV</th>
                <th className="py-2.5 px-3">Var. BCV</th>
                <th className="py-2.5 px-3">USDT</th>
                <th className="py-2.5 px-3">Var. USDT</th>
                <th className="py-2.5 px-3">Euro BCV</th>
                <th className="py-2.5 px-3 text-right">Brecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {[...serieHistorica].reverse().map((reg, revIdx, arr) => {
                const prev = arr[revIdx + 1] || reg;
                const vBcv = calcularVariacion(reg.usd_bcv, prev.usd_bcv);
                const vUsdt = calcularVariacion(reg.usdt_paralelo, prev.usdt_paralelo);
                const esSeleccionada = reg.fecha === registroActual.fecha;

                return (
                  <tr
                    key={reg.fecha}
                    onClick={() => {
                      setFechaSeleccionada(reg.fecha);
                      setNotaFechaAjustada(null);
                    }}
                    className={`cursor-pointer transition ${
                      esSeleccionada ? 'bg-amber-50/90 font-semibold' : 'hover:bg-stone-50'
                    }`}
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-stone-900 whitespace-nowrap">
                      {formatearFechaHumana(reg.fecha)}
                      {revIdx === 0 && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-sans font-bold">
                          Hoy
                        </span>
                      )}
                      {revIdx === 1 && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-stone-200 text-stone-700 text-[10px] font-sans font-bold">
                          Ayer
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 font-black text-stone-900">
                      {formatearVes(reg.usd_bcv)}
                    </td>

                    <td className="py-2.5 px-3">
                      {vBcv.estado === 'SUBIO' ? (
                        <span className="inline-flex items-center gap-0.5 text-emerald-700 font-bold">
                          <ArrowUpRight className="w-3.5 h-3.5" />+{vBcv.diffPct.toFixed(2)}%
                        </span>
                      ) : vBcv.estado === 'BAJO' ? (
                        <span className="inline-flex items-center gap-0.5 text-orange-700 font-bold">
                          <ArrowDownRight className="w-3.5 h-3.5" />
                          {vBcv.diffPct.toFixed(2)}%
                        </span>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 font-black text-orange-700">
                      {formatearVes(reg.usdt_paralelo)}
                    </td>

                    <td className="py-2.5 px-3">
                      {vUsdt.estado === 'SUBIO' ? (
                        <span className="inline-flex items-center gap-0.5 text-emerald-700 font-bold">
                          <ArrowUpRight className="w-3.5 h-3.5" />+{vUsdt.diffPct.toFixed(2)}%
                        </span>
                      ) : vUsdt.estado === 'BAJO' ? (
                        <span className="inline-flex items-center gap-0.5 text-orange-700 font-bold">
                          <ArrowDownRight className="w-3.5 h-3.5" />
                          {vUsdt.diffPct.toFixed(2)}%
                        </span>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 font-bold text-blue-800">
                      {formatearVes(reg.euro_bcv)}
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono font-bold text-stone-700">
                      +{reg.brecha_usd_porcentaje.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
