import { Cliente, ModalidadVenta, VarianteProducto } from '../types/panal';
import { formatearUsd, formatearVes, redondear2 } from '../utils/finanzas';
import { ResultadoValidacion } from './common';

export interface ItemCarritoValidacion {
  variante: VarianteProducto;
  productoNombre: string;
  admiteApartado: boolean;
  admiteCredito: boolean;
  cantidad: number;
}

/**
 * Evalúa en tiempo real si el monto escrito en Pago Mixto (en Bs o USD) supera el saldo pendiente.
 */
export const evaluarExcesoPagoMixto = (
  montoInputNum: number,
  equivalenteUsdDesdeInput: number,
  restantePorPagarUsd: number
): boolean => {
  return montoInputNum > 0 && equivalenteUsdDesdeInput > redondear2(restantePorPagarUsd + 0.02);
};

/**
 * Evalúa en tiempo real el abono inicial ingresado para Apartado o Crédito.
 * Impide montos negativos, montos en cero para Apartado, y montos que igualen o excedan el total de la cuenta.
 */
export const evaluarValidezAbonoInicial = (params: {
  modalidad: ModalidadVenta;
  totalNominalUsd: number;
  tasaBcvVes: number;
  abonoInicialUsd: number;
  esMetodoEnBolivares: boolean;
  cupoDisponibleClienteUsd?: number;
  tieneProductosEnCarrito: boolean;
}): ResultadoValidacion => {
  const {
    modalidad,
    totalNominalUsd,
    tasaBcvVes,
    abonoInicialUsd,
    esMetodoEnBolivares,
    cupoDisponibleClienteUsd,
    tieneProductosEnCarrito,
  } = params;

  if (modalidad === 'CONTADO' || !tieneProductosEnCarrito || totalNominalUsd <= 0) {
    return { valido: true, error: null };
  }

  const totalVes = redondear2(totalNominalUsd * tasaBcvVes);
  const maximoAbonoUsd = redondear2(Math.max(0.01, totalNominalUsd * 0.9));

  if (isNaN(abonoInicialUsd) || abonoInicialUsd < 0) {
    return {
      valido: false,
      error: 'El abono inicial no puede ser un monto negativo.',
      valorAjustado: redondear2(totalNominalUsd * 0.3),
    };
  }

  if (abonoInicialUsd > redondear2(totalNominalUsd + 0.01)) {
    return {
      valido: false,
      error: `El abono inicial (${formatearUsd(abonoInicialUsd)}) excede el total de la venta (${
        esMetodoEnBolivares ? `${formatearVes(totalVes)} = ${formatearUsd(totalNominalUsd)}` : formatearUsd(totalNominalUsd)
      }). No puedes cobrar más del total.`,
      valorAjustado: maximoAbonoUsd,
    };
  }

  if (abonoInicialUsd >= redondear2(totalNominalUsd - 0.01)) {
    return {
      valido: false,
      error:
        'El abono inicial no puede ser igual al 100% de la venta. Si paga todo hoy usa «Contado», o ingresa una inicial menor.',
      valorAjustado: maximoAbonoUsd,
    };
  }

  if (modalidad === 'APARTADO' && abonoInicialUsd <= 0) {
    return {
      valido: false,
      error: 'En Apartado es obligatorio ingresar un abono inicial mayor a $0.00.',
      valorAjustado: redondear2(totalNominalUsd * 0.3),
    };
  }

  if (
    modalidad === 'CREDITO' &&
    cupoDisponibleClienteUsd !== undefined &&
    redondear2(totalNominalUsd - abonoInicialUsd) > redondear2(cupoDisponibleClienteUsd + 0.01)
  ) {
    const inicialMinimaRequeridaUsd = redondear2(
      Math.max(0, totalNominalUsd - cupoDisponibleClienteUsd)
    );
    return {
      valido: false,
      error: `El saldo a financiar (${formatearUsd(
        redondear2(totalNominalUsd - abonoInicialUsd)
      )}) supera el cupo disponible del cliente (${formatearUsd(cupoDisponibleClienteUsd)}).`,
      valorAjustado:
        inicialMinimaRequeridaUsd < totalNominalUsd ? inicialMinimaRequeridaUsd : maximoAbonoUsd,
    };
  }

  return { valido: true, error: null };
};

