import React, { useState, useMemo } from 'react';
import {
  UserPlus,
  Search,
  Phone,
  Check,
  X,
  Edit3,
  Trash2,
  Power,
  Lock,
} from 'lucide-react';
import { usePanal } from '../context/PanalContext';
import { Cliente } from '../types/panal';
import { formatearUsd, redondear2 } from '../utils/finanzas';
import {
  bloquearSignoNegativo,
  limpiarNumeroDocumento,
  validarNuevoCliente,
} from '../validations';

export const ClientesView: React.FC = () => {
  const {
    clientes,
    ventas,
    agregarCliente,
    editarCliente,
    alternarEstadoCliente,
    eliminarCliente,
  } = usePanal();

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'TODOS' | 'ACTIVOS' | 'INHABILITADOS'>('TODOS');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [clienteEditando, setClienteEditando] = useState<Cliente | null>(null);

  const [tipoDoc, setTipoDoc] = useState<'V-' | 'E-' | 'J-'>('V-');
  const [numeroDoc, setNumeroDoc] = useState('');
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [telefonoWhatsapp, setTelefonoWhatsapp] = useState('+58 412-');
  const [direccion, setDireccion] = useState('');
  const [limiteCreditoUsd, setLimiteCreditoUsd] = useState('150');
  const [errorCliente, setErrorCliente] = useState<string | null>(null);

  const clientesFiltrados = useMemo(() => {
    return clientes.filter((c) => {
      const coincideTexto =
        c.nombre_completo.toLowerCase().includes(busqueda.toLowerCase()) ||
        c.cedula_rif.toLowerCase().includes(busqueda.toLowerCase()) ||
        c.telefono_whatsapp.toLowerCase().includes(busqueda.toLowerCase());

      if (!coincideTexto) return false;
      if (filtroEstado === 'ACTIVOS') return c.activo !== false;
      if (filtroEstado === 'INHABILITADOS') return c.activo === false;
      return true;
    });
  }, [clientes, busqueda, filtroEstado]);

  const abrirModalNuevo = () => {
    setClienteEditando(null);
    setTipoDoc('V-');
    setNumeroDoc('');
    setNombreCompleto('');
    setTelefonoWhatsapp('+58 412-');
    setDireccion('');
    setLimiteCreditoUsd('150');
    setErrorCliente(null);
    setModalAbierto(true);
  };

  const abrirModalEdicion = (c: Cliente) => {
    setClienteEditando(c);
    const prefijo = c.cedula_rif.slice(0, 2).toUpperCase();
    if (prefijo === 'V-' || prefijo === 'E-' || prefijo === 'J-') {
      setTipoDoc(prefijo);
      setNumeroDoc(c.cedula_rif.slice(2));
    } else {
      setTipoDoc('V-');
      setNumeroDoc(c.cedula_rif.replace(/[^0-9-]/g, ''));
    }
    setNombreCompleto(c.nombre_completo);
    setTelefonoWhatsapp(c.telefono_whatsapp || '+58 412-');
    setDireccion(c.direccion || '');
    setLimiteCreditoUsd(String(c.limite_credito_usd));
    setErrorCliente(null);
    setModalAbierto(true);
  };

  const handleGuardarCliente = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorCliente(null);

    const validacion = validarNuevoCliente({
      tipoDoc,
      numeroDoc,
      nombreCompleto,
      limiteCreditoRaw: limiteCreditoUsd,
      clientesExistentes: clientes,
      clienteEditandoId: clienteEditando?.id,
    });

    if (!validacion.valido) {
      setErrorCliente(validacion.error);
      return;
    }

    const docLimpio = limpiarNumeroDocumento(numeroDoc.trim());
    const payload = {
      cedula_rif: `${tipoDoc}${docLimpio}`,
      nombre_completo: nombreCompleto.trim(),
      telefono_whatsapp: telefonoWhatsapp.trim(),
      direccion: direccion.trim() || 'Tienda',
      limite_credito_usd: parseFloat(limiteCreditoUsd) || 0,
    };

    if (clienteEditando) {
      editarCliente(clienteEditando.id, payload);
    } else {
      agregarCliente(payload);
    }

    setModalAbierto(false);
    setClienteEditando(null);
    setErrorCliente(null);
  };

  // Cuenta cuántas transacciones tiene un cliente para proteger la integridad referencial
  const contarVentasCliente = (clienteId: number) =>
    ventas.filter((v) => v.cliente_id === clienteId).length;

  const contarAnuladasCliente = (clienteId: number) =>
    ventas.filter((v) => v.cliente_id === clienteId && v.estado === 'ANULADA').length;

  return (
    <div className="p-3 sm:p-5 max-w-[1440px] mx-auto w-full space-y-4">
      {/* Barra Superior: Buscador + Filtro Estado + Botón Nuevo Cliente */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar cliente por nombre, cédula o teléfono..."
              className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-500 focus:bg-white"
            />
          </div>

          <div className="flex items-center bg-stone-100 p-1 rounded-xl">
            {(
              [
                { id: 'TODOS', label: 'Todos' },
                { id: 'ACTIVOS', label: 'Activos' },
                { id: 'INHABILITADOS', label: 'Inhabilitados' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroEstado(f.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  filtroEstado === f.id
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={abrirModalNuevo}
          className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" /> Nuevo Cliente
        </button>
      </div>

      {/* Lista de Clientes (Tarjetas en móvil, Tabla limpia en PC) */}
      <div className="bg-white border border-stone-200/90 rounded-2xl overflow-hidden">
        {/* Vista Móvil */}
        <div className="md:hidden divide-y divide-stone-100">
          {clientesFiltrados.map((c) => {
            const numVentas = contarVentasCliente(c.id);
            const numAnuladas = contarAnuladasCliente(c.id);
            const inhabilitado = c.activo === false;

            return (
              <div
                key={c.id}
                className={`p-3.5 space-y-2.5 ${inhabilitado ? 'bg-stone-50/70 opacity-75' : ''}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-stone-900 text-sm truncate">
                        {c.nombre_completo}
                      </span>
                      {inhabilitado && (
                        <span className="px-2 py-0.5 rounded bg-stone-200 text-stone-700 text-[10px] font-bold">
                          Inhabilitado
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-stone-400 font-mono">
                      {c.cedula_rif} {c.telefono_whatsapp && `• ${c.telefono_whatsapp}`}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    {c.saldo_deudor_usd > 0 ? (
                      <span className="text-xs font-black text-orange-600 bg-amber-50 px-2.5 py-1 rounded-lg">
                        Debe {formatearUsd(c.saldo_deudor_usd)}
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-emerald-600">Solvente</span>
                    )}
                  </div>
                </div>

                {!c.es_cliente_general && (
                  <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs">
                    <span className="text-stone-400">
                      {numVentas > 0
                        ? `${numVentas} transacción(es) asociada(s)`
                        : 'Sin transacciones'}
                      {numAnuladas > 0 && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-red-50 text-red-600 font-bold text-[10px]">
                          {numAnuladas} {numAnuladas === 1 ? 'anulada' : 'anuladas'}
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => abrirModalEdicion(c)}
                        className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => alternarEstadoCliente(c.id)}
                        className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 ${
                          inhabilitado
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                        {inhabilitado ? 'Habilitar' : 'Inhabilitar'}
                      </button>
                      {numVentas === 0 ? (
                        <button
                          type="button"
                          onClick={() => eliminarCliente(c.id)}
                          className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                          title="Eliminar cliente"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span
                          className="p-1.5 rounded-lg bg-stone-100 text-stone-300 cursor-not-allowed"
                          title="No se puede eliminar porque tiene transacciones; puedes inhabilitarlo."
                        >
                          <Lock className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Vista Desktop */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-stone-50 text-stone-500 text-[11px] uppercase border-b border-stone-200 font-semibold">
                <th className="py-3 px-4">Cédula / RIF</th>
                <th className="py-3 px-4">Cliente</th>
                <th className="py-3 px-4">WhatsApp</th>
                <th className="py-3 px-4">Dirección</th>
                <th className="py-3 px-4 text-right">Cupo Crédito</th>
                <th className="py-3 px-4 text-right">Estado / Deuda</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {clientesFiltrados.map((c) => {
                const disponible = redondear2(
                  Math.max(0, c.limite_credito_usd - c.saldo_deudor_usd)
                );
                const numVentas = contarVentasCliente(c.id);
                const numAnuladas = contarAnuladasCliente(c.id);
                const inhabilitado = c.activo === false;

                return (
                  <tr
                    key={c.id}
                    className={`hover:bg-stone-50/70 transition ${
                      inhabilitado ? 'bg-stone-50/60 opacity-75' : ''
                    }`}
                  >
                    <td className="py-3 px-4 font-mono font-bold text-stone-600 whitespace-nowrap">
                      {c.cedula_rif}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-stone-900">{c.nombre_completo}</span>
                        {inhabilitado && (
                          <span className="px-2 py-0.5 rounded-md bg-stone-200 text-stone-700 text-[10px] font-bold">
                            Inhabilitado
                          </span>
                        )}
                        {numVentas > 0 && !c.es_cliente_general && (
                          <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-500 text-[10px] font-semibold">
                            {numVentas} {numVentas === 1 ? 'venta' : 'ventas'}
                          </span>
                        )}
                        {numAnuladas > 0 && !c.es_cliente_general && (
                          <span className="px-2 py-0.5 rounded-md bg-red-50 text-red-600 text-[10px] font-bold">
                            {numAnuladas} {numAnuladas === 1 ? 'anulada' : 'anuladas'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-stone-600 whitespace-nowrap">
                      {c.telefono_whatsapp ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-600" />
                          {c.telefono_whatsapp}
                        </span>
                      ) : (
                        <span className="text-stone-300">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-stone-500 text-xs">{c.direccion}</td>
                    <td className="py-3 px-4 text-right text-stone-600 font-semibold whitespace-nowrap">
                      {c.es_cliente_general ? '—' : `${formatearUsd(disponible)} disp.`}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {c.saldo_deudor_usd > 0 ? (
                        <span className="font-black text-orange-600">
                          Debe {formatearUsd(c.saldo_deudor_usd)}
                        </span>
                      ) : (
                        <span className="text-emerald-600 font-bold text-xs">Solvente</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {c.es_cliente_general ? (
                        <span className="text-[11px] font-semibold text-stone-400">
                          Por defecto (POS)
                        </span>
                      ) : (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => abrirModalEdicion(c)}
                            className="px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs flex items-center gap-1 transition"
                            title="Editar datos del cliente"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => alternarEstadoCliente(c.id)}
                            className={`px-2.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 transition ${
                              inhabilitado
                                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                            }`}
                            title={
                              inhabilitado
                                ? 'Reactivar cliente para nuevas ventas'
                                : 'Inhabilitar cliente (no aparecerá en nuevas ventas pero conserva su historial)'
                            }
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>{inhabilitado ? 'Habilitar' : 'Inhabilitar'}</span>
                          </button>

                          {numVentas === 0 ? (
                            <button
                              type="button"
                              onClick={() => eliminarCliente(c.id)}
                              className="p-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition"
                              title="Eliminar cliente (sin transacciones asociadas)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span
                              className="p-1.5 rounded-xl bg-stone-100 text-stone-300 border border-stone-200 cursor-not-allowed"
                              title={`Protegido por integridad de base de datos: tiene ${numVentas} venta(s) registrada(s). Solo puede inhabilitarse.`}
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nuevo / Editar Cliente */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-bold text-stone-900 text-base">
                {clienteEditando ? 'Editar Cliente' : 'Nuevo Cliente'}
              </h3>
              <button
                onClick={() => {
                  setModalAbierto(false);
                  setClienteEditando(null);
                }}
                className="text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGuardarCliente} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-stone-500 font-semibold mb-1">Tipo</label>
                  <select
                    value={tipoDoc}
                    onChange={(e) => setTipoDoc(e.target.value as 'V-' | 'E-' | 'J-')}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-bold"
                  >
                    <option value="V-">V-</option>
                    <option value="E-">E-</option>
                    <option value="J-">J-</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-stone-500 font-semibold mb-1">Cédula / RIF *</label>
                  <input
                    type="text"
                    required
                    minLength={5}
                    maxLength={12}
                    placeholder="24910382"
                    value={numeroDoc}
                    onChange={(e) => {
                      setErrorCliente(null);
                      setNumeroDoc(e.target.value.replace(/[^0-9-]/g, ''));
                    }}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-stone-500 font-semibold mb-1">Nombre Completo *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="Ej: Gabriela Morales"
                  value={nombreCompleto}
                  onChange={(e) => {
                    setErrorCliente(null);
                    setNombreCompleto(e.target.value);
                  }}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-stone-500 font-semibold mb-1">WhatsApp</label>
                  <input
                    type="text"
                    value={telefonoWhatsapp}
                    onChange={(e) => setTelefonoWhatsapp(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-stone-500 font-semibold mb-1">Cupo Crédito ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={limiteCreditoUsd}
                    onChange={(e) => {
                      if (bloquearSignoNegativo(e.target.value)) return;
                      setLimiteCreditoUsd(e.target.value);
                    }}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-stone-500 font-semibold mb-1">Dirección</label>
                <input
                  type="text"
                  placeholder="Ciudad / Zona"
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              {errorCliente && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-xs font-bold text-red-700">
                  {errorCliente}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setModalAbierto(false);
                    setClienteEditando(null);
                    setErrorCliente(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-stone-100 text-stone-600 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold flex items-center gap-1"
                >
                  <Check className="w-4 h-4" />
                  {clienteEditando ? 'Guardar Cambios' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
