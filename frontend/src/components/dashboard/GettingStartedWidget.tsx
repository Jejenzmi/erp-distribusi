import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2, Circle, ChevronRight, Rocket, X,
  Building2, Layers, Package, Users, ShoppingCart,
  Truck, Shield, Ruler, BookOpen,
} from 'lucide-react';
import apiClient from '../../api/client';

// Fetch tanpa toast error — hanya untuk cek keberadaan data
const silent = (url: string) =>
  apiClient.get(url, { _suppressToast: true } as any).catch(() => ({ data: { data: [] } }));
import { useState } from 'react';

interface Step {
  id: string;
  icon: React.ElementType;
  label: string;
  description: string;
  path: string;
  color: string;
}

const STEPS: Step[] = [
  {
    id: 'company',
    icon: Building2,
    label: 'Setup Profil Perusahaan',
    description: 'Nama, logo, alamat, NPWP, metode inventori',
    path: '/setup',
    color: 'text-blue-600 bg-blue-50',
  },
  {
    id: 'coa',
    icon: Layers,
    label: 'Buat Bagan Akun (CoA)',
    description: 'Daftar akun akuntansi sesuai PSAK',
    path: '/finance/coa',
    color: 'text-purple-600 bg-purple-50',
  },
  {
    id: 'uom',
    icon: Ruler,
    label: 'Tambah Satuan Ukuran (UoM)',
    description: 'Pcs, kg, liter, karton, dll.',
    path: '/settings',
    color: 'text-orange-600 bg-orange-50',
  },
  {
    id: 'products',
    icon: Package,
    label: 'Input Produk Pertama',
    description: 'Kode, nama, kategori, harga, stok awal',
    path: '/products',
    color: 'text-emerald-600 bg-emerald-50',
  },
  {
    id: 'vendors',
    icon: Truck,
    label: 'Daftarkan Vendor / Supplier',
    description: 'Nama, kontak, term pembayaran',
    path: '/purchasing/vendors',
    color: 'text-amber-600 bg-amber-50',
  },
  {
    id: 'customers',
    icon: ShoppingCart,
    label: 'Daftarkan Pelanggan',
    description: 'Nama, alamat, term kredit',
    path: '/sales/customers',
    color: 'text-teal-600 bg-teal-50',
  },
  {
    id: 'roles',
    icon: Shield,
    label: 'Buat Role & Atur Hak Akses',
    description: 'Tentukan siapa bisa akses modul apa',
    path: '/master/roles',
    color: 'text-rose-600 bg-rose-50',
  },
  {
    id: 'users',
    icon: Users,
    label: 'Buat Akun Pengguna',
    description: 'Tambah staf dengan role yang sesuai',
    path: '/master/users',
    color: 'text-indigo-600 bg-indigo-50',
  },
  {
    id: 'journal',
    icon: BookOpen,
    label: 'Buat Jurnal Pembuka',
    description: 'Saldo awal aset, liabilitas, ekuitas',
    path: '/finance/journals',
    color: 'text-slate-600 bg-slate-50',
  },
];

