import { NavLink } from 'react-router-dom';
import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import {
  LayoutDashboard, Package, Warehouse, ShoppingCart, Truck,
  BarChart2, Settings, Users, Building2, ChevronRight,
  ShoppingBag, FileText, AlertTriangle, RotateCcw, Boxes,
  Receipt, TrendingUp, Map, DollarSign, BookOpen, Scale,
  PieChart, Banknote, Layers, Building, ScrollText, Shield,
  SlidersHorizontal, CalendarClock, Tag,
  UserPlus, Award, Wrench, Landmark, Globe,
} from 'lucide-react';

interface NavItem {
  to: string;
  icon: React.ElementType;
  label: string;
  module?: string;
  badge?: string;
}

interface NavGroup {
  title: string;
  color: string;         // warna aksen grup (Tailwind bg class untuk ikon)
  iconText: string;      // warna teks ikon aktif
  activeBg: string;      // background item aktif
  activeText: string;    // teks item aktif
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    title: 'Overview',
    color: 'bg-blue-500/20',
    iconText: 'text-blue-400',
    activeBg: 'bg-blue-500/25',
    activeText: 'text-blue-300',
    items: [
      { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    ],
  },
  {
    title: 'Produk & Inventori',
    color: 'bg-emerald-500/20',
    iconText: 'text-emerald-400',
    activeBg: 'bg-emerald-500/25',
    activeText: 'text-emerald-300',
    items: [
      { to: '/products',               icon: Package,       label: 'Master Produk',            module: 'products' },
      { to: '/inventory/stocks',       icon: Boxes,         label: 'Stok Barang',              module: 'inventory' },
      { to: '/inventory/movements',    icon: TrendingUp,    label: 'Mutasi Stok',              module: 'inventory' },
      { to: '/inventory/transfers',    icon: Map,           label: 'Transfer Antar Cabang',    module: 'inventory' },
      { to: '/inventory/cycle-counts', icon: FileText,      label: 'Cycle Count / Opname',     module: 'inventory' },
      { to: '/inventory/adjustments',  icon: SlidersHorizontal, label: 'Penyesuaian Stok',     module: 'inventory' },
      { to: '/inventory/wms',          icon: Boxes,         label: 'Gudang (Putaway/QC)',      module: 'inventory' },
      { to: '/inventory/expiry',       icon: AlertTriangle, label: 'Expiry Alert',             module: 'inventory' },
    ],
  },
  {
    title: 'Penjualan',
    color: 'bg-orange-500/20',
    iconText: 'text-orange-400',
    activeBg: 'bg-orange-500/25',
    activeText: 'text-orange-300',
    items: [
      { to: '/sales/orders',    icon: ShoppingCart, label: 'Sales Order',       module: 'sales' },
      { to: '/sales/customers', icon: Users,        label: 'Pelanggan',         module: 'sales' },
      { to: '/sales/invoices',  icon: Receipt,      label: 'Faktur & Piutang',  module: 'sales' },
      { to: '/sales/pricing',   icon: Tag,          label: 'Harga & Promosi',   module: 'sales' },
      { to: '/sales/sfa',       icon: Users,        label: 'SFA / Salesman',    module: 'sales' },
      { to: '/sales/leads',     icon: UserPlus,     label: 'CRM / Leads',       module: 'sales' },
      { to: '/sales/loyalty',   icon: Award,        label: 'Loyalty',           module: 'sales' },
      { to: '/sales/ar-aging',  icon: AlertTriangle,label: 'AR Aging',          module: 'sales' },
    ],
  },
  {
    title: 'Pembelian',
    color: 'bg-violet-500/20',
    iconText: 'text-violet-400',
    activeBg: 'bg-violet-500/25',
    activeText: 'text-violet-300',
    items: [
      { to: '/purchasing/requisitions',   icon: FileText,   label: 'Purchase Requisition',    module: 'purchasing' },
      { to: '/purchasing/orders',         icon: ShoppingBag,label: 'Purchase Order',           module: 'purchasing' },
      { to: '/purchasing/receipts',       icon: Warehouse,  label: 'Penerimaan Barang',        module: 'purchasing' },
      { to: '/purchasing/vendors',        icon: Building2,  label: 'Vendor',                   module: 'purchasing' },
      { to: '/purchasing/reorder-points', icon: TrendingUp, label: 'Reorder Point (ROP)',      module: 'purchasing' },
      { to: '/purchasing/planning',       icon: BarChart2,  label: 'Perencanaan & Replenish',  module: 'purchasing' },
    ],
  },
  {
    title: 'Logistik',
    color: 'bg-sky-500/20',
    iconText: 'text-sky-400',
    activeBg: 'bg-sky-500/25',
    activeText: 'text-sky-300',
    items: [
      { to: '/logistics/delivery-orders', icon: Truck, label: 'Delivery Order', module: 'logistics' },
      { to: '/logistics/trips',           icon: Map,   label: 'Trip Planning',  module: 'logistics' },
      { to: '/logistics/maintenance',     icon: Wrench, label: 'Pemeliharaan Armada', module: 'logistics' },
    ],
  },
  {
    title: 'Retur',
    color: 'bg-rose-500/20',
    iconText: 'text-rose-400',
    activeBg: 'bg-rose-500/25',
    activeText: 'text-rose-300',
    items: [
      { to: '/returns', icon: RotateCcw, label: 'Return Order (RMA)', module: 'sales' },
    ],
  },
  {
    title: 'Laporan & BI',
    color: 'bg-yellow-500/20',
    iconText: 'text-yellow-400',
    activeBg: 'bg-yellow-500/25',
    activeText: 'text-yellow-300',
    items: [
      { to: '/reports/inventory',   icon: Warehouse,  label: 'Valuasi Inventori', module: 'reports' },
      { to: '/reports/slow-moving', icon: AlertTriangle, label: 'Slow Moving',   module: 'reports' },
      { to: '/reports/turnover',    icon: BarChart2,  label: 'Stock Turnover',    module: 'reports' },
      { to: '/reports/bi',          icon: PieChart,   label: 'Dashboard BI',      module: 'reports' },
    ],
  },
  {
    title: 'Keuangan (PSAK)',
    color: 'bg-teal-500/20',
    iconText: 'text-teal-400',
    activeBg: 'bg-teal-500/25',
    activeText: 'text-teal-300',
    items: [
      { to: '/finance',                  icon: DollarSign,  label: 'Dashboard Keuangan',     module: 'finance' },
      { to: '/finance/coa',              icon: Layers,      label: 'Bagan Akun (CoA)',        module: 'finance' },
      { to: '/finance/journals',         icon: BookOpen,    label: 'Jurnal Umum',             module: 'finance' },
      { to: '/finance/ledger',           icon: ScrollText,  label: 'Buku Besar (GL)',         module: 'finance' },
      { to: '/finance/trial-balance',    icon: Scale,       label: 'Neraca Saldo',            module: 'finance' },
      { to: '/finance/balance-sheet',    icon: PieChart,    label: 'Neraca (PSAK 1)',         module: 'finance' },
      { to: '/finance/income-statement', icon: TrendingUp,  label: 'Laba Rugi (PSAK 1)',      module: 'finance' },
      { to: '/finance/cash-flow',        icon: Banknote,    label: 'Arus Kas (PSAK 2)',       module: 'finance' },
      { to: '/finance/invoices',         icon: Receipt,     label: 'Invoice & Piutang',       module: 'finance' },
      { to: '/finance/payables',         icon: Banknote,    label: 'Hutang Usaha (AP)',       module: 'finance' },
      { to: '/finance/collections',      icon: AlertTriangle,label: 'Penagihan & Kredit',     module: 'finance' },
      { to: '/finance/tax',              icon: Receipt,     label: 'Pajak (PPN & e-Faktur)',  module: 'finance' },
      { to: '/finance/bank-reconciliation', icon: Landmark, label: 'Rekonsiliasi Bank',      module: 'finance' },
      { to: '/finance/periods',          icon: CalendarClock,label: 'Tutup Buku (Periode)',   module: 'finance' },
      { to: '/finance/ar-aging',         icon: AlertTriangle,label: 'Umur Piutang (AR)',      module: 'finance' },
      { to: '/finance/assets',           icon: Building,    label: 'Aset Tetap (PSAK 16)',    module: 'finance' },
    ],
  },
  {
    title: 'Pengaturan',
    color: 'bg-slate-500/20',
    iconText: 'text-slate-400',
    activeBg: 'bg-slate-500/30',
    activeText: 'text-slate-200',
    items: [
      { to: '/setup',             icon: Building2, label: 'Profil Perusahaan',  module: 'master' },
      { to: '/master/companies',  icon: Building2, label: 'Cabang & Entitas',   module: 'master' },
      { to: '/master/warehouses', icon: Warehouse, label: 'Gudang',             module: 'master' },
      { to: '/master/roles',      icon: Shield,    label: 'Role & Hak Akses',   module: 'master' },
      { to: '/master/users',      icon: Users,     label: 'Pengguna',           module: 'master' },
      { to: '/master/portal',     icon: Globe,     label: 'Portal Mitra',       module: 'master' },
      { to: '/master/audit',      icon: ScrollText,label: 'Audit Log',          module: 'master' },
      { to: '/settings',          icon: Settings,  label: 'Pengaturan Sistem',  module: 'settings' },
    ],
  },
];

