import React from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Wallet,
  Boxes,
  ShieldAlert,
  Hexagon,
  Users,
  Settings,
  Building2,
  TrendingUp,
  FileSpreadsheet,
} from 'lucide-react';
import { usePanal } from '../../context/PanalContext';

export type VistaActiva =
  | 'dashboard'
  | 'pos'
  | 'catalogo'
  | 'clientes'
  | 'cuentas'
  | 'insumos-gastos'
  | 'reportes'
  | 'tasas'
  | 'mi-empresa'
  | 'configuracion'
  | 'auditoria';

interface AppShellProps {
  vistaActiva: VistaActiva;
  setVistaActiva: (v: VistaActiva) => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  vistaActiva,
  setVistaActiva,
  children,
}) => {
  const { usuarioActual, ventas, datosEmpresa } = usePanal();

  const cuentasPendientesCount = ventas.filter((v) => v.saldo_pendiente_usd > 0.01).length;

  const itemsMenu: {
    id: VistaActiva;
    label: string;
    shortLabel: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    {
      id: 'pos',
      label: 'Vender',
      shortLabel: 'Vender',
      icon: ShoppingCart,
    },
    {
      id: 'dashboard',
      label: 'Resumen',
      shortLabel: 'Resumen',
      icon: LayoutDashboard,
    },
    {
      id: 'catalogo',
      label: 'Inventario',
      shortLabel: 'Stock',
      icon: Package,
    },
    {
      id: 'cuentas',
      label: 'Por Cobrar',
      shortLabel: 'Cobros',
      icon: Wallet,
      badge: cuentasPendientesCount,
    },
    {
      id: 'clientes',
      label: 'Clientes',
      shortLabel: 'Clientes',
      icon: Users,
    },
    {
      id: 'insumos-gastos',
      label: 'Almacén y Gastos',
      shortLabel: 'Almacén',
      icon: Boxes,
    },
    {
      id: 'reportes',
      label: 'Reportes',
      shortLabel: 'Reportes',
      icon: FileSpreadsheet,
    },
    {
      id: 'tasas',
      label: 'Tasas',
      shortLabel: 'Tasas',
      icon: TrendingUp,
    },
    {
      id: 'mi-empresa',
      label: 'Mi Empresa',
      shortLabel: 'Empresa',
      icon: Building2,
    },
    {
      id: 'configuracion',
      label: 'Ajustes',
      shortLabel: 'Ajustes',
      icon: Settings,
    },
    {
      id: 'auditoria',
      label: 'Auditoría',
      shortLabel: 'Auditoría',
      icon: ShieldAlert,
    },
  ];

  return (
    <div className="min-h-screen flex bg-[#FAF8F5] text-stone-800">
      {/* Sidebar Desktop Minimalista (Fijo en pantalla con scroll propio independiente) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:sticky lg:top-0 lg:h-screen bg-white border-r border-stone-200/80 shrink-0">
        <div className="px-4 py-4 flex items-center gap-2.5 border-b border-stone-100 shrink-0">
          {datosEmpresa.logo_url ? (
            <img
              src={datosEmpresa.logo_url}
              alt={datosEmpresa.nombre_comercial}
              className="w-8 h-8 rounded-lg object-contain border border-stone-200 shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center text-white shrink-0">
              <Hexagon className="w-5 h-5 fill-white/20 stroke-[2.5]" />
            </div>
          )}
          <div className="min-w-0">
            <span className="font-black tracking-tight text-sm text-stone-900 block truncate">
              {datosEmpresa.nombre_comercial}
            </span>
            <span className="text-[10px] font-mono text-stone-400 block truncate">
              {datosEmpresa.rif}
            </span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {itemsMenu.map((item) => {
            const Icon = item.icon;
            const activo = vistaActiva === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setVistaActiva(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition ${
                  activo
                    ? 'bg-amber-500 text-white font-bold'
                    : 'text-stone-600 font-medium hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${activo ? 'text-white' : 'text-stone-400'}`} />
                  <span className="truncate">{item.label}</span>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                      activo ? 'bg-white text-amber-600' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 m-3 rounded-xl bg-stone-50 border border-stone-200/80 flex items-center justify-between text-xs shrink-0">
          <span className="font-semibold text-stone-700 truncate">
            {usuarioActual.nombre_completo}
          </span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
            {usuarioActual.rol}
          </span>
        </div>
      </aside>

      {/* Contenedor Principal */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {children}
      </div>

      {/* Bottom Navigation Mobile-First (Limpia y fácil de tocar con el pulgar) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-stone-200 flex items-center justify-around px-1 py-1.5 shadow-lg overflow-x-auto">
        {itemsMenu.slice(0, 8).map((item) => {
          const Icon = item.icon;
          const activo = vistaActiva === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setVistaActiva(item.id)}
              className={`relative flex flex-col items-center justify-center py-1 px-1.5 rounded-xl transition ${
                activo ? 'text-amber-600 font-bold' : 'text-stone-400 hover:text-stone-700'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] mt-0.5">{item.shortLabel}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute top-0 right-1 bg-amber-500 text-white text-[9px] font-black px-1.5 rounded-full">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