export default function GettingStartedWidget() {
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState(() =>
    localStorage.getItem('gs_widget_dismissed') === 'true'
  );

  // Parallel data checks — pakai silent() agar tidak muncul toast error saat data kosong
  const { data: coaData }      = useQuery({ queryKey: ['gs-coa'],      queryFn: () => silent('/finance/coa'),             retry: false });
  const { data: uomData }      = useQuery({ queryKey: ['gs-uom'],      queryFn: () => silent('/master/uom'),              retry: false });
  const { data: productData }  = useQuery({ queryKey: ['gs-products'], queryFn: () => silent('/products?limit=1'),        retry: false });
  const { data: vendorData }   = useQuery({ queryKey: ['gs-vendors'],  queryFn: () => silent('/purchasing/vendors?limit=1'), retry: false });
  const { data: customerData } = useQuery({ queryKey: ['gs-customers'],queryFn: () => silent('/sales/customers?limit=1'), retry: false });
  const { data: rolesData }    = useQuery({ queryKey: ['gs-roles'],    queryFn: () => silent('/master/roles'),            retry: false });
  const { data: usersData }    = useQuery({ queryKey: ['gs-users'],    queryFn: () => silent('/master/users'),            retry: false });

  if (dismissed) return null;

  // Helper — ambil array dari response (berbagai format)
  const arr = (d: any): any[] => {
    const inner = d?.data?.data;
    if (Array.isArray(inner)) return inner;
    if (inner?.items && Array.isArray(inner.items)) return inner.items;
    if (inner?.data && Array.isArray(inner.data)) return inner.data;
    return [];
  };

  // Determine which steps are done
  const doneSet = new Set<string>();
  // Company: assume done if we got past setup guard
  doneSet.add('company');
  if (arr(coaData).length > 0) doneSet.add('coa');
  if (arr(uomData).length > 0) doneSet.add('uom');
  if (arr(productData).length > 0) doneSet.add('products');
  if (arr(vendorData).length > 0) doneSet.add('vendors');
  if (arr(customerData).length > 0) doneSet.add('customers');
  // Roles: lebih dari 1 berarti sudah buat role selain Administrator
  if (arr(rolesData).length > 1) doneSet.add('roles');
  // Users: lebih dari 1 berarti sudah buat user selain admin
  if (arr(usersData).length > 1) doneSet.add('users');

  const doneCount = doneSet.size;
  const totalSteps = STEPS.length;
  const pct = Math.round((doneCount / totalSteps) * 100);

  if (pct >= 100) {
    // All done — dismiss permanently
    localStorage.setItem('gs_widget_dismissed', 'true');
    return null;
  }

  const handleDismiss = () => {
    localStorage.setItem('gs_widget_dismissed', 'true');
    setDismissed(true);
  };

  const nextStep = STEPS.find(s => !doneSet.has(s.id));

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="relative bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-4">
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
              <Rocket size={16} className="text-white" />
            </div>
            <div>
              <h3 className="text-white font-semibold text-sm">Panduan Mulai Cepat</h3>
              <p className="text-white/70 text-xs">{doneCount}/{totalSteps} langkah selesai</p>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            title="Tutup panduan"
          >
            <X size={13} className="text-white/70" />
          </button>
        </div>
        {/* Progress bar */}
        <div className="relative mt-3 bg-white/20 rounded-full h-1.5">
          <div
            className="bg-white h-1.5 rounded-full transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Next Step Highlight */}
      {nextStep && (
        <button
          onClick={() => navigate(nextStep.path)}
          className="w-full flex items-center gap-4 px-5 py-3.5 bg-indigo-50 border-b border-indigo-100 hover:bg-indigo-100 transition-colors group"
        >
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${nextStep.color}`}>
            <nextStep.icon size={16} />
          </div>
          <div className="flex-1 text-left">
            <p className="text-xs font-semibold text-indigo-700">Langkah selanjutnya</p>
            <p className="text-sm font-medium text-gray-800">{nextStep.label}</p>
          </div>
          <ChevronRight size={16} className="text-indigo-400 group-hover:translate-x-0.5 transition-transform" />
        </button>
      )}

      {/* Steps List */}
      <div className="p-4 space-y-1">
        {STEPS.map((step, idx) => {
          const done = doneSet.has(step.id);
          const isNext = step.id === nextStep?.id;
          return (
            <button
              key={step.id}
              onClick={() => navigate(step.path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left group ${
                done ? 'opacity-60 hover:opacity-80' : isNext ? 'bg-indigo-50' : 'hover:bg-gray-50'
              }`}
            >
              {/* Step number / check */}
              <div className="flex-shrink-0 w-5 h-5">
                {done ? (
                  <CheckCircle2 size={18} className="text-emerald-500" />
                ) : (
                  <Circle size={18} className={isNext ? 'text-indigo-400' : 'text-gray-300'} />
                )}
              </div>
              {/* Icon */}
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                done ? 'bg-emerald-50 text-emerald-500' : step.color
              }`}>
                <step.icon size={13} />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium leading-tight ${done ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                  {step.label}
                </p>
                {!done && (
                  <p className="text-[11px] text-gray-400 mt-0.5 leading-tight">{step.description}</p>
                )}
              </div>
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${
                done ? 'bg-emerald-100 text-emerald-600' : isNext ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-400'
              }`}>
                {done ? '✓' : `${idx + 1}`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Footer */}
      <div className="px-5 pb-4">
        <p className="text-[11px] text-gray-400 text-center">
          Widget ini hilang otomatis setelah semua langkah selesai
        </p>
      </div>
    </div>
  );
}
