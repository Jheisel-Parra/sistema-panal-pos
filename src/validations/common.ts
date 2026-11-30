export interface ResultadoValidacion {
  valido: boolean;
  error: string | null;
  valorAjustado?: number;
}

/**
 * Evita que el usuario ingrese signos negativos en campos numéricos de montos o cantidades.
 */
export const bloquearSignoNegativo = (valor: string): boolean => {
  return valor.startsWith('-');
};

/**
 * Limpia el documento de identidad (Cédula / RIF) dejando únicamente números y guiones.
 */
export const limpiarNumeroDocumento = (valor: string): string => {
  return valor.replace(/[^0-9-]/g, '');
};

/**
 * Valida que un campo de texto obligatorio cumpla con una longitud mínima.
 */
export const validarTextoObligatorio = (
  valor: string,
  nombreCampo: string,
  longitudMinima = 2
): ResultadoValidacion => {
  const limpio = valor.trim();
  if (limpio.length < longitudMinima) {
    return {
      valido: false,
      error: `El campo «${nombreCampo}» debe tener al menos ${longitudMinima} caracteres.`,
    };
  }
  return { valido: true, error: null };
};
