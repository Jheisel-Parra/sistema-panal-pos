import { DatosEmpresa } from '../types/panal';
import { ResultadoValidacion } from './common';

/**
 * Valida la información fiscal y comercial del perfil de la empresa antes de guardarla.
 */
export const validarDatosEmpresa = (datos: DatosEmpresa): ResultadoValidacion => {
  const nombre = datos.nombre_comercial.trim();
  const rif = datos.rif.trim().toUpperCase();
  const direccion = datos.direccion_fiscal.trim();
  const telefono = datos.telefono_contacto.trim();

  if (nombre.length < 2) {
    return {
      valido: false,
      error: 'El nombre comercial o razón social debe tener al menos 2 caracteres.',
    };
  }

  // Formato RIF o Cédula venezolana: J-12345678-9, V-12345678, E-..., G-...
  if (!/^[JVEGP]-\d{5,12}(-\d)?$/.test(rif)) {
    return {
      valido: false,
      error: 'El RIF debe tener un formato válido (ej. J-50482910-3 o V-24910382).',
    };
  }

  if (direccion.length < 5) {
    return {
      valido: false,
      error: 'La ubicación o dirección fiscal debe tener al menos 5 caracteres.',
    };
  }

  if (telefono.length < 7) {
    return {
      valido: false,
      error: 'Ingresa un teléfono o WhatsApp de contacto válido.',
    };
  }

  return { valido: true, error: null };
};
