# Sistema PANAL — ERP Ligero & POS Multimoneda

Sistema de gestión comercial y punto de venta diseñado para emprendimientos y comercios en Venezuela, con soporte para múltiples tasas cambiarias (**USD BCV**, **EUR BCV** y **USDT Paralelo**), pagos mixtos, apartados, créditos y control real de rentabilidad en USDT.

## Características principales

- **POS / Punto de Venta:** Cobro rápido con pagos mixtos multimoneda, modalidad Contado / Apartado / Crédito, descuentos y emisión de comprobantes en formato **Ticket 80mm** o **Carta / A4**.
- **Motor Financiero Bimonetario:** Diferencia entre el fondo intocable de reposición en USDT y la ganancia neta libre, con reparto configurable de utilidades entre 1, 2 o 3 socios.
- **Tasas y Divisas:** Sincronización automática con API BCV/USDT, ajuste manual, selector de moneda base de precios (`USD BCV`, `EUR BCV`, `USDT`) y gráfica histórica.
- **Inventario y Proveedores:** Productos polimórficos por rubro, marcas, proveedores clasificados (`Mercancía`, `Insumos / Gastos`, `Ambos`), descuentos promocionales, bajas/mermas y stock crítico.
- **Cuentas por Cobrar y Clientes:** Control de abonos, vencimientos, historial de anulaciones e inhabilitación segura (Soft Delete).
- **Centro de Reportes Institucionales:** 12 reportes con filtros por período/rango, vista previa paginada, exportación a **Excel (`.csv`)** y generación de **PDF paginado (`Página 1 de N`)** con membrete y logo de la empresa.
- **Respaldo en 1 Clic y Auditoría:** Exportación y restauración completa de datos en `.json` y bitácora de auditoría en tiempo real.

## Tecnologías

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide React

## Instalación y uso local

```bash
npm install
npm run dev
```

Para compilar a producción:

```bash
npm run build
```
