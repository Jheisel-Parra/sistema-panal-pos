import React, { useState } from 'react';
import { PanalProvider } from './context/PanalContext';
import { AppShell, VistaActiva } from './components/layout/AppShell';
import { TopTasaBar } from './components/layout/TopTasaBar';
import { PosView } from './pages/PosView';
import { DashboardView } from './pages/DashboardView';
import { CatalogoView } from './pages/CatalogoView';
import { ClientesView } from './pages/ClientesView';
import { CuentasPorCobrarView } from './pages/CuentasPorCobrarView';
import { InsumosGastosView } from './pages/InsumosGastosView';
import { TasasDivisasView } from './pages/TasasDivisasView';
import { MiEmpresaView } from './pages/MiEmpresaView';
import { ConfiguracionView } from './pages/ConfiguracionView';
import { AuditoriaView } from './pages/AuditoriaView';
import { ReportesView } from './pages/ReportesView';

export function App() {
  const [vistaActiva, setVistaActiva] = useState<VistaActiva>('pos');

  return (
    <PanalProvider>
      <AppShell vistaActiva={vistaActiva} setVistaActiva={setVistaActiva}>
        <TopTasaBar />
        <main className="flex-1">
          {vistaActiva === 'pos' && <PosView irAVista={setVistaActiva} />}
          {vistaActiva === 'dashboard' && <DashboardView irAVista={setVistaActiva} />}
          {vistaActiva === 'catalogo' && <CatalogoView />}
          {vistaActiva === 'clientes' && <ClientesView />}
          {vistaActiva === 'cuentas' && <CuentasPorCobrarView />}
          {vistaActiva === 'insumos-gastos' && <InsumosGastosView />}
          {vistaActiva === 'reportes' && <ReportesView />}
          {vistaActiva === 'tasas' && <TasasDivisasView />}
          {vistaActiva === 'mi-empresa' && <MiEmpresaView />}
          {vistaActiva === 'configuracion' && <ConfiguracionView />}
          {vistaActiva === 'auditoria' && <AuditoriaView />}
        </main>
      </AppShell>
    </PanalProvider>
  );
}

export default App;