/**
 * Valida la adición de un pago parcial o completo en el acordeón de Pago Mixto del POS.
 */
export const validarNuevoPagoMixto = (params: {
  cantidadItemsCarrito: number;
  restantePorPagarUsd: number;
  restantePorPagarVes: number;
  montoInputRaw: string;
  esMetodoEnBolivares: boolean;
  tasaBcvVes: number;
  montoNominalCustomUsd?: number;
}): ResultadoValidacion => {
  const {
    cantidadItemsCarrito,
    restantePorPagarUsd,
    restantePorPagarVes,
    montoInputRaw,
    esMetodoEnBolivares,
    tasaBcvVes,
    montoNominalCustomUsd,
  } = params;

  if (cantidadItemsCarrito === 0) {
    return {
      valido: false,
      error: 'Agrega productos al ticket antes de registrar un pago.',
    };
  }

  if (restantePorPagarUsd <= 0.009) {
    return {
      valido: false,
      error: 'El total de la cuenta ya está cubierto por completo ($0.00 pendiente).',
    };
  }

  let montoEnUsd: number;
  const valorEscrito = parseFloat(montoInputRaw);

  if (montoNominalCustomUsd !== undefined) {
    montoEnUsd = montoNominalCustomUsd;
  } else {
    if (isNaN(valorEscrito) || valorEscrito <= 0) {
      return {
        valido: false,
        error: 'Ingresa un monto válido mayor a cero.',
      };
    }
    montoEnUsd =
      esMetodoEnBolivares && tasaBcvVes > 0
        ? redondear2(valorEscrito / tasaBcvVes)
        : redondear2(valorEscrito);
  }

  if (montoEnUsd <= 0) {
    return {
      valido: false,
      error: 'El monto equivalente debe ser mayor a $0.00.',
    };
  }

  if (montoEnUsd > redondear2(restantePorPagarUsd + 0.02)) {
    return {
      valido: false,
      error: esMetodoEnBolivares
        ? `El monto (${formatearVes(valorEscrito)} = ${formatearUsd(montoEnUsd)} BCV) supera el máximo por cobrar de ${formatearVes(restantePorPagarVes)} (${formatearUsd(restantePorPagarUsd)}).`
        : `El monto (${formatearUsd(montoEnUsd)}) supera el saldo pendiente de ${formatearUsd(restantePorPagarUsd)}.`,
    };
  }

  const montoFinalAjustado = redondear2(Math.min(montoEnUsd, restantePorPagarUsd));
  return {
    valido: true,
    error: null,
    valorAjustado: montoFinalAjustado,
  };
};

/**
 * Valida todas las reglas de negocio antes de procesar la venta final en el POS.
 */
