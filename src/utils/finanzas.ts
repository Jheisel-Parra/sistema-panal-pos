// ============================================================================
// MOTOR FINANCIERO Y CALCULADORA CAMBIARIA (BCV vs USDT REPOSICION)
// ============================================================================

import { MonedaBasePrecios, MonedaMetodoPago } from '../types/panal';

let monedaActivaGlobal: MonedaBasePrecios = 'USD_BCV';

export function configurarMonedaActivaFormateador(moneda: MonedaBasePrecios = 'USD_BCV') {
  monedaActivaGlobal = moneda;
}

export function obtenerEtiquetaMonedaBase(moneda: MonedaBasePrecios = monedaActivaGlobal): string {
  if (moneda === 'EUR_BCV') return 'EUR BCV';
  if (moneda === 'USDT') return 'USDT';
  return 'USD BCV';
}

export function obtenerSimboloMonedaBase(moneda: MonedaBasePrecios = monedaActivaGlobal): string {
  if (moneda === 'EUR_BCV') return '€';
  if (moneda === 'USDT') return 'USDT';
  return '$';
}

export function redondear2(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function calcularBrechaPorcentaje(tasaBcv: number, tasaUsdt: number): number {
  if (tasaBcv <= 0) return 0;
  return redondear2(((tasaUsdt - tasaBcv) / tasaBcv) * 100);
}

/**
 * Calcula el impacto real en USDT de un pago individual.
 * - Si el cliente paga en USD o USDT, 1 USD Nominal = 1 USDT de poder de reposición.
 * - Si el cliente paga en VES (Bolívares), paga a Tasa BCV (`montoNominalUsd * tasaBcv`).
 *   Esos Bolívares recibidos equivalen en reposición real a `montoRecibidoVes / tasaUsdt`.
 */
export function calcularImpactoPago(
  montoNominalUsd: number,
  moneda: MonedaMetodoPago,
  tasaBcv: number,
  tasaUsdt: number
) {
  const nominal = redondear2(montoNominalUsd);

  if (moneda === 'VES') {
    const montoRecibidoVes = redondear2(nominal * tasaBcv);
    const equivalenteRealUsdt = tasaUsdt > 0 ? redondear2(montoRecibidoVes / tasaUsdt) : nominal;
    const perdidaDiferencialUsdt = redondear2(Math.max(0, nominal - equivalenteRealUsdt));

    return {
      montoNominalUsd: nominal,
      montoRecibidoVes,
      equivalenteRealUsdt,
      perdidaDiferencialUsdt,
    };
  }

  return {
    montoNominalUsd: nominal,
    montoRecibidoVes: undefined,
    equivalenteRealUsdt: nominal,
    perdidaDiferencialUsdt: 0,
  };
}

/**
 * Calcula qué precio nominal en USD ($ BCV) debería tener un producto si el
 * comercio desea proteger el 100% de su margen cuando el cliente paga 100% en Bolívares.
 */
export function sugerirPrecioProtegidoUsd(
  costoUsdt: number,
  margenDeseadoPorcentaje: number,
  tasaBcv: number,
  tasaUsdt: number
): { precioBaseUsdt: number; precioProtegidoBcvUsd: number } {
  const precioBaseUsdt = redondear2(costoUsdt * (1 + margenDeseadoPorcentaje / 100));
  const factorBrecha = tasaBcv > 0 ? tasaUsdt / tasaBcv : 1;
  const precioProtegidoBcvUsd = redondear2(precioBaseUsdt * factorBrecha);
  return { precioBaseUsdt, precioProtegidoBcvUsd };
}

export function formatearUsd(valor: number): string {
  const num = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);

  if (monedaActivaGlobal === 'EUR_BCV') {
    return `€${num}`;
  }
  if (monedaActivaGlobal === 'USDT') {
    return `${num} USDT`;
  }
  return `$${num}`;
}

export function formatearVes(valor: number): string {
  return (
    'Bs. ' +
    new Intl.NumberFormat('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(valor)
  );
}
