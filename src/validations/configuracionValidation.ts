import {
  Categoria,
  Insumo,
  Marca,
  MetodoPago,
  MonedaMetodoPago,
  Proveedor,
} from '../types/panal';
import { ResultadoValidacion } from './common';

/**
 * Valida la creación de un nuevo Rubro / Categoría evitando duplicados.
 */
export const validarNuevoRubro = (
  nombre: string,
  categoriasExistentes: Categoria[]
): ResultadoValidacion => {
  const limpio = nombre.trim();
  if (limpio.length < 2) {
    return {
      valido: false,
      error: 'El nombre del rubro debe tener al menos 2 caracteres.',
    };
  }
  if (categoriasExistentes.some((c) => c.nombre.toLowerCase() === limpio.toLowerCase())) {
    return {
      valido: false,
      error: `El rubro «${limpio}» ya está registrado en el sistema.`,
    };
  }
  return { valido: true, error: null };
};

/**
 * Valida la creación de una nueva Marca evitando duplicados.
 */
export const validarNuevaMarca = (
  nombre: string,
  marcasExistentes: Marca[]
): ResultadoValidacion => {
  const limpio = nombre.trim();
  if (limpio.length < 2) {
    return {
      valido: false,
      error: 'El nombre de la marca debe tener al menos 2 caracteres.',
    };
  }
  if (marcasExistentes.some((m) => m.nombre.toLowerCase() === limpio.toLowerCase())) {
    return {
      valido: false,
      error: `La marca «${limpio}» ya está registrada.`,
    };
  }
  return { valido: true, error: null };
};

/**
 * Valida la creación de un nuevo Tipo de Insumo en Configuración.
 */
export const validarNuevoTipoInsumo = (params: {
  nombre: string;
  stockInicialRaw: string;
  costoUsdtRaw: string;
  insumosExistentes: Insumo[];
}): ResultadoValidacion => {
  const { nombre, stockInicialRaw, costoUsdtRaw, insumosExistentes } = params;
  const limpio = nombre.trim();
  const stockNum = parseInt(stockInicialRaw, 10);
  const costoNum = parseFloat(costoUsdtRaw);

  if (limpio.length < 2) {
    return {
      valido: false,
      error: 'El nombre del insumo debe tener al menos 2 caracteres.',
    };
  }
  if (insumosExistentes.some((i) => i.nombre.toLowerCase() === limpio.toLowerCase())) {
    return {
      valido: false,
      error: `El insumo «${limpio}» ya está registrado.`,
    };
  }
  if (isNaN(stockNum) || stockNum < 0) {
    return {
      valido: false,
      error: 'El stock inicial del insumo no puede ser negativo.',
    };
  }
  if (isNaN(costoNum) || costoNum < 0) {
    return {
      valido: false,
      error: 'El costo unitario del insumo no puede ser negativo.',
    };
  }
  return { valido: true, error: null };
};

/**
 * Valida la creación de un nuevo Método de Pago o Moneda Personalizada.
 */
export const validarNuevoMetodoPago = (params: {
  nombre: string;
  moneda: MonedaMetodoPago;
  codigoMonedaExtra: string;
  tasaMonedaExtraRaw: string;
  metodosExistentes: MetodoPago[];
}): ResultadoValidacion => {
  const { nombre, moneda, codigoMonedaExtra, tasaMonedaExtraRaw, metodosExistentes } = params;
  const limpio = nombre.trim();

  if (limpio.length < 2) {
    return {
      valido: false,
      error: 'El nombre del método de pago debe tener al menos 2 caracteres.',
    };
  }

  const nombreFinal =
    moneda === 'OTRA' && codigoMonedaExtra.trim()
      ? `${limpio} (${codigoMonedaExtra.trim().toUpperCase()})`
      : limpio;

  if (metodosExistentes.some((m) => m.nombre.toLowerCase() === nombreFinal.toLowerCase())) {
    return {
      valido: false,
      error: `El método de pago «${nombreFinal}» ya existe.`,
    };
  }

  if (moneda === 'OTRA') {
    const tasaNum = parseFloat(tasaMonedaExtraRaw);
    if (!codigoMonedaExtra.trim() || codigoMonedaExtra.trim().length < 2) {
      return {
        valido: false,
        error: 'Indica la sigla de la moneda (ej. EUR, COP).',
      };
    }
    if (isNaN(tasaNum) || tasaNum <= 0) {
      return {
        valido: false,
        error: 'La tasa respecto a 1 USD debe ser mayor a 0.',
      };
    }
  }

  return { valido: true, error: null };
};

/**
 * Valida la creación de un nuevo Proveedor Comercial.
 */
export const validarNuevoProveedor = (
  nombreEmpresa: string,
  proveedoresExistentes: Proveedor[]
): ResultadoValidacion => {
  const limpio = nombreEmpresa.trim();
  if (limpio.length < 2) {
    return {
      valido: false,
      error: 'El nombre de la empresa o proveedor debe tener al menos 2 caracteres.',
    };
  }
  if (proveedoresExistentes.some((p) => p.nombre_empresa.toLowerCase() === limpio.toLowerCase())) {
    return {
      valido: false,
      error: `El proveedor «${limpio}» ya está registrado.`,
    };
  }
  return { valido: true, error: null };
};

/**
 * Valida el ajuste manual de las Tasas Cambiarias del día (BCV Oficial y USDT Paralelo).
 */
export const validarTasasCambiarias = (
  bcvRaw: string,
  usdtRaw: string
): ResultadoValidacion => {
  const bcv = parseFloat(bcvRaw);
  const usdt = parseFloat(usdtRaw);

  if (isNaN(bcv) || isNaN(usdt) || bcv <= 0 || usdt <= 0) {
    return {
      valido: false,
      error: 'Ambas tasas deben ser valores positivos mayores a 0.',
    };
  }

  if (bcv > 1000000 || usdt > 1000000) {
    return {
      valido: false,
      error: 'Ingresa una tasa válida dentro del rango comercial.',
    };
  }

  return { valido: true, error: null };
};