export const validarProcesamientoVenta = (params: {
  carrito: ItemCarritoValidacion[];
  modalidad: ModalidadVenta;
  clienteSeleccionado?: Cliente;
  cantidadPagosBorrador: number;
  totalNominalUsd: number;
  totalPagadoNominalUsd: number;
  restantePorPagarUsd: number;
  restantePorPagarVes: number;
  abonoInicialEfectivoUsd?: number;
}): ResultadoValidacion => {
  const {
    carrito,
    modalidad,
    clienteSeleccionado,
    cantidadPagosBorrador,
    totalNominalUsd,
    totalPagadoNominalUsd,
    restantePorPagarUsd,
    restantePorPagarVes,
    abonoInicialEfectivoUsd,
  } = params;

  if (carrito.length === 0) {
    return {
      valido: false,
      error: 'Debes agregar al menos un producto al ticket.',
    };
  }

  for (const item of carrito) {
    if (item.cantidad <= 0 || item.cantidad > item.variante.stock_actual) {
      return {
        valido: false,
        error: `Stock insuficiente para ${item.productoNombre} (${item.variante.nombre_variante}). Disponible: ${item.variante.stock_actual}.`,
      };
    }
  }

  if (cantidadPagosBorrador > 0 && totalPagadoNominalUsd > redondear2(totalNominalUsd + 0.02)) {
    return {
      valido: false,
      error: `El total de pagos registrados (${formatearUsd(totalPagadoNominalUsd)}) supera el total de la cuenta (${formatearUsd(totalNominalUsd)}). Ajusta o elimina el pago excedente.`,
    };
  }

  if (cantidadPagosBorrador > 0 && restantePorPagarUsd > 0.02) {
    return {
      valido: false,
      error:
        modalidad === 'CONTADO'
          ? `Faltan ${formatearUsd(restantePorPagarUsd)} (${formatearVes(restantePorPagarVes)}) por completar en Pago Mixto para cobrar de Contado.`
          : `Faltan ${formatearUsd(restantePorPagarUsd)} (${formatearVes(restantePorPagarVes)}) por completar del abono inicial de hoy en Pago Mixto.`,
    };
  }

  if (modalidad !== 'CONTADO') {
    if (!clienteSeleccionado || clienteSeleccionado.es_cliente_general) {
      return {
        valido: false,
        error: `Para ventas a ${modalidad === 'APARTADO' ? 'Apartado' : 'Crédito'} debes seleccionar un cliente registrado con cédula.`,
      };
    }

    const abonoInicial =
      abonoInicialEfectivoUsd !== undefined
        ? abonoInicialEfectivoUsd
        : cantidadPagosBorrador > 0
        ? totalPagadoNominalUsd
        : redondear2(totalNominalUsd * 0.3);

    if (abonoInicial >= redondear2(totalNominalUsd - 0.01)) {
      return {
        valido: false,
        error:
          'El pago inicial cubre el 100% de la cuenta. Cambia la modalidad a «Contado» o reduce el abono inicial.',
      };
    }

    if (modalidad === 'APARTADO') {
      const noAdmite = carrito.find((c) => !c.admiteApartado);
      if (noAdmite) {
        return {
          valido: false,
          error: `El producto «${noAdmite.productoNombre}» no admite sistema de apartado.`,
        };
      }
      if (abonoInicial <= 0) {
        return {
          valido: false,
          error: 'Para reservar en Apartado el cliente debe dejar un abono inicial mayor a $0.00.',
        };
      }
    }

    if (modalidad === 'CREDITO') {
      const noAdmite = carrito.find((c) => !c.admiteCredito);
      if (noAdmite) {
        return {
          valido: false,
          error: `El producto «${noAdmite.productoNombre}» no admite venta a crédito.`,
        };
      }
      if (abonoInicial < 0) {
        return {
          valido: false,
          error: 'El abono inicial no puede ser negativo.',
        };
      }

      const saldoFinanciar = redondear2(Math.max(0, totalNominalUsd - abonoInicial));
      const cupoDisponible = redondear2(
        Math.max(0, clienteSeleccionado.limite_credito_usd - clienteSeleccionado.saldo_deudor_usd)
      );

      if (saldoFinanciar > cupoDisponible + 0.01) {
        return {
          valido: false,
          error: `El saldo a financiar (${formatearUsd(saldoFinanciar)}) supera el cupo de crédito disponible de ${clienteSeleccionado.nombre_completo} (${formatearUsd(cupoDisponible)}).`,
        };
      }
    }
  }

  return { valido: true, error: null };
};

/**
 * Valida un abono sobre una Cuenta por Cobrar (Apartado o Crédito).
 */
