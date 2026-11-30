import { Insumo, Producto } from '../types/panal';
import { ResultadoValidacion } from './common';

/**
 * Valida la creación de un nuevo producto con variante en el Catálogo.
 */
export const validarNuevoProducto = (params: {
  nombre: string;
  sku: string;
  marca: string;
  costoUsdtRaw: string;
  stockRaw: string;
  precioUsdRaw: string;
  productosExistentes: Producto[];
  varianteEditandoId?: number;
}): ResultadoValidacion => {
  const {
    nombre,
    sku,
    marca,
    costoUsdtRaw,
    stockRaw,
    precioUsdRaw,
    productosExistentes,
    varianteEditandoId,
  } = params;

  const nombreLimpio = nombre.trim();
  const skuLimpio = sku.trim().toUpperCase();
  const costoNum = parseFloat(costoUsdtRaw);
  const stockNum = parseInt(stockRaw, 10);
  const precioNum = parseFloat(precioUsdRaw);

  if (nombreLimpio.length < 2) {
    return {
      valido: false,
      error: 'El nombre del producto debe tener al menos 2 caracteres.',
    };
  }

  if (skuLimpio.length < 2) {
    return {
      valido: false,
      error: 'Ingresa un código SKU válido (mínimo 2 caracteres).',
    };
  }

  const skuExiste = productosExistentes.some((p) =>
    p.variantes.some(
      (v) => v.id !== varianteEditandoId && v.sku.toLowerCase() === skuLimpio.toLowerCase()
    )
  );
  if (skuExiste) {
    return {
      valido: false,
      error: `El código SKU «${skuLimpio}» ya existe en el inventario.`,
    };
  }

  if (!marca.trim()) {
    return {
      valido: false,
      error: 'Selecciona una marca válida para el producto.',
    };
  }

  if (isNaN(costoNum) || costoNum <= 0) {
    return {
      valido: false,
      error: 'El costo unitario en USDT debe ser mayor a 0.',
    };
  }

  if (isNaN(stockNum) || stockNum < 0) {
    return {
      valido: false,
      error: 'El stock inicial no puede ser negativo.',
    };
  }

  if (isNaN(precioNum) || precioNum <= 0) {
    return {
      valido: false,
      error: 'El precio de venta ($ BCV) debe ser mayor a 0.',
    };
  }

  if (precioNum < costoNum) {
    return {
      valido: false,
      error: `El precio de venta ($${precioNum.toFixed(2)}) no puede ser menor al costo de reposición (${costoNum.toFixed(2)} USDT).`,
    };
  }

  return { valido: true, error: null };
};

/**
 * Valida la entrada de abastecimiento de un producto del catálogo en Almacén.
 */
export const validarEntradaCompraProducto = (
  cantidadRaw: string,
  costoUnitarioRaw: string
): ResultadoValidacion => {
  const cantNum = parseInt(cantidadRaw, 10);
  const costoNum = parseFloat(costoUnitarioRaw);

  if (isNaN(cantNum) || cantNum <= 0) {
    return {
      valido: false,
      error: 'La cantidad a ingresar debe ser un número entero mayor a 0.',
    };
  }

  if (isNaN(costoNum) || costoNum <= 0) {
    return {
      valido: false,
      error: 'El costo unitario debe ser mayor a $0.00.',
    };
  }

  return { valido: true, error: null };
};

/**
 * Valida la compra/abastecimiento de insumos de empaque (Bolsas, Cajas, Tarjetas).
 */
