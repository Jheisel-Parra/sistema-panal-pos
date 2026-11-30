import { DatosEmpresa } from '../types/panal';

/**
 * Escapa un valor para CSV compatible con Excel en español (separador ';').
 */
const escaparCeldaCsv = (valor: string | number): string => {
  const texto = String(valor ?? '');
  if (/[;"\n\r]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
};

/**
 * Exporta una tabla a archivo .csv con BOM UTF-8 para apertura directa en Excel.
 */
export const exportarCsvExcel = (
  nombreBase: string,
  encabezados: string[],
  filas: (string | number)[][]
): void => {
  const lineaHeader = encabezados.map(escaparCeldaCsv).join(';');
  const lineasFilas = filas.map((fila) => fila.map(escaparCeldaCsv).join(';'));
  const contenido = ['\uFEFF' + lineaHeader, ...lineasFilas].join('\r\n');

  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const fecha = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${nombreBase}_${fecha}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export interface ReportePdfPaginadoParams {
  titulo: string;
  subtitulo: string;
  empresa: DatosEmpresa;
  usuarioNombre: string;
  usuarioRol?: string;
  resumenKpis?: { label: string; valor: string }[];
  encabezados: string[];
  filas: (string | number)[][];
  filasPorPagina?: number;
  orientacion?: 'portrait' | 'landscape';
}

export const calcularTotalPaginas = (
  totalFilas: number,
  filasPorPagina = 16
): number => {
  if (totalFilas <= 0) return 1;
  return Math.ceil(totalFilas / filasPorPagina);
};

const escaparHtml = (texto: string | number): string =>
  String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Genera e imprime un reporte PDF institucional paginado (Página 1 de N),
 * con membrete, logo, RIF, solicitante y fecha/hora en cada hoja.
 */
export const imprimirReportePdfPaginado = (
  params: ReportePdfPaginadoParams
): void => {
  const {
    titulo,
    subtitulo,
    empresa,
    usuarioNombre,
    usuarioRol,
    resumenKpis = [],
    encabezados,
    filas,
    filasPorPagina = 16,
    orientacion = 'landscape',
  } = params;

  const chunks: (string | number)[][][] = [];
  if (filas.length === 0) {
    chunks.push([]);
  } else {
    for (let i = 0; i < filas.length; i += filasPorPagina) {
      chunks.push(filas.slice(i, i + filasPorPagina));
    }
  }

  const totalPaginas = chunks.length;
  const ahora = new Date();
  const fechaEmision = `${ahora.toLocaleDateString('es-VE')} ${ahora.toLocaleTimeString('es-VE', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;

  const logoHtml = empresa.logo_url
    ? `<img src="${escaparHtml(empresa.logo_url)}" alt="${escaparHtml(empresa.nombre_comercial)}" style="width:52px;height:52px;object-fit:contain;border-radius:10px;border:1px solid #e7e5e4;background:#fff;" />`
    : `<div style="width:52px;height:52px;border-radius:10px;background:#1c1917;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px;">${escaparHtml(empresa.nombre_comercial.slice(0, 1).toUpperCase() || 'P')}</div>`;

  const kpisHtml =
    resumenKpis.length > 0
      ? `<div class="kpis-grid">${resumenKpis
          .map(
            (k) => `
          <div class="kpi-card">
            <div class="kpi-label">${escaparHtml(k.label)}</div>
            <div class="kpi-value">${escaparHtml(k.valor)}</div>
          </div>`
          )
          .join('')}</div>`
      : '';

  const paginasHtml = chunks
    .map((grupoFilas, idx) => {
      const numPagina = idx + 1;
      const esUltima = numPagina === totalPaginas;

      const filasHtml =
        grupoFilas.length > 0
          ? grupoFilas
              .map(
                (fila, rIdx) => `
              <tr class="${rIdx % 2 === 1 ? 'row-alt' : ''}">
                ${fila
                  .map(
                    (celda) =>
                      `<td>${escaparHtml(celda)}</td>`
                  )
                  .join('')}
              </tr>`
              )
              .join('')
          : `<tr><td colspan="${encabezados.length}" class="empty-cell">No hay registros para el filtro seleccionado.</td></tr>`;

      return `
      <section class="report-page ${esUltima ? '' : 'page-break'}">
        <header class="report-header">
          <div class="brand-box">
            ${logoHtml}
            <div>
              <div class="company-name">${escaparHtml(empresa.nombre_comercial)}</div>
              <div class="company-meta">RIF: ${escaparHtml(empresa.rif)} • Tel: ${escaparHtml(empresa.telefono_contacto)}</div>
              <div class="company-meta">${escaparHtml(empresa.direccion_fiscal)}</div>
            </div>
          </div>
          <div class="doc-meta">
            <div class="report-badge">REPORTE OFICIAL</div>
            <div class="report-title">${escaparHtml(titulo)}</div>
            <div class="report-sub">${escaparHtml(subtitulo)}</div>
            <div class="report-user">
              <strong>Solicitado por:</strong> ${escaparHtml(usuarioNombre)}${usuarioRol ? ` (${escaparHtml(usuarioRol)})` : ''} • <strong>Emitido:</strong> ${escaparHtml(fechaEmision)}
            </div>
          </div>
        </header>

        ${numPagina === 1 ? kpisHtml : ''}

        <main class="report-body">
          <table class="report-table">
            <thead>
              <tr>
                ${encabezados.map((h) => `<th>${escaparHtml(h)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${filasHtml}
            </tbody>
          </table>
        </main>

        <footer class="report-footer">
          <span>Sistema PANAL • ${escaparHtml(empresa.nombre_comercial)}</span>
          <span class="page-counter">Página ${numPagina} de ${totalPaginas}</span>
        </footer>
      </section>`;
    })
    .join('');

  const ventana = window.open('', '_blank', 'width=1024,height=768');
  if (!ventana) {
    window.print();
    return;
  }

  ventana.document.write(`
    <!DOCTYPE html>
    <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>${escaparHtml(titulo)} - ${escaparHtml(empresa.nombre_comercial)}</title>
        <style>
          @page {
            size: letter ${orientacion};
            margin: 10mm;
          }
          * {
            box-sizing: border-box;
          }
          body {
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            color: #1c1917;
            background: #ffffff;
            margin: 0;
            padding: 0;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .report-page {
            display: flex;
            flex-direction: column;
            min-height: ${orientacion === 'landscape' ? '188mm' : '252mm'};
            justify-content: space-between;
            padding: 4px 2px;
          }
          .page-break {
            page-break-after: always;
            break-after: page;
          }
          .report-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 16px;
            border-bottom: 2px solid #1c1917;
            padding-bottom: 10px;
            margin-bottom: 12px;
          }
          .brand-box {
            display: flex;
            align-items: center;
            gap: 10px;
          }
          .company-name {
            font-size: 14px;
            font-weight: 900;
            text-transform: uppercase;
            color: #1c1917;
          }
          .company-meta {
            font-size: 10px;
            color: #57534e;
            line-height: 1.35;
          }
          .doc-meta {
            text-align: right;
          }
          .report-badge {
            display: inline-block;
            background: #f59e0b;
            color: #ffffff;
            font-size: 9px;
            font-weight: 800;
            letter-spacing: 0.06em;
            padding: 2px 7px;
            border-radius: 4px;
            margin-bottom: 4px;
          }
          .report-title {
            font-size: 14px;
            font-weight: 900;
            color: #1c1917;
          }
          .report-sub {
            font-size: 10px;
            color: #57534e;
            margin-top: 2px;
          }
          .report-user {
            font-size: 9.5px;
            color: #44403c;
            margin-top: 4px;
          }
          .kpis-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
            gap: 8px;
            margin-bottom: 12px;
          }
          .kpi-card {
            background: #fafaf9;
            border: 1px solid #e7e5e4;
            border-radius: 8px;
            padding: 7px 10px;
          }
          .kpi-label {
            font-size: 9px;
            font-weight: 700;
            text-transform: uppercase;
            color: #78716c;
          }
          .kpi-value {
            font-size: 13px;
            font-weight: 900;
            color: #1c1917;
            margin-top: 2px;
          }
          .report-body {
            flex: 1;
          }
          .report-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10px;
          }
          .report-table th {
            background: #1c1917;
            color: #ffffff;
            text-align: left;
            padding: 6px 7px;
            font-size: 9px;
            text-transform: uppercase;
            letter-spacing: 0.03em;
          }
          .report-table td {
            padding: 5px 7px;
            border-bottom: 1px solid #e7e5e4;
            color: #292524;
            vertical-align: top;
          }
          .row-alt td {
            background: #fafaf9;
          }
          .empty-cell {
            text-align: center;
            padding: 20px !important;
            color: #78716c;
            font-style: italic;
          }
          .report-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-top: 1px solid #d6d3d1;
            padding-top: 6px;
            margin-top: 12px;
            font-size: 9.5px;
            color: #57534e;
          }
          .page-counter {
            font-weight: 800;
            color: #1c1917;
          }
        </style>
      </head>
      <body>
        ${paginasHtml}
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.focus();
              window.print();
            }, 350);
          };
        </script>
      </body>
    </html>
  `);
  ventana.document.close();
};
