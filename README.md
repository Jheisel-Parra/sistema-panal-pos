# Sistema PANAL — ERP Ligero & POS Multimoneda

Sistema de gestión comercial y punto de venta diseñado para emprendimientos y pequeños comercios (1 a 3 socios) en Venezuela. Resuelve el desfase cambiario mediante un **motor financiero bimonetario** que diferencia entre el ingreso nominal facturado, el fondo intocable de reposición en USDT y la ganancia neta libre.

---

## Stack Tecnológico y Arquitectura

### Frontend
- **React 18** + **TypeScript** (`strict: true`)
- **Vite** (empaquetador y servidor de desarrollo)
- **Tailwind CSS** (diseño responsivo *mobile-first*)
- **Lucide React** (iconografía)

### Persistencia, Datos e Integraciones (Backend-less / Local-First)
- **Estado y Lógica de Negocio:** React Context API (`src/context/PanalContext.tsx`) con validaciones centralizadas por dominio (`src/validations/`).
- **Persistencia Local:** `localStorage` con módulo integrado de **Respaldo y Restauración completa en `.json`** en 1 clic.
- **API Externa en Tiempo Real:** Consumo de [`ve.dolarapi.com`](https://ve.dolarapi.com/) para sincronización de **USD BCV**, **EUR BCV**, **USDT Paralelo** e históricos cambiarios.
- **Escalabilidad a Backend:** Los modelos e interfaces de `src/types/panal.ts` están estructurados para conectarse de forma directa a una API REST con **Node.js + Prisma + PostgreSQL** si se requiere operación multi-dispositivo en la nube.

---

## Módulos del Sistema

- **Vender (POS):** Carrito rápido, pagos mixtos multimoneda, modalidades *Contado / Apartado / Crédito*, descuentos y comprobantes imprimibles en **Ticket 80mm** o **Carta / A4**.
- **Resumen (Dashboard):** KPIs en moneda base y USDT real, desglose de cobros por método de pago, reparto de utilidades entre 1, 2 o 3 socios, anulación de ventas (con regla de 24h para Contado) y gestión de cambios/devoluciones con reversión automática de stock.
- **Inventario:** Productos polimórficos por rubro, marcas, proveedores asociados con buscador, descuentos promocionales con vista previa de margen real y control de stock mínimo.
- **Por Cobrar y Clientes:** Seguimiento de apartados y créditos, registro de abonos multimoneda, historial de anulaciones e inhabilitación segura (*Soft Delete*).
- **Almacén y Gastos:** Registro de compras de mercancía, insumos/empaques, mermas/bajas y gastos operativos.
- **Centro de Reportes Institucionales:** 12 reportes agrupados en 4 categorías (*Finanzas y Ventas*, *Inventario y Compras*, *Clientes y Productos*, *Control y Auditoría*), con conversión a **Bolívares a la tasa exacta del día de cada transacción**, exportación a **Excel (`.csv`)** y **PDF paginado (`Página 1 de N`)** con logo y membrete oficial.
- **Tasas y Divisas:** Monitor en tiempo real, gráfica histórica interactiva y consulta por fecha.
- **Mi Empresa y Ajustes:** Datos fiscales, logo, selector de moneda base de precios (`USD BCV`, `EUR BCV`, `USDT`), configuración de rubros, marcas, proveedores clasificados (`Mercancía`, `Insumos / Gastos`, `Ambos`) y respaldo `.json`.
- **Auditoría:** Bitácora en tiempo real con filtros e historial de tasas.

---

## Estructura del Proyecto

```text
src/
├── components/
│   ├── factura/        # Modal de impresión Ticket 80mm / Carta A4
│   └── layout/         # AppShell (sidebar/navegación) y TopTasaBar
├── context/            # Estado global y motor operativo (PanalContext.tsx)
├── data/               # Datos semilla iniciales (seedData.ts)
├── pages/              # 11 vistas principales del sistema
├── types/              # Contratos e interfaces TypeScript (panal.ts)
├── utils/              # Cálculos financieros y exportación CSV / PDF paginado
└── validations/        # Reglas de validación desacopladas por módulo
```

---

## Instalación y Uso Local

1. Clona el repositorio e instala las dependencias:

```bash
git clone https://github.com/Jheisel-Parra/sistema-panal-pos.git
cd sistema-panal-pos
npm install
```

2. *(Opcional)* Copia `.env.example` a `.env` si deseas personalizar la URL de la API de tasas:

```bash
cp .env.example .env
```

3. Inicia el servidor de desarrollo:

```bash
npm run dev
```

4. Compila para producción (incluye verificación estricta de tipos con `tsc`):

```bash
npm run build
```

---

## Licencia

Distribuido bajo la licencia **MIT**. Consulta el archivo [LICENSE](LICENSE) para más información.

**Autor:** Jheisel Parra