export const validarEntradaCompraInsumo = (params: {
  cantidadRaw: string;
  costoTotalRaw: string;
  creandoNuevoInsumo: boolean;
  nuevoInsumoNombre: string;
  insumosExistentes: Insumo[];
}): ResultadoValidacion => {
  const {
    cantidadRaw,
    costoTotalRaw,
    creandoNuevoInsumo,
    nuevoInsumoNombre,
    insumosExistentes,
  } = params;

  const cantRaw = parseInt(cantidadRaw, 10);
  const costoRaw = parseFloat(costoTotalRaw);

  if (isNaN(cantRaw) || cantRaw <= 0) {
    return {
      valido: false,
      error: 'La cantidad de insumos comprados debe ser mayor a 0.',
    };
  }

  if (isNaN(costoRaw) || costoRaw <= 0) {
    return {
      valido: false,
      error: 'El monto total pagado por los insumos debe ser mayor a $0.00.',
    };
  }

  if (creandoNuevoInsumo) {
    const limpio = nuevoInsumoNombre.trim();
    if (limpio.length < 2) {
      return {
        valido: false,
        error: 'Ingresa un nombre válido para el nuevo tipo de insumo.',
      };
    }
    if (insumosExistentes.some((i) => i.nombre.toLowerCase() === limpio.toLowerCase())) {
      return {
        valido: false,
        error: `El insumo «${limpio}» ya existe en la lista.`,
      };
    }
  }

  return { valido: true, error: null };
};

/**
 * Valida el registro de un Gasto Operativo.
 */
export const validarGastoOperativo = (
  descripcion: string,
  montoUsdtRaw: string
): ResultadoValidacion => {
  const usdtVal = parseFloat(montoUsdtRaw);

  if (descripcion.trim().length < 3) {
    return {
      valido: false,
      error: 'La descripción del gasto debe tener al menos 3 caracteres.',
    };
  }

  if (isNaN(usdtVal) || usdtVal <= 0) {
    return {
      valido: false,
      error: 'El monto del gasto debe ser mayor a $0.00.',
    };
  }

  return { valido: true, error: null };
};

/**
 * Valida el reporte de una Baja de Inventario verificando que no supere el stock físico disponible.
 */
export const validarBajaInventario = (params: {
  cantidadRaw: string;
  stockDisponible: number;
  observacion: string;
}): ResultadoValidacion => {
  const { cantidadRaw, stockDisponible, observacion } = params;
  const cant = parseInt(cantidadRaw, 10);

  if (stockDisponible <= 0) {
    return {
      valido: false,
      error: 'Este producto no tiene unidades disponibles en stock para dar de baja.',
    };
  }

  if (isNaN(cant) || cant <= 0) {
    return {
      valido: false,
      error: 'La cantidad a dar de baja debe ser al menos 1 unidad.',
    };
  }

  if (cant > stockDisponible) {
    return {
      valido: false,
      error: `No puedes dar de baja ${cant} unidades porque solo hay ${stockDisponible} disponible(s) en stock.`,
    };
  }

  if (observacion.trim().length < 3) {
    return {
      valido: false,
      error: 'Escribe una explicación breve del motivo de la baja (mínimo 3 caracteres).',
    };
  }

  return { valido: true, error: null };
};

/**
 * Valida la aplicación de un descuento promocional (por porcentaje % o por monto en $ BCV) a un producto.
 */
export const validarDescuentoProducto = (params: {
  precioBaseUsd: number;
  tipo: 'PORCENTAJE' | 'MONTO_USD';
  valorRaw: string;
}): ResultadoValidacion => {
  const { precioBaseUsd, tipo, valorRaw } = params;
  const val = parseFloat(valorRaw);

  if (isNaN(val) || val <= 0) {
    return {
      valido: false,
      error: 'Ingresa un valor de descuento mayor a 0.',
    };
  }

  if (tipo === 'PORCENTAJE') {
    if (val > 95) {
      return {
        valido: false,
        error: 'El descuento por porcentaje no puede superar el 95%.',
      };
    }
  } else {
    if (val >= precioBaseUsd) {
      return {
        valido: false,
        error: `El descuento en dólares ($${val.toFixed(2)}) no puede ser igual o mayor al precio base ($${precioBaseUsd.toFixed(2)}).`,
      };
    }
  }

  return { valido: true, error: null };
};
