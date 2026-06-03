import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar collapsed={collapsed} />
      <Header collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <main
        className="transition-all duration-300 pt-16"
        style={{ marginLeft: collapsed ? '4rem' : '16rem' }}
      >
        <div className="p-6 max-w-screen-2xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