export const validarAbonoCuentaPorCobrar = (params: {
  valorEscrito: number;
  montoConvertidoUsd: number;
  saldoPendienteUsd: number;
  esMetodoVes: boolean;
  tasaBcvVes: number;
}): ResultadoValidacion => {
  const { valorEscrito, montoConvertidoUsd, saldoPendienteUsd, esMetodoVes, tasaBcvVes } = params;
  const maximoVes = redondear2(saldoPendienteUsd * tasaBcvVes);

  if (isNaN(valorEscrito) || valorEscrito <= 0 || isNaN(montoConvertidoUsd) || montoConvertidoUsd <= 0) {
    return {
      valido: false,
      error: 'Ingresa un monto de abono mayor a cero.',
    };
  }

  if (montoConvertidoUsd > redondear2(saldoPendienteUsd + 0.02)) {
    return {
      valido: false,
      error: `El abono supera la deuda pendiente de ${
        esMetodoVes
          ? `${formatearVes(maximoVes)} (${formatearUsd(saldoPendienteUsd)})`
          : formatearUsd(saldoPendienteUsd)
      }.`,
    };
  }

  return {
    valido: true,
    error: null,
    valorAjustado: redondear2(Math.min(montoConvertidoUsd, saldoPendienteUsd)),
  };
};

/**
 * Verifica si una venta superó las 24 horas desde su fecha de registro.
 */
export const superoLimite24HorasVenta = (
  fechaVenta: string,
  ahora: Date = new Date()
): boolean => {
  const isoNormalizada = fechaVenta.trim().replace(' ', 'T');
  const fechaMs = Date.parse(isoNormalizada);
  if (Number.isNaN(fechaMs)) return false;
  const diffHoras = (ahora.getTime() - fechaMs) / (1000 * 60 * 60);
  return diffHoras > 24;
};

/**
 * Valida la anulación de una venta verificando estado, límite de 24h para contado/completadas y motivo.
 */
export const validarAnulacionVenta = (
  estadoActual: string,
  motivo: string,
  modalidad?: string,
  fechaVenta?: string
): ResultadoValidacion => {
  if (estadoActual === 'ANULADA') {
    return {
      valido: false,
      error: 'Esta venta ya se encuentra anulada.',
    };
  }
  const esPendienteCreditoApartado =
    (modalidad === 'APARTADO' || modalidad === 'CREDITO') &&
    (estadoActual === 'PENDIENTE_PAGO' || estadoActual === 'ENTREGADA_CREDITO');

  if (!esPendienteCreditoApartado && fechaVenta && superoLimite24HorasVenta(fechaVenta)) {
    return {
      valido: false,
      error:
        'Las ventas de contado o completadas con más de 24 horas no se pueden anular. Registra un Cambio / Devolución.',
    };
  }
  if (motivo.trim().length < 3) {
    return {
      valido: false,
      error: 'Indica el motivo de la anulación (mínimo 3 caracteres).',
    };
  }
  return { valido: true, error: null };
};

/**
 * Valida un cambio o devolución parcial de producto sobre una venta registrada.
 */
export const validarCambioProductoVenta = (params: {
  cantidadDevolver: number;
  cantidadComprada: number;
  esCambioPorOtro: boolean;
  varianteOriginalId: number;
  varianteNuevaId?: number;
  stockDisponibleNueva?: number;
}): ResultadoValidacion => {
  const {
    cantidadDevolver,
    cantidadComprada,
    esCambioPorOtro,
    varianteOriginalId,
    varianteNuevaId,
    stockDisponibleNueva,
  } = params;

  if (isNaN(cantidadDevolver) || cantidadDevolver <= 0) {
    return {
      valido: false,
      error: 'La cantidad a devolver o cambiar debe ser al menos 1 unidad.',
    };
  }

  if (cantidadDevolver > cantidadComprada) {
    return {
      valido: false,
      error: `No puedes devolver ${cantidadDevolver} unidades porque en la factura solo hay ${cantidadComprada}.`,
    };
  }

  if (esCambioPorOtro) {
    if (!varianteNuevaId) {
      return {
        valido: false,
        error: 'Selecciona el nuevo producto por el que deseas hacer el cambio.',
      };
    }
    if (varianteNuevaId === varianteOriginalId) {
      return {
        valido: false,
        error: 'Selecciona un producto o variante diferente al original para realizar el cambio.',
      };
    }
    if ((stockDisponibleNueva ?? 0) < cantidadDevolver) {
      return {
        valido: false,
        error: `Stock insuficiente del nuevo producto (disponible: ${stockDisponibleNueva ?? 0}).`,
      };
    }
  }

  return { valido: true, error: null };
};