export default function Sidebar({ collapsed }: { collapsed: boolean }) {
  const { user, hasPermission } = useAuthStore();
  const [logoError, setLogoError] = useState(false);

  return (
    <aside
      className={`fixed left-0 top-0 h-screen z-30 transition-all duration-300 flex flex-col
        bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950
        border-r border-white/5 shadow-2xl
        ${collapsed ? 'w-16' : 'w-64'}`}
    >
      {/* ── Logo ── */}
      <div className={`flex items-center border-b border-white/10 flex-shrink-0 h-16
        ${collapsed ? 'justify-center px-2' : 'px-4 gap-3'}`}>

        {/* Logo collapsed: hanya lingkaran DBM */}
        {collapsed ? (
          <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center shadow-md overflow-hidden">
            {!logoError ? (
              <img
                src="/logo-dbm.png"
                alt="DBM"
                className="w-full h-full object-contain p-0.5"
                onError={() => setLogoError(true)}
              />
            ) : (
              <span className="text-xs font-black text-indigo-700 tracking-tight">DBM</span>
            )}
          </div>
        ) : (
          /* Logo expanded: gambar penuh dengan background putih */
          <div className="flex items-center gap-2.5 w-full min-w-0">
            <div className="flex-shrink-0 bg-white rounded-lg px-2 py-1.5 shadow-md">
              {!logoError ? (
                <img
                  src="/logo-dbm.png"
                  alt="PT. Distriversa Buanamas"
                  className="h-8 w-auto object-contain"
                  style={{ maxWidth: '152px' }}
                  onError={() => setLogoError(true)}
                />
              ) : (
                /* Fallback jika file logo belum ada */
                <div className="flex items-center gap-1.5 px-1">
                  <div className="w-7 h-7 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-md flex items-center justify-center">
                    <Package size={14} className="text-white" />
                  </div>
                  <div>
                    <div className="text-[10px] font-black text-slate-800 leading-none tracking-tight">DBM</div>
                    <div className="text-[8px] text-slate-500 leading-none mt-0.5 font-medium">DISTRIVERSA</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5
        [&::-webkit-scrollbar]:w-0.5
        [&::-webkit-scrollbar-thumb]:bg-white/10
        [&::-webkit-scrollbar-track]:bg-transparent">

        {navGroups.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.module || hasPermission(item.module, 'view')
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.title} className="mb-1">
              {/* Group title */}
              {!collapsed && (
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.12em] px-3 mb-1 mt-4 first:mt-1">
                  {group.title}
                </div>
              )}
              {collapsed && visibleItems.length > 0 && (
                <div className={`w-1.5 h-1.5 rounded-full mx-auto mb-1 mt-3 first:mt-1 ${group.iconText.replace('text-', 'bg-')}`} />
              )}

              {/* Items */}
              {visibleItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-medium
                     transition-all duration-150 group relative
                     ${collapsed ? 'justify-center' : ''}
                     ${isActive
                       ? `${group.activeBg} ${group.activeText} shadow-sm`
                       : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                     }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {/* Icon wrapper */}
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-150
                        ${isActive ? group.color : 'bg-transparent group-hover:bg-white/5'}`}>
                        <item.icon
                          size={16}
                          className={`transition-colors duration-150 flex-shrink-0
                            ${isActive ? group.iconText : 'text-slate-500 group-hover:text-slate-300'}`}
                        />
                      </div>

                      {!collapsed && (
                        <>
                          <span className="flex-1 truncate">{item.label}</span>
                          {item.badge && (
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500 text-white">
                              {item.badge}
                            </span>
                          )}
                          <ChevronRight
                            size={13}
                            className={`flex-shrink-0 transition-all duration-150
                              ${isActive ? `${group.activeText} opacity-70` : 'text-slate-600 group-hover:text-slate-400'}`}
                          />
                        </>
                      )}

                      {/* Tooltip saat collapsed */}
                      {collapsed && (
                        <div className="absolute left-full ml-3 px-2.5 py-1.5 rounded-lg text-xs font-medium
                          bg-slate-800 text-white border border-white/10 shadow-xl
                          opacity-0 group-hover:opacity-100 pointer-events-none
                          transition-opacity duration-150 whitespace-nowrap z-50">
                          {item.label}
                          <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-slate-800" />
                        </div>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          );
        })}
      </nav>

      {/* ── User Info ── */}
      <div className={`border-t border-white/10 flex-shrink-0 ${collapsed ? 'p-2' : 'p-3'}`}>
        <div className={`flex items-center gap-3 rounded-xl p-2 hover:bg-white/5 transition-colors cursor-default ${collapsed ? 'justify-center' : ''}`}>
          {/* Avatar */}
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-md">
            {user?.fullName?.[0]?.toUpperCase()}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-slate-200 truncate leading-tight">{user?.fullName}</div>
              <div className="text-[11px] text-slate-500 truncate mt-0.5">{user?.role?.name}</div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
