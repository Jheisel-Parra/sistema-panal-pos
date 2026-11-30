import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Calendar,
  TrendingUp,
  Package,
  Users,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  FileText,
} from 'lucide-react';
import { usePanal } from '../context/PanalContext';
import { formatearUsd, formatearVes, obtenerEtiquetaMonedaBase, redondear2 } from '../utils/finanzas';
import {
  calcularTotalPaginas,
  exportarCsvExcel,
  imprimirReportePdfPaginado,
} from '../utils/reportesExport';

type TipoReporteId =
  | 'CIERRE_VENTAS'
  | 'RENTABILIDAD_SOCIOS'
  | 'VENTAS_RUBRO_MARCA'
  | 'IMPACTO_CAMBIARIO'
  | 'INVENTARIO_VALORIZADO'
  | 'REPOSICION_PROVEEDOR'
  | 'INSUMOS_EMPAQUES'
  | 'COMPRAS_GASTOS'
  | 'TOP_PRODUCTOS'
  | 'CUENTAS_POR_COBRAR'
  | 'CARTERA_CLIENTES'
  | 'ANULACIONES_MERMAS_AUDITORIA';

type GrupoReporte = 'FINANZAS' | 'INVENTARIO' | 'CLIENTES' | 'CONTROL';

interface DefinicionReporte {
  id: TipoReporteId;
  grupo: GrupoReporte;
  titulo: string;
  descripcion: string;
  archivoCsv: string;
  usaPeriodo: boolean;
}

const CATALOGO_REPORTES: DefinicionReporte[] = [
  {
    id: 'CIERRE_VENTAS',
    grupo: 'FINANZAS',
    titulo: '1. Cierre de Ventas y Métodos de Pago',
    descripcion: 'Ventas del período y desglose exacto cobrado por método de pago.',
    archivoCsv: 'panal_cierre_ventas',
    usaPeriodo: true,
  },
  {
    id: 'RENTABILIDAD_SOCIOS',
    grupo: 'FINANZAS',
    titulo: '2. Rentabilidad y Reparto de Socios',
    descripcion: 'Ingreso real USDT, reposición intocable, gastos y cuota por socio.',
    archivoCsv: 'panal_rentabilidad_socios',
    usaPeriodo: true,
  },
  {
    id: 'VENTAS_RUBRO_MARCA',
    grupo: 'FINANZAS',
    titulo: '3. Ventas por Rubro y Marca',
    descripcion: 'Facturación nominal, unidades y margen real por categoría y marca.',
    archivoCsv: 'panal_ventas_rubro_marca',
    usaPeriodo: true,
  },
  {
    id: 'IMPACTO_CAMBIARIO',
    grupo: 'FINANZAS',
    titulo: '4. Impacto Cambiario y Tasas',
    descripcion: 'Histórico de tasas BCV/€/USDT y brecha cambiaria absorbida.',
    archivoCsv: 'panal_impacto_cambiario',
    usaPeriodo: true,
  },
  {
    id: 'INVENTARIO_VALORIZADO',
    grupo: 'INVENTARIO',
    titulo: '5. Inventario Valorizado General',
    descripcion: 'Stock actual, reservado, costo USDT, precio y capital invertido.',
    archivoCsv: 'panal_inventario_valorizado',
    usaPeriodo: false,
  },
  {
    id: 'REPOSICION_PROVEEDOR',
    grupo: 'INVENTARIO',
    titulo: '6. Stock Crítico por Proveedor',
    descripcion: 'Productos agotados o en stock mínimo agrupados por proveedor.',
    archivoCsv: 'panal_reposicion_stock',
    usaPeriodo: false,
  },
  {
    id: 'INSUMOS_EMPAQUES',
    grupo: 'INVENTARIO',
    titulo: '7. Inventario y Costo de Insumos',
    descripcion: 'Existencias actuales de empaques, bolsas y valorización en USDT.',
    archivoCsv: 'panal_insumos_empaques',
    usaPeriodo: false,
  },
  {
    id: 'COMPRAS_GASTOS',
    grupo: 'INVENTARIO',
    titulo: '8. Compras y Gastos Operativos',
    descripcion: 'Salidas de caja por reposición de mercancía, insumos y gastos.',
    archivoCsv: 'panal_compras_gastos',
    usaPeriodo: true,
  },
  {
    id: 'TOP_PRODUCTOS',
    grupo: 'CLIENTES',
    titulo: '9. Top Productos Más Vendidos',
    descripcion: 'Ranking por unidades vendidas, facturación y ganancia real USDT.',
    archivoCsv: 'panal_top_productos',
    usaPeriodo: true,
  },
  {
    id: 'CUENTAS_POR_COBRAR',
    grupo: 'CLIENTES',
    titulo: '10. Cuentas por Cobrar y Apartados',
    descripcion: 'Saldos pendientes de clientes, abonos y fechas de vencimiento.',
    archivoCsv: 'panal_cuentas_por_cobrar',
    usaPeriodo: false,
  },
  {
    id: 'CARTERA_CLIENTES',
    grupo: 'CLIENTES',
    titulo: '11. Cartera y Frecuencia de Clientes',
    descripcion: 'Volumen comprado por cliente, deuda activa y ventas anuladas.',
    archivoCsv: 'panal_cartera_clientes',
    usaPeriodo: false,
  },
  {
    id: 'ANULACIONES_MERMAS_AUDITORIA',
    grupo: 'CONTROL',
    titulo: '12. Anulaciones, Mermas y Auditoría',
    descripcion: 'Ventas anuladas, cambios, bajas de stock y eventos de auditoría.',
    archivoCsv: 'panal_control_auditoria',
    usaPeriodo: true,
  },
];

const GRUPOS_META: { id: GrupoReporte; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'FINANZAS', label: 'Finanzas y Ventas', Icon: TrendingUp },
  { id: 'INVENTARIO', label: 'Inventario y Compras', Icon: Package },
  { id: 'CLIENTES', label: 'Clientes y Productos', Icon: Users },
  { id: 'CONTROL', label: 'Control y Auditoría', Icon: ShieldAlert },
];

