import { Cliente } from '../types/panal';
import { limpiarNumeroDocumento, ResultadoValidacion } from './common';

/**
 * Valida el registro de un nuevo cliente verificando formato de Cédula/RIF, unicidad y cupo no negativo.
 */
export const validarNuevoCliente = (params: {
  tipoDoc: 'V-' | 'E-' | 'J-';
  numeroDoc: string;
  nombreCompleto: string;
  limiteCreditoRaw: string;
  clientesExistentes: Cliente[];
  clienteEditandoId?: number;
}): ResultadoValidacion => {
  const {
    tipoDoc,
    numeroDoc,
    nombreCompleto,
    limiteCreditoRaw,
    clientesExistentes,
    clienteEditandoId,
  } = params;

  const docLimpio = limpiarNumeroDocumento(numeroDoc.trim());
  const nombreLimpio = nombreCompleto.trim();
  const cupoNum = parseFloat(limiteCreditoRaw);

  if (docLimpio.length < 5) {
    return {
      valido: false,
      error: 'Ingresa un número de Cédula o RIF válido (mínimo 5 dígitos).',
    };
  }

  const cedulaCompleta = `${tipoDoc}${docLimpio}`;
  const existeCedula = clientesExistentes.some(
    (c) =>
      c.id !== clienteEditandoId &&
      c.cedula_rif.toLowerCase() === cedulaCompleta.toLowerCase()
  );
  if (existeCedula) {
    return {
      valido: false,
      error: `Ya existe un cliente registrado con el documento ${cedulaCompleta}.`,
    };
  }

  if (nombreLimpio.length < 3) {
    return {
      valido: false,
      error: 'El nombre completo del cliente debe tener al menos 3 caracteres.',
    };
  }

  if (isNaN(cupoNum) || cupoNum < 0) {
    return {
      valido: false,
      error: 'El cupo de crédito no puede ser un valor negativo.',
    };
  }

  return { valido: true, error: null };
};