export const ReportesView: React.FC = () => {
  const {
    usuarioActual,
    datosEmpresa,
    tasaActiva,
    historialTasas,
    ventas,
    productos,
    categorias,
    insumos,
    compras,
    gastos,
    bajasInventario,
    clientes,
    proveedores,
    bitacora,
  } = usePanal();

  const [grupoActivo, setGrupoActivo] = useState<GrupoReporte>('FINANZAS');
  const [reporteId, setReporteId] = useState<TipoReporteId>('CIERRE_VENTAS');
  const [periodo, setPeriodo] = useState<'TODO' | 'HOY' | '7D' | 'MES' | 'RANGO'>('TODO');
  const [fechaDesde, setFechaDesde] = useState<string>(() =>
    new Date(new Date().setDate(1)).toISOString().slice(0, 10)
  );
  const [fechaHasta, setFechaHasta] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [numeroSocios, setNumeroSocios] = useState<1 | 2 | 3>(2);
  const [proveedorFiltro, setProveedorFiltro] = useState<string>('TODOS');
  const [paginaPreview, setPaginaPreview] = useState<number>(1);

  const FILAS_POR_PAGINA_PDF = 16;
  const FILAS_POR_PAGINA_UI = 12;

  const etiquetaBase = obtenerEtiquetaMonedaBase(datosEmpresa.moneda_base_precios);
  const defActual =
    CATALOGO_REPORTES.find((r) => r.id === reporteId) || CATALOGO_REPORTES[0];

  const fechaRefIso = useMemo(() => {
    if (ventas.length > 0) {
      const ordenadas = [...ventas].map((v) => v.fecha_venta.slice(0, 10)).sort();
      return ordenadas[ordenadas.length - 1];
    }
    return new Date().toISOString().slice(0, 10);
  }, [ventas]);

  const cumplePeriodo = (fechaStr: string): boolean => {
    if (periodo === 'TODO') return true;
    const f = fechaStr.slice(0, 10);
    if (periodo === 'HOY') return f === fechaRefIso;
    if (periodo === 'MES') return f.slice(0, 7) === fechaRefIso.slice(0, 7);
    if (periodo === '7D') {
      const dRef = new Date(fechaRefIso);
      const dItem = new Date(f);
      const diffDias = (dRef.getTime() - dItem.getTime()) / (1000 * 60 * 60 * 24);
      return diffDias >= -1 && diffDias <= 7;
    }
    if (periodo === 'RANGO') {
      if (fechaDesde && f < fechaDesde) return false;
      if (fechaHasta && f > fechaHasta) return false;
      return true;
    }
    return true;
  };

  const etiquetaPeriodo = useMemo(() => {
    if (!defActual.usaPeriodo) return 'Corte actual del sistema';
    if (periodo === 'TODO') return 'Histórico completo';
    if (periodo === 'HOY') return `Día (${fechaRefIso})`;
    if (periodo === '7D') return `Últimos 7 días (hasta ${fechaRefIso})`;
    if (periodo === 'MES') return `Mes (${fechaRefIso.slice(0, 7)})`;
    return `Rango: ${fechaDesde || '...'} al ${fechaHasta || '...'}`;
  }, [defActual.usaPeriodo, periodo, fechaRefIso, fechaDesde, fechaHasta]);

  const obtenerTasaUsdtPorFecha = (fechaStr: string): number => {
    const fechaDia = fechaStr.slice(0, 10);
    const exacto = historialTasas.find((t) => t.creado_en.slice(0, 10) === fechaDia);
    if (exacto) return exacto.tasa_usdt_ves;
    const anterior = historialTasas.find((t) => t.creado_en.slice(0, 10) <= fechaDia);
    return anterior ? anterior.tasa_usdt_ves : tasaActiva.tasa_usdt_ves;
  };

  // Construcción dinámica de KPIs, Encabezados y Filas según el reporte elegido
  const reporteData = useMemo(() => {
    const ventasPeriodo = ventas.filter((v) => cumplePeriodo(v.fecha_venta));
    const ventasActivas = ventasPeriodo.filter((v) => v.estado !== 'ANULADA');
    const gastosPeriodo = gastos.filter((g) => cumplePeriodo(g.fecha_gasto));
    const comprasPeriodo = compras.filter((c) => cumplePeriodo(c.fecha_compra));
    const bajasPeriodo = bajasInventario.filter((b) => cumplePeriodo(b.fecha_baja));

    switch (reporteId) {
      case 'CIERRE_VENTAS': {
        const totalNominal = redondear2(
          ventasActivas.reduce((acc, v) => acc + v.total_nominal_usd, 0)
        );
        const totalVes = redondear2(
          ventasActivas.reduce((acc, v) => acc + v.total_equivalente_ves, 0)
        );
        const totalRealUsdt = redondear2(
          ventasActivas.reduce((acc, v) => acc + v.ingreso_real_usdt, 0)
        );
        const anuladasCount = ventasPeriodo.length - ventasActivas.length;

        const porMetodo: Record<string, { montoOrig: number; moneda: string; usdt: number; ops: number }> = {};
        ventasActivas.forEach((v) => {
          v.pagos.forEach((p) => {
            if (!porMetodo[p.metodo_nombre]) {
              porMetodo[p.metodo_nombre] = {
                montoOrig: 0,
                moneda: p.moneda,
                usdt: 0,
                ops: 0,
              };
            }
            porMetodo[p.metodo_nombre].montoOrig += p.monto_nominal_usd;
            porMetodo[p.metodo_nombre].usdt += p.equivalente_real_usdt;
            porMetodo[p.metodo_nombre].ops += 1;
          });
        });

        const filasVentas = ventasPeriodo.map((v) => [
          v.numero_control,
          v.fecha_venta,
          v.cliente_nombre,
          v.modalidad,
          v.estado === 'ANULADA' ? 'ANULADA' : 'ACTIVA',
          v.estado === 'ANULADA' ? '0.00' : v.total_nominal_usd.toFixed(2),
          v.estado === 'ANULADA' ? '0.00' : v.total_equivalente_ves.toFixed(2),
          v.estado === 'ANULADA' ? '0.00' : v.ingreso_real_usdt.toFixed(2),
          v.estado === 'ANULADA'
            ? '0.00'
            : redondear2(v.ingreso_real_usdt * v.tasa_usdt_snapshot).toFixed(2),
          v.pagos.map((p) => p.metodo_nombre).join(' + ') || 'Sin abonos',
        ]);

        const totalRealVes = redondear2(
          ventasActivas.reduce(
            (acc, v) => acc + v.ingreso_real_usdt * v.tasa_usdt_snapshot,
            0
          )
        );

        const resumenMetodos = Object.entries(porMetodo)
          .map(([m, d]) => `${m}: ${d.usdt.toFixed(2)} USDT`)
          .join(' | ');

        return {
          kpis: [
            { label: `Ventas Activas (${ventasActivas.length})`, valor: formatearUsd(totalNominal) },
            { label: 'Facturado Bs.', valor: formatearVes(totalVes) },
            {
              label: 'Cobrado Real',
              valor: `${totalRealUsdt.toFixed(2)} USDT • ${formatearVes(totalRealVes)}`,
            },
            { label: 'Anuladas', valor: String(anuladasCount) },
          ],
          notaExtra: resumenMetodos ? `Cuadre por método: ${resumenMetodos}` : undefined,
          encabezados: [
            'Control',
            'Fecha',
            'Cliente',
            'Modalidad',
            'Estado',
            `Total (${etiquetaBase})`,
            'Total Bs.',
            'Real USDT',
            'Real Bs. (Día)',
            'Métodos de Pago',
          ],
          filas: filasVentas,
        };
      }

      case 'RENTABILIDAD_SOCIOS': {
        const ingresoReal = redondear2(
          ventasActivas.reduce((acc, v) => acc + v.ingreso_real_usdt, 0)
        );
        const ingresoRealVes = redondear2(
          ventasActivas.reduce((acc, v) => acc + v.ingreso_real_usdt * v.tasa_usdt_snapshot, 0)
        );
        const costoReposicion = redondear2(
          ventasActivas.reduce(
            (acc, v) => acc + v.costo_productos_total_usdt + v.costo_insumos_total_usdt,
            0
          )
        );
        const costoReposicionVes = redondear2(
          ventasActivas.reduce(
            (acc, v) =>
              acc +
              (v.costo_productos_total_usdt + v.costo_insumos_total_usdt) * v.tasa_usdt_snapshot,
            0
          )
        );
        const gastosUsdt = redondear2(
          gastosPeriodo.reduce((acc, g) => acc + g.equivalente_real_usdt, 0)
        );
        const gastosVes = redondear2(
          gastosPeriodo.reduce(
            (acc, g) =>
              acc + (g.monto_pagado_ves ?? g.equivalente_real_usdt * g.tasa_usdt_snapshot),
            0
          )
        );
        const mermasUsdt = redondear2(
          bajasPeriodo.reduce((acc, b) => acc + b.perdida_total_usdt, 0)
        );
        const mermasVes = redondear2(
          bajasPeriodo.reduce(
            (acc, b) => acc + b.perdida_total_usdt * obtenerTasaUsdtPorFecha(b.fecha_baja),
            0
          )
        );
        const utilidadNeta = redondear2(
          ingresoReal - costoReposicion - gastosUsdt - mermasUsdt
        );
        const utilidadNetaVes = redondear2(
          ingresoRealVes - costoReposicionVes - gastosVes - mermasVes
        );
        const cuotaSocio = redondear2(Math.max(0, utilidadNeta) / numeroSocios);
        const cuotaSocioVes = redondear2(Math.max(0, utilidadNetaVes) / numeroSocios);

        const filas: (string | number)[][] = [
          ['(+) Ingreso Real Cobrado en Ventas', `${ingresoReal.toFixed(2)} USDT`, formatearVes(ingresoRealVes)],
          ['(-) Fondo Intocable Reposición (Stock + Insumos)', `-${costoReposicion.toFixed(2)} USDT`, `-${formatearVes(costoReposicionVes)}`],
          ['(-) Gastos Operativos del Período', `-${gastosUsdt.toFixed(2)} USDT`, `-${formatearVes(gastosVes)}`],
          ['(-) Bajas y Mermas de Inventario', `-${mermasUsdt.toFixed(2)} USDT`, `-${formatearVes(mermasVes)}`],
          ['(=) UTILIDAD NETA REPARTIBLE', `${utilidadNeta.toFixed(2)} USDT`, formatearVes(utilidadNetaVes)],
          ...Array.from({ length: numeroSocios }, (_, i) => [
            `Cuota Socio #${i + 1} (${Math.round(100 / numeroSocios)}%)`,
            `${cuotaSocio.toFixed(2)} USDT`,
            formatearVes(cuotaSocioVes),
          ]),
        ];

        return {
          kpis: [
            { label: 'Ingreso Real', valor: `${ingresoReal.toFixed(2)} USDT • ${formatearVes(ingresoRealVes)}` },
            { label: 'Reposición Intocable', valor: `${costoReposicion.toFixed(2)} USDT • ${formatearVes(costoReposicionVes)}` },
            { label: 'Utilidad Neta Libre', valor: `${utilidadNeta.toFixed(2)} USDT • ${formatearVes(utilidadNetaVes)}` },
            { label: `Por Socio (${numeroSocios})`, valor: `${cuotaSocio.toFixed(2)} USDT • ${formatearVes(cuotaSocioVes)}` },
          ],
          encabezados: ['Concepto Financiero', 'Monto (USDT)', 'Equivalente Bs. (Tasa del día)'],
          filas,
        };
      }

      case 'VENTAS_RUBRO_MARCA': {
        const mapa: Record<
          string,
          {
            rubro: string;
            marca: string;
            unidades: number;
            nominal: number;
            nominalVes: number;
            costoUsdt: number;
            costoVes: number;
          }
        > = {};

        ventasActivas.forEach((v) => {
          v.detalles.forEach((d) => {
            const prod = productos.find(
              (p) => p.variantes.some((va) => va.id === d.variante_id || va.sku === d.sku)
            );
            const cat = categorias.find((c) => c.id === prod?.categoria_id);
            const rubro = cat?.nombre || 'General';
            const marca = prod?.marca || 'Genérico';
            const clave = `${rubro}__${marca}`;
            if (!mapa[clave]) {
              mapa[clave] = {
                rubro,
                marca,
                unidades: 0,
                nominal: 0,
                nominalVes: 0,
                costoUsdt: 0,
                costoVes: 0,
              };
            }
            mapa[clave].unidades += d.cantidad;
            mapa[clave].nominal += d.subtotal_nominal_usd;
            mapa[clave].nominalVes += d.subtotal_nominal_usd * v.tasa_bcv_snapshot;
            mapa[clave].costoUsdt += d.subtotal_costo_usdt;
            mapa[clave].costoVes += d.subtotal_costo_usdt * v.tasa_usdt_snapshot;
          });
        });

        const lista = Object.values(mapa).sort((a, b) => b.nominal - a.nominal);
        const totalUnidades = lista.reduce((acc, x) => acc + x.unidades, 0);
        const totalNominal = redondear2(lista.reduce((acc, x) => acc + x.nominal, 0));
        const totalNominalVes = redondear2(lista.reduce((acc, x) => acc + x.nominalVes, 0));

        return {
          kpis: [
            { label: 'Marcas con Movimiento', valor: String(lista.length) },
            { label: 'Unidades Vendidas', valor: String(totalUnidades) },
            { label: 'Facturación Nominal', valor: formatearUsd(totalNominal) },
            { label: 'Facturado Bs. (Día)', valor: formatearVes(totalNominalVes) },
          ],
          encabezados: [
            'Rubro / Categoría',
            'Marca',
            'Unidades',
            `Facturado (${etiquetaBase})`,
            'Facturado Bs. (Día)',
            'Reposición USDT',
            'Reposición Bs. (Día)',
          ],
          filas: lista.map((x) => [
            x.rubro,
            x.marca,
            x.unidades,
            redondear2(x.nominal).toFixed(2),
            redondear2(x.nominalVes).toFixed(2),
            redondear2(x.costoUsdt).toFixed(2),
            redondear2(x.costoVes).toFixed(2),
          ]),
        };
      }

      case 'IMPACTO_CAMBIARIO': {
        const perdidaTotalUsdt = redondear2(
          ventasActivas.reduce((acc, v) => acc + v.perdida_diferencial_usdt, 0)
        );
        const filasTasas = historialTasas
          .filter((t) => cumplePeriodo(t.creado_en))
          .map((t) => {
            const bcv = t.tasa_dolar_bcv_oficial_ves || t.tasa_bcv_ves;
            const brechaPct = bcv > 0 ? redondear2(((t.tasa_usdt_ves - bcv) / bcv) * 100) : 0;
            return [
              t.creado_en,
              t.fuente,
              bcv.toFixed(2),
              (t.tasa_euro_bcv_ves || bcv * 1.08).toFixed(2),
              t.tasa_usdt_ves.toFixed(2),
              `${brechaPct.toFixed(2)}%`,
            ];
          });

        return {
          kpis: [
            { label: 'Brecha Absorbida', valor: `${perdidaTotalUsdt.toFixed(2)} USDT` },
            { label: 'Tasa BCV Actual', valor: `Bs. ${tasaActiva.tasa_bcv_ves.toFixed(2)}` },
            { label: 'Tasa USDT Actual', valor: `Bs. ${tasaActiva.tasa_usdt_ves.toFixed(2)}` },
            { label: 'Registros de Tasa', valor: String(filasTasas.length) },
          ],
          encabezados: ['Fecha Registro', 'Fuente', 'USD BCV (Bs.)', 'EUR BCV (Bs.)', 'USDT (Bs.)', 'Brecha %'],
          filas: filasTasas,
        };
      }

      case 'INVENTARIO_VALORIZADO': {
        const filas: (string | number)[][] = [];
        let capitalTotalUsdt = 0;
        let unidadesTotales = 0;
        let valorVentaNominal = 0;

        productos.forEach((p) => {
          if (proveedorFiltro !== 'TODOS' && (p.proveedor_nombre || 'Sin proveedor') !== proveedorFiltro) {
            return;
          }
          const cat = categorias.find((c) => c.id === p.categoria_id)?.nombre || 'General';
          p.variantes.forEach((v) => {
            const cap = redondear2(v.stock_actual * v.costo_unitario_usdt);
            const capVes = redondear2(cap * tasaActiva.tasa_usdt_ves);
            const precioVes = redondear2(v.precio_nominal_usd * tasaActiva.tasa_bcv_ves);
            capitalTotalUsdt += cap;
            unidadesTotales += v.stock_actual;
            valorVentaNominal += redondear2(v.stock_actual * v.precio_nominal_usd);
            filas.push([
              v.sku,
              p.nombre,
              v.nombre_variante,
              cat,
              p.marca,
              p.proveedor_nombre || 'Sin proveedor',
              v.stock_actual,
              v.stock_reservado,
              v.costo_unitario_usdt.toFixed(2),
              v.precio_nominal_usd.toFixed(2),
              precioVes.toFixed(2),
              cap.toFixed(2),
              capVes.toFixed(2),
            ]);
          });
        });

        const capitalTotalVes = redondear2(capitalTotalUsdt * tasaActiva.tasa_usdt_ves);

        return {
          kpis: [
            { label: 'SKUs Listados', valor: String(filas.length) },
            { label: 'Unidades en Stock', valor: String(unidadesTotales) },
            {
              label: 'Capital Invertido',
              valor: `${redondear2(capitalTotalUsdt).toFixed(2)} USDT • ${formatearVes(capitalTotalVes)}`,
            },
            { label: 'Valor Venta Total', valor: formatearUsd(redondear2(valorVentaNominal)) },
          ],
          encabezados: [
            'SKU',
            'Producto',
            'Variante',
            'Rubro',
            'Marca',
            'Proveedor',
            'Stock',
            'Reserv.',
            'Costo USDT',
            `Precio (${etiquetaBase})`,
            'Precio Bs.',
            'Capital USDT',
            'Capital Bs.',
          ],
          filas,
        };
      }

      case 'REPOSICION_PROVEEDOR': {
        const filas: (string | number)[][] = [];
        let costoEstimadoReposicion = 0;

        productos.forEach((p) => {
          if (proveedorFiltro !== 'TODOS' && (p.proveedor_nombre || 'Sin proveedor') !== proveedorFiltro) {
            return;
          }
          p.variantes.forEach((v) => {
            if (v.activo === false) return;
            if (v.stock_actual <= v.stock_minimo) {
              const sugerido = Math.max(5, v.stock_minimo * 2 - v.stock_actual);
              const costoSug = redondear2(sugerido * v.costo_unitario_usdt);
              const costoSugVes = redondear2(costoSug * tasaActiva.tasa_usdt_ves);
              costoEstimadoReposicion += costoSug;
              filas.push([
                p.proveedor_nombre || 'Sin proveedor',
                v.sku,
                `${p.nombre} (${v.nombre_variante})`,
                v.stock_actual,
                v.stock_minimo,
                v.stock_actual === 0 ? 'AGOTADO' : 'STOCK BAJO',
                sugerido,
                v.costo_unitario_usdt.toFixed(2),
                costoSug.toFixed(2),
                costoSugVes.toFixed(2),
              ]);
            }
          });
        });

        filas.sort((a, b) => String(a[0]).localeCompare(String(b[0])));
        const costoEstVes = redondear2(costoEstimadoReposicion * tasaActiva.tasa_usdt_ves);

        return {
          kpis: [
            { label: 'Productos Críticos', valor: String(filas.length) },
            {
              label: 'Agotados (0 uds)',
              valor: String(filas.filter((f) => f[5] === 'AGOTADO').length),
            },
            {
              label: 'Inversión Sugerida',
              valor: `${redondear2(costoEstimadoReposicion).toFixed(2)} USDT • ${formatearVes(costoEstVes)}`,
            },
          ],
          encabezados: [
            'Proveedor',
            'SKU',
            'Producto',
            'Actual',
            'Mínimo',
            'Estado',
            'Sug. Pedir',
            'Costo Unit. USDT',
            'Est. Reposición USDT',
            'Est. Reposición Bs.',
          ],
          filas,
        };
      }

      case 'INSUMOS_EMPAQUES': {
        const valorInsumosUsdt = redondear2(
          insumos.reduce((acc, i) => acc + i.stock_actual * i.costo_unitario_usdt, 0)
        );
        const valorInsumosVes = redondear2(valorInsumosUsdt * tasaActiva.tasa_usdt_ves);
        const criticos = insumos.filter((i) => i.stock_actual <= i.stock_minimo).length;

        return {
          kpis: [
            { label: 'Total Insumos', valor: String(insumos.length) },
            { label: 'En Stock Crítico', valor: String(criticos) },
            {
              label: 'Valor en Almacén',
              valor: `${valorInsumosUsdt.toFixed(2)} USDT • ${formatearVes(valorInsumosVes)}`,
            },
          ],
          encabezados: [
            'Código',
            'Insumo / Empaque',
            'Unidad',
            'Stock Actual',
            'Mínimo',
            'Costo Unit. USDT',
            'Total USDT',
            'Total Bs.',
          ],
          filas: insumos.map((i) => {
            const totUsdt = redondear2(i.stock_actual * i.costo_unitario_usdt);
            const totVes = redondear2(totUsdt * tasaActiva.tasa_usdt_ves);
            return [
              i.codigo,
              i.nombre,
              i.unidad_medida,
              i.stock_actual,
              i.stock_minimo,
              i.costo_unitario_usdt.toFixed(2),
              totUsdt.toFixed(2),
              totVes.toFixed(2),
            ];
          }),
        };
      }

      case 'COMPRAS_GASTOS': {
        const totalCompras = redondear2(
          comprasPeriodo.reduce((acc, c) => acc + c.total_compra_usdt, 0)
        );
        const totalComprasVes = redondear2(
          comprasPeriodo.reduce(
            (acc, c) => acc + c.total_compra_usdt * c.tasa_usdt_snapshot,
            0
          )
        );
        const totalGastos = redondear2(
          gastosPeriodo.reduce((acc, g) => acc + g.equivalente_real_usdt, 0)
        );
        const totalGastosVes = redondear2(
          gastosPeriodo.reduce(
            (acc, g) =>
              acc + (g.monto_pagado_ves ?? g.equivalente_real_usdt * g.tasa_usdt_snapshot),
            0
          )
        );

        const filas: (string | number)[][] = [
          ...comprasPeriodo.map((c) => [
            c.fecha_compra,
            'COMPRA STOCK',
            c.codigo_compra,
            c.proveedor_nombre,
            `${c.cantidad}x ${c.producto_nombre} (${c.nombre_variante})`,
            c.total_compra_usdt.toFixed(2),
            redondear2(c.total_compra_usdt * c.tasa_usdt_snapshot).toFixed(2),
          ]),
          ...gastosPeriodo.map((g) => {
            const vesDia =
              g.monto_pagado_ves ?? redondear2(g.equivalente_real_usdt * g.tasa_usdt_snapshot);
            return [
              g.fecha_gasto,
              `GASTO (${g.categoria})`,
              `G-${g.id}`,
              g.metodo_pago_nombre,
              g.descripcion,
              g.equivalente_real_usdt.toFixed(2),
              vesDia.toFixed(2),
            ];
          }),
        ].sort((a, b) => String(b[0]).localeCompare(String(a[0])));

        return {
          kpis: [
            {
              label: 'Compras de Stock',
              valor: `${totalCompras.toFixed(2)} USDT • ${formatearVes(totalComprasVes)}`,
            },
            {
              label: 'Gastos Operativos',
              valor: `${totalGastos.toFixed(2)} USDT • ${formatearVes(totalGastosVes)}`,
            },
            {
              label: 'Total Egresos',
              valor: `${redondear2(totalCompras + totalGastos).toFixed(2)} USDT • ${formatearVes(
                redondear2(totalComprasVes + totalGastosVes)
              )}`,
            },
          ],
          encabezados: [
            'Fecha',
            'Tipo',
            'Referencia',
            'Proveedor / Método',
            'Detalle',
            'Monto (USDT)',
            'Monto Bs. (Día)',
          ],
          filas,
        };
      }

      case 'TOP_PRODUCTOS': {
        const mapa: Record<
          string,
          {
            sku: string;
            nombre: string;
            unidades: number;
            nominal: number;
            nominalVes: number;
            costo: number;
          }
        > = {};

        ventasActivas.forEach((v) => {
          v.detalles.forEach((d) => {
            if (!mapa[d.sku]) {
              mapa[d.sku] = {
                sku: d.sku,
                nombre: `${d.producto_nombre} (${d.nombre_variante})`,
                unidades: 0,
                nominal: 0,
                nominalVes: 0,
                costo: 0,
              };
            }
            mapa[d.sku].unidades += d.cantidad;
            mapa[d.sku].nominal += d.subtotal_nominal_usd;
            mapa[d.sku].nominalVes += d.subtotal_nominal_usd * v.tasa_bcv_snapshot;
            mapa[d.sku].costo += d.subtotal_costo_usdt;
          });
        });

        const ranking = Object.values(mapa).sort((a, b) => b.unidades - a.unidades);
        const totalUds = ranking.reduce((acc, r) => acc + r.unidades, 0);

        return {
          kpis: [
            { label: 'Productos Vendidos', valor: String(ranking.length) },
            { label: 'Total Unidades', valor: String(totalUds) },
            {
              label: 'Producto Líder',
              valor: ranking[0] ? `${ranking[0].unidades} uds` : 'N/A',
            },
          ],
          encabezados: [
            '#',
            'SKU',
            'Producto / Variante',
            'Unidades',
            `Facturado (${etiquetaBase})`,
            'Facturado Bs. (Día)',
            'Costo USDT',
          ],
          filas: ranking.map((r, idx) => [
            idx + 1,
            r.sku,
            r.nombre,
            r.unidades,
            redondear2(r.nominal).toFixed(2),
            redondear2(r.nominalVes).toFixed(2),
            redondear2(r.costo).toFixed(2),
          ]),
        };
      }

      case 'CUENTAS_POR_COBRAR': {
        const pendientes = ventas.filter(
          (v) => v.estado !== 'ANULADA' && v.saldo_pendiente_usd > 0.01
        );
        const totalDeuda = redondear2(
          pendientes.reduce((acc, v) => acc + v.saldo_pendiente_usd, 0)
        );
        const totalAbonado = redondear2(
          pendientes.reduce((acc, v) => acc + v.monto_abonado_usd, 0)
        );

        const totalAbonadoVes = redondear2(
          pendientes.reduce(
            (acc, v) =>
              acc +
              v.pagos.reduce(
                (pAcc, p) => pAcc + (p.monto_recibido_ves ?? p.monto_nominal_usd * p.tasa_bcv_snapshot),
                0
              ),
            0
          )
        );

        return {
          kpis: [
            { label: 'Cuentas Activas', valor: String(pendientes.length) },
            { label: 'Total Abonado', valor: `${formatearUsd(totalAbonado)} • ${formatearVes(totalAbonadoVes)}` },
            { label: 'Saldo por Cobrar', valor: formatearUsd(totalDeuda) },
            {
              label: 'Pendiente Bs. (Hoy)',
              valor: formatearVes(redondear2(totalDeuda * tasaActiva.tasa_bcv_ves)),
            },
          ],
          encabezados: [
            'Control',
            'Cliente',
            'Modalidad',
            'Fecha Venta',
            'Vencimiento',
            `Total (${etiquetaBase})`,
            'Total Orig. Bs.',
            'Abonado',
            'Abonado Bs. (Día)',
            'Pendiente',
            'Pendiente Bs. (Hoy)',
          ],
          filas: pendientes.map((v) => {
            const abonadoVes = redondear2(
              v.pagos.reduce(
                (pAcc, p) => pAcc + (p.monto_recibido_ves ?? p.monto_nominal_usd * p.tasa_bcv_snapshot),
                0
              )
            );
            return [
              v.numero_control,
              v.cliente_nombre,
              v.modalidad,
              v.fecha_venta,
              v.fecha_vencimiento || 'Sin límite',
              v.total_nominal_usd.toFixed(2),
              v.total_equivalente_ves.toFixed(2),
              v.monto_abonado_usd.toFixed(2),
              abonadoVes.toFixed(2),
              v.saldo_pendiente_usd.toFixed(2),
              redondear2(v.saldo_pendiente_usd * tasaActiva.tasa_bcv_ves).toFixed(2),
            ];
          }),
        };
      }

      case 'CARTERA_CLIENTES': {
        const filas = clientes.map((c) => {
          const delCliente = ventas.filter((v) => v.cliente_id === c.id);
          const activas = delCliente.filter((v) => v.estado !== 'ANULADA');
          const anuladas = delCliente.filter((v) => v.estado === 'ANULADA').length;
          const totalComprado = redondear2(
            activas.reduce((acc, v) => acc + v.total_nominal_usd, 0)
          );
          const totalCompradoVes = redondear2(
            activas.reduce((acc, v) => acc + v.total_equivalente_ves, 0)
          );
          return {
            cedula: c.cedula_rif,
            nombre: c.nombre_completo,
            tel: c.telefono_whatsapp || '—',
            activasCount: activas.length,
            anuladas,
            totalComprado,
            totalCompradoVes,
            deuda: c.saldo_deudor_usd,
            deudaVes: redondear2(c.saldo_deudor_usd * tasaActiva.tasa_bcv_ves),
          };
        });

        filas.sort((a, b) => b.totalComprado - a.totalComprado);

        return {
          kpis: [
            { label: 'Clientes Registrados', valor: String(clientes.length) },
            {
              label: 'Con Deuda Activa',
              valor: String(clientes.filter((c) => c.saldo_deudor_usd > 0.01).length),
            },
          ],
          encabezados: [
            'Cédula / RIF',
            'Cliente',
            'Teléfono',
            'Compras Activas',
            'Anuladas',
            `Volumen (${etiquetaBase})`,
            'Volumen Bs. (Día)',
            `Deuda (${etiquetaBase})`,
            'Deuda Bs. (Hoy)',
          ],
          filas: filas.map((f) => [
            f.cedula,
            f.nombre,
            f.tel,
            f.activasCount,
            f.anuladas,
            f.totalComprado.toFixed(2),
            f.totalCompradoVes.toFixed(2),
            f.deuda.toFixed(2),
            f.deudaVes.toFixed(2),
          ]),
        };
      }

      case 'ANULACIONES_MERMAS_AUDITORIA': {
        const anuladas = ventasPeriodo.filter((v) => v.estado === 'ANULADA');
        const totalMermas = redondear2(
          bajasPeriodo.reduce((acc, b) => acc + b.perdida_total_usdt, 0)
        );
        const totalMermasVes = redondear2(
          bajasPeriodo.reduce(
            (acc, b) => acc + b.perdida_total_usdt * obtenerTasaUsdtPorFecha(b.fecha_baja),
            0
          )
        );
        const eventosAuditoria = bitacora.filter((e) => cumplePeriodo(e.creado_en));

        const filas: (string | number)[][] = [
          ...anuladas.map((v) => [
            v.fecha_anulacion || v.fecha_venta,
            'VENTA ANULADA',
            v.numero_control,
            v.cliente_nombre,
            v.motivo_anulacion || 'Sin motivo',
            `${v.total_nominal_usd.toFixed(2)} ${etiquetaBase} (${formatearVes(
              v.total_equivalente_ves
            )})`,
          ]),
          ...bajasPeriodo.map((b) => [
            b.fecha_baja,
            `MERMA (${b.motivo})`,
            b.sku,
            b.usuario_nombre,
            `${b.cantidad}x ${b.producto_nombre} - ${b.observacion}`,
            `-${b.perdida_total_usdt.toFixed(2)} USDT (${formatearVes(
              redondear2(b.perdida_total_usdt * obtenerTasaUsdtPorFecha(b.fecha_baja))
            )})`,
          ]),
          ...eventosAuditoria.slice(0, 40).map((a) => [
            a.creado_en,
            a.accion,
            a.entidad_id,
            a.usuario_nombre,
            `Entidad: ${a.entidad}`,
            '—',
          ]),
        ];

        return {
          kpis: [
            { label: 'Ventas Anuladas', valor: String(anuladas.length) },
            {
              label: 'Bajas / Mermas',
              valor: `${totalMermas.toFixed(2)} USDT • ${formatearVes(totalMermasVes)}`,
            },
            { label: 'Eventos Auditoría', valor: String(eventosAuditoria.length) },
          ],
          encabezados: [
            'Fecha',
            'Tipo / Acción',
            'Referencia',
            'Responsable',
            'Detalle / Motivo',
            'Impacto',
          ],
          filas,
        };
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    reporteId,
    periodo,
    fechaDesde,
    fechaHasta,
    numeroSocios,
    proveedorFiltro,
    ventas,
    productos,
    categorias,
    insumos,
    compras,
    gastos,
    bajasInventario,
    clientes,
    historialTasas,
    bitacora,
    tasaActiva,
    etiquetaBase,
  ]);

  const totalPaginasUi = calcularTotalPaginas(reporteData.filas.length, FILAS_POR_PAGINA_UI);
  const totalPaginasPdf = calcularTotalPaginas(reporteData.filas.length, FILAS_POR_PAGINA_PDF);
  const paginaSegura = Math.min(paginaPreview, totalPaginasUi);
  const filasVisiblesUi = reporteData.filas.slice(
    (paginaSegura - 1) * FILAS_POR_PAGINA_UI,
    paginaSegura * FILAS_POR_PAGINA_UI
  );

  const handleSeleccionarGrupo = (grupo: GrupoReporte) => {
    setGrupoActivo(grupo);
    const primero = CATALOGO_REPORTES.find((r) => r.grupo === grupo);
    if (primero) {
      setReporteId(primero.id);
      setPaginaPreview(1);
    }
  };

  const handleSeleccionarReporte = (id: TipoReporteId) => {
    setReporteId(id);
    setPaginaPreview(1);
  };

  const reportesDelGrupo = CATALOGO_REPORTES.filter((r) => r.grupo === grupoActivo);

  return (
    <div className="p-3 sm:p-5 max-w-[1440px] mx-auto w-full space-y-4">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-orange-500" />
            Centro de Reportes Institucionales
          </h1>
          <p className="text-xs text-stone-500">
            Exporta a Excel (.csv) o imprime reportes PDF paginados con membrete oficial.
          </p>
        </div>
      </div>

      {/* 4 Pestañas Superiores a Ancho Completo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 w-full select-none">
        {GRUPOS_META.map((grupo) => {
          const IconGrupo = grupo.Icon;
          const activo = grupo.id === grupoActivo;
          const cantidad = CATALOGO_REPORTES.filter((r) => r.grupo === grupo.id).length;
          return (
            <button
              key={grupo.id}
              type="button"
              onClick={() => handleSeleccionarGrupo(grupo.id)}
              className={`w-full flex items-center justify-between gap-2 px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold border transition-all ${
                activo
                  ? 'bg-amber-500 border-amber-500 text-white shadow-sm'
                  : 'bg-white border-stone-200 text-stone-700 hover:border-amber-300 hover:bg-amber-50/40'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <IconGrupo
                  className={`w-4 h-4 shrink-0 ${activo ? 'text-white' : 'text-orange-500'}`}
                />
                <span className="truncate">{grupo.label}</span>
              </span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                  activo ? 'bg-white text-orange-600' : 'bg-stone-100 text-stone-500'
                }`}
              >
                {cantidad}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tarjetas Interactivas de Reportes a Ancho Completo */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full ${
          reportesDelGrupo.length >= 4
            ? 'lg:grid-cols-4'
            : reportesDelGrupo.length === 3
            ? 'lg:grid-cols-3'
            : 'lg:grid-cols-1'
        }`}
      >
        {reportesDelGrupo.map((rep) => {
          const activo = rep.id === reporteId;
          return (
            <button
              key={rep.id}
              type="button"
              onClick={() => handleSeleccionarReporte(rep.id)}
              className={`w-full text-left p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-1.5 ${
                activo
                  ? 'bg-amber-50/80 border-2 border-amber-500 shadow-sm'
                  : 'bg-white border-stone-200 hover:border-amber-300 hover:bg-stone-50/70 hover:-translate-y-0.5'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className={`text-xs sm:text-sm font-bold leading-snug ${
                    activo ? 'text-orange-800' : 'text-stone-900'
                  }`}
                >
                  {rep.titulo}
                </span>
                {activo && (
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                    Activo
                  </span>
                )}
              </div>
              <p
                className={`text-[11px] leading-relaxed ${
                  activo ? 'text-amber-900/80' : 'text-stone-500'
                }`}
              >
                {rep.descripcion}
              </p>
            </button>
          );
        })}
      </div>

      {/* Área Principal a Ancho Completo: Filtros + Botones + Vista Previa Paginada */}
      <section className="space-y-4">
        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-stone-900 text-sm sm:text-base">
                  {defActual.titulo}
                </h2>
                <p className="text-xs text-stone-500">{defActual.descripcion}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    exportarCsvExcel(
                      defActual.archivoCsv,
                      reporteData.encabezados,
                      reporteData.filas
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1.5 transition"
                >
                  <FileSpreadsheet className="w-4 h-4" /> Exportar Excel (.csv)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    imprimirReportePdfPaginado({
                      titulo: defActual.titulo,
                      subtitulo: etiquetaPeriodo,
                      empresa: datosEmpresa,
                      usuarioNombre: usuarioActual.nombre_completo,
                      usuarioRol: usuarioActual.rol,
                      resumenKpis: reporteData.kpis,
                      encabezados: reporteData.encabezados,
                      filas: reporteData.filas,
                      filasPorPagina: FILAS_POR_PAGINA_PDF,
                      orientacion:
                        reporteData.encabezados.length > 7 ? 'landscape' : 'portrait',
                    })
                  }
                  className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs inline-flex items-center gap-1.5 transition"
                >
                  <Printer className="w-4 h-4" /> Imprimir / PDF ({totalPaginasPdf}{' '}
                  {totalPaginasPdf === 1 ? 'pág.' : 'págs.'})
                </button>
              </div>
            </div>

            {/* Barra de Filtros */}
            <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center gap-2 text-xs">
              {defActual.usaPeriodo && (
                <>
                  <span className="text-stone-400 font-semibold inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> Período:
                  </span>
                  <div className="flex flex-wrap items-center gap-1 bg-stone-100 p-1 rounded-xl font-bold">
                    {(
                      [
                        { id: 'TODO', label: 'Todo' },
                        { id: 'HOY', label: 'Hoy' },
                        { id: '7D', label: '7 días' },
                        { id: 'MES', label: 'Mes' },
                        { id: 'RANGO', label: 'Rango' },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setPeriodo(p.id);
                          setPaginaPreview(1);
                        }}
                        className={`px-2.5 py-1 rounded-lg transition ${
                          periodo === p.id
                            ? 'bg-white text-stone-900 shadow-2xs'
                            : 'text-stone-500 hover:text-stone-800'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  {periodo === 'RANGO' && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="date"
                        value={fechaDesde}
                        onChange={(e) => {
                          setFechaDesde(e.target.value);
                          setPaginaPreview(1);
                        }}
                        className="bg-stone-50 border border-stone-200 rounded-lg px-2 py-1 text-xs text-stone-800"
                      />
                      <span className="text-stone-400">a</span>
                      <input
                        type="date"
                        value={fechaHasta}
                        onChange={(e) => {
                          setFechaHasta(e.target.value);
                          setPaginaPreview(1);
                        }}
                        className="bg-stone-50 border border-stone-200 rounded-lg px-2 py-1 text-xs text-stone-800"
                      />
                    </div>
                  )}
                </>
              )}

              {reporteId === 'RENTABILIDAD_SOCIOS' && (
                <div className="flex items-center gap-1.5 ml-auto">
                  <span className="text-stone-500 font-semibold">Socios:</span>
                  {([1, 2, 3] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setNumeroSocios(n)}
                      className={`px-2.5 py-1 rounded-lg font-bold ${
                        numeroSocios === n
                          ? 'bg-amber-500 text-white'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}

              {(reporteId === 'INVENTARIO_VALORIZADO' ||
                reporteId === 'REPOSICION_PROVEEDOR') && (
                <div className="flex items-center gap-1.5">
                  <span className="text-stone-500 font-semibold">Proveedor:</span>
                  <select
                    value={proveedorFiltro}
                    onChange={(e) => {
                      setProveedorFiltro(e.target.value);
                      setPaginaPreview(1);
                    }}
                    className="bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1 text-xs font-semibold text-stone-800"
                  >
                    <option value="TODOS">Todos los proveedores</option>
                    <option value="Sin proveedor">Sin proveedor asignado</option>
                    {proveedores
                      .filter(
                        (pr) =>
                          pr.tipo === undefined ||
                          pr.tipo === 'MERCANCIA' ||
                          pr.tipo === 'AMBOS'
                      )
                      .map((pr) => (
                        <option key={pr.id} value={pr.nombre_empresa}>
                          {pr.nombre_empresa}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* KPIs del Reporte */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {reporteData.kpis.map((k) => (
              <div
                key={k.label}
                className="bg-white border border-stone-200 rounded-2xl p-3 space-y-0.5"
              >
                <div className="text-[11px] text-stone-400 font-semibold">{k.label}</div>
                <div className="text-sm sm:text-base font-black text-stone-900 font-mono">
                  {k.valor}
                </div>
              </div>
            ))}
          </div>

          {reporteData.notaExtra && (
            <div className="bg-amber-50/80 border border-amber-200 rounded-xl px-3.5 py-2 text-xs text-amber-900 font-medium">
              {reporteData.notaExtra}
            </div>
          )}

          {/* Tabla de Vista Previa + Paginación */}
          <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
              <span>
                Solicitado por: <strong className="text-stone-800">{usuarioActual.nombre_completo}</strong> •{' '}
                {reporteData.filas.length} registro(s)
              </span>
              <span>
                Vista previa: <strong>Página {paginaSegura} de {totalPaginasUi}</strong>
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-stone-50 text-stone-500 text-[11px] uppercase border-b border-stone-200 font-semibold">
                    {reporteData.encabezados.map((h) => (
                      <th key={h} className="py-2.5 px-3 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filasVisiblesUi.length === 0 ? (
                    <tr>
                      <td
                        colSpan={reporteData.encabezados.length}
                        className="py-8 text-center text-stone-400 italic"
                      >
                        No hay registros para el período o filtro seleccionado.
                      </td>
                    </tr>
                  ) : (
                    filasVisiblesUi.map((fila, idx) => (
                      <tr key={idx} className="hover:bg-stone-50/70">
                        {fila.map((celda, cIdx) => (
                          <td
                            key={cIdx}
                            className="py-2.5 px-3 text-stone-700 whitespace-nowrap"
                          >
                            {celda}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Controles de Paginación */}
            {totalPaginasUi > 1 && (
              <div className="px-4 py-2.5 border-t border-stone-100 flex items-center justify-between text-xs">
                <button
                  type="button"
                  disabled={paginaSegura <= 1}
                  onClick={() => setPaginaPreview((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 disabled:opacity-40 font-bold text-stone-700 inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Anterior
                </button>
                <span className="text-stone-500 font-semibold">
                  Página {paginaSegura} de {totalPaginasUi}
                </span>
                <button
                  type="button"
                  disabled={paginaSegura >= totalPaginasUi}
                  onClick={() => setPaginaPreview((p) => Math.min(totalPaginasUi, p + 1))}
                  className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 disabled:opacity-40 font-bold text-stone-700 inline-flex items-center gap-1"
                >
                  Siguiente <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </section>
    </div>
  );
};
