import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { masterApi } from '../../api/client';
import { Settings, Building2, Bell, Shield, Database, Palette, Globe, ChevronRight, Save, Info, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCurrencyStore, CURRENCIES, CurrencyCode } from '../../store/currencyStore';

type Tab = 'general' | 'currency' | 'notifications' | 'security' | 'appearance' | 'about';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>('general');
  const [darkMode, setDarkMode] = useState(false);
  const [language, setLanguage] = useState('id');
  const [timezone, setTimezone] = useState('Asia/Jakarta');
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifSystem, setNotifSystem] = useState(true);
  const [notifROP, setNotifROP] = useState(true);
  const [notifExpiry, setNotifExpiry] = useState(true);

  const { currency, setCurrency, format } = useCurrencyStore();

  const { data: companiesData } = useQuery({ queryKey: ['companies'], queryFn: masterApi.getCompanies });
  const companies = companiesData?.data?.data || [];

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'general',       label: 'Umum',           icon: <Settings size={16} /> },
    { id: 'currency',      label: 'Multi Mata Uang', icon: <DollarSign size={16} /> },
    { id: 'notifications', label: 'Notifikasi',      icon: <Bell size={16} /> },
    { id: 'security',      label: 'Keamanan',        icon: <Shield size={16} /> },
    { id: 'appearance',    label: 'Tampilan',        icon: <Palette size={16} /> },
    { id: 'about',         label: 'Tentang Sistem',  icon: <Info size={16} /> },
  ];

  const handleSave = () => toast.success('Pengaturan berhasil disimpan');

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Pengaturan Sistem</h1>
          <p className="text-sm text-gray-500">Konfigurasi dan preferensi ERP Distribution</p>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Sidebar */}
        <div className="w-52 flex-shrink-0">
          <div className="card p-2 space-y-0.5">
            {tabs.map(t => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
                  activeTab === t.id ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <span className={activeTab === t.id ? 'text-primary-600' : 'text-gray-400'}>{t.icon}</span>
                {t.label}
                {activeTab === t.id && <ChevronRight size={12} className="ml-auto text-primary-400" />}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1">

          {/* General */}
          {activeTab === 'general' && (
            <div className="card space-y-6">
              <h2 className="font-semibold text-gray-800 flex items-center gap-2"><Building2 size={18} />Pengaturan Umum</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Bahasa Sistem</label>
                  <select className="form-select" value={language} onChange={e => setLanguage(e.target.value)}>
                    <option value="id">Bahasa Indonesia</option>
                    <option value="en">English</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Zona Waktu</label>
                  <select className="form-select" value={timezone} onChange={e => setTimezone(e.target.value)}>
                    <option value="Asia/Jakarta">WIB (UTC+7) — Jakarta</option>
                    <option value="Asia/Makassar">WITA (UTC+8) — Makassar</option>
                    <option value="Asia/Jayapura">WIT (UTC+9) — Jayapura</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Format Tanggal</label>
                  <select className="form-select">
                    <option>DD/MM/YYYY</option>
                    <option>MM/DD/YYYY</option>
                    <option>YYYY-MM-DD</option>
                  </select>
                </div>
              </div>
              <div className="border-t pt-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">Prefix Nomor Otomatis</h3>
                <div className="grid grid-cols-2 gap-4">
                  {[['Prefix SO', 'SO-{YYYY}-'], ['Prefix PO', 'PO-{YYYY}-'], ['Prefix DO', 'DO-{YYYY}-'], ['Prefix RMA', 'RMA-{YYYY}-']].map(([l, p]) => (
                    <div key={l}>
                      <label className="form-label">{l}</label>
                      <input className="form-input font-mono" defaultValue={p} />
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex justify-end">
                <button onClick={handleSave} className="btn-primary flex items-center gap-2"><Save size={14} /> Simpan</button>
              </div>
            </div>
          )}

          {/* Currency */}
          {activeTab === 'currency' && (
            <div className="card space-y-6">
              <div>
                <h2 className="font-semibold text-gray-800 flex items-center gap-2"><DollarSign size={18} />Multi Mata Uang</h2>
                <p className="text-sm text-gray-500 mt-1">Pilih mata uang tampilan. Semua nilai akan dikonversi secara otomatis dari IDR.</p>
              </div>

              {/* Current */}
              <div className="p-4 bg-primary-50 border border-primary-200 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-xs text-primary-600 font-semibold uppercase tracking-wide">Mata Uang Aktif</p>
                  <p className="font-bold text-primary-800 text-xl mt-0.5">{CURRENCIES[currency].name}</p>
                  <p className="text-xs text-primary-500">1 IDR = {CURRENCIES[currency].exchangeRate.toFixed(6)} {currency}</p>
                </div>
                <div className="text-4xl font-black text-primary-300">{CURRENCIES[currency].symbol}</div>
              </div>

              {/* Demo */}
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-xs font-semibold text-gray-500 mb-2">Preview Konversi</p>
                <div className="grid grid-cols-3 gap-2 text-sm">
                  {[50000, 1500000, 50000000].map(v => (
                    <div key={v} className="bg-white rounded-lg p-2.5 text-center">
                      <p className="text-xs text-gray-400">Rp {v.toLocaleString('id-ID')}</p>
                      <p className="font-bold text-gray-800">{format(v)}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Currency grid */}
              <div className="grid grid-cols-2 gap-3">
                {(Object.keys(CURRENCIES) as CurrencyCode[]).map(c => {
                  const cfg = CURRENCIES[c];
                  const isActive = c === currency;
                  return (
                    <button
                      key={c}
                      onClick={() => { setCurrency(c); toast.success(`Mata uang diubah ke ${cfg.name}`); }}
                      className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                        isActive
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl font-bold ${isActive ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                        {cfg.symbol}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`font-semibold text-sm ${isActive ? 'text-primary-800' : 'text-gray-800'}`}>{c}</p>
                        <p className="text-xs text-gray-500 truncate">{cfg.name}</p>
                        <p className="text-xs text-gray-400 mt-0.5">1 IDR = {cfg.exchangeRate.toFixed(6)} {c}</p>
                      </div>
                      {isActive && <div className="w-3 h-3 rounded-full bg-primary-500" />}
                    </button>
                  );
                })}
              </div>

              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-xl text-xs text-yellow-700">
                ⚠️ Kurs yang digunakan adalah kurs referensi statis. Untuk kurs real-time, integrasikan dengan API forex (ECB, Bank Indonesia, dll.).
              </div>
            </div>
          )}

          {/* Notifications */}
          {activeTab === 'notifications' && (
            <div className="card space-y-6">
              <h2 className="font-semibold text-gray-800 flex items-center gap-2"><Bell size={18} />Notifikasi</h2>
              <div className="space-y-4">
                {[
                  { label: 'Notifikasi Email', desc: 'Kirim email untuk event penting', val: notifEmail, set: setNotifEmail },
                  { label: 'Notifikasi In-App', desc: 'Notifikasi di dalam sistem', val: notifSystem, set: setNotifSystem },
                  { label: 'Alert Reorder Point', desc: 'Notif ketika stok di bawah ROP', val: notifROP, set: setNotifROP },
                  { label: 'Alert Kadaluarsa', desc: 'Notif 30 hari sebelum expired', val: notifExpiry, set: setNotifExpiry },
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                    <div>
                      <p className="font-medium text-sm">{item.label}</p>
                      <p className="text-xs text-gray-400">{item.desc}</p>
                    </div>
                    <button
                      onClick={() => item.set(!item.val)}
                      className={`relative w-12 h-6 rounded-full transition-colors ${item.val ? 'bg-primary-600' : 'bg-gray-200'}`}
                    >
                      <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${item.val ? 'translate-x-7' : 'translate-x-1'}`} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <button onClick={handleSave} className="btn-primary flex items-center gap-2"><Save size={14} /> Simpan</button>
              </div>
            </div>
          )}

          {/* Security */}
          {activeTab === 'security' && (
            <div className="card space-y-6">
              <h2 className="font-semibold text-gray-800 flex items-center gap-2"><Shield size={18} />Keamanan</h2>
              <div className="grid grid-cols-2 gap-4">
                {[['Durasi Sesi (menit)', 480], ['Max. Login Gagal', 5], ['Token Expiry (jam)', 24], ['Refresh Token (hari)', 7]].map(([l, v]) => (
                  <div key={l as string}>
                    <label className="form-label">{l}</label>
                    <input type="number" className="form-input" defaultValue={v as number} />
                  </div>
                ))}
              </div>
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-700">
                <p className="font-semibold mb-1">Audit Log Aktif</p>
                <p className="text-xs">Semua aksi (login, CRUD, approval) dicatat otomatis untuk audit trail dan kepatuhan.</p>
              </div>
              <div className="flex justify-end">
                <button onClick={handleSave} className="btn-primary flex items-center gap-2"><Save size={14} /> Simpan</button>
              </div>
            </div>
          )}

          {/* Appearance */}
          {activeTab === 'appearance' && (
            <div className="card space-y-6">
              <h2 className="font-semibold text-gray-800 flex items-center gap-2"><Palette size={18} />Tampilan</h2>
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div>
                  <p className="font-medium text-sm">Dark Mode</p>
                  <p className="text-xs text-gray-400">Tampilan mode gelap (coming soon)</p>
                </div>
                <button
                  onClick={() => setDarkMode(!darkMode)}
                  className={`relative w-12 h-6 rounded-full transition-colors ${darkMode ? 'bg-primary-600' : 'bg-gray-200'}`}
                >
                  <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${darkMode ? 'translate-x-7' : 'translate-x-1'}`} />
                </button>
              </div>
              <div>
                <label className="form-label">Warna Tema Utama</label>
                <div className="flex gap-3 mt-2">
                  {['#6366f1', '#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'].map(c => (
                    <button key={c} className="w-9 h-9 rounded-xl border-4 border-white shadow-md hover:scale-110 transition-transform ring-2 ring-transparent hover:ring-gray-300" style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* About */}
          {activeTab === 'about' && (
            <div className="card space-y-6">
              <h2 className="font-semibold text-gray-800 flex items-center gap-2"><Info size={18} />Tentang Sistem</h2>
              <div className="flex items-center gap-4 p-5 bg-gradient-to-r from-primary-50 to-purple-50 rounded-2xl">
                <div className="w-16 h-16 bg-gradient-to-br from-primary-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <Database size={30} className="text-white" />
                </div>
                <div>
                  <p className="font-bold text-xl text-gray-800">ERP Distribution</p>
                  <p className="text-sm text-gray-500">Enterprise Resource Planning — 5 Pillar System</p>
                  <p className="text-xs font-mono text-gray-400 mt-1">Version 1.0.0 · Build 2026.05 · Multi-Currency Ready</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ['Frontend', 'React 18 + TypeScript + Vite'],
                  ['Backend', 'Node.js + Express + TypeScript'],
                  ['Database', 'PostgreSQL + Prisma ORM v5'],
                  ['Auth', 'JWT Access + Refresh Token'],
                  ['State', 'Zustand + TanStack Query v5'],
                  ['UI', 'Tailwind CSS + Recharts + Lucide'],
                  ['Entitas', `${companies.length} perusahaan / cabang`],
                  ['Mata Uang', `${Object.keys(CURRENCIES).length} mata uang didukung`],
                ].map(([k, v]) => (
                  <div key={k} className="bg-gray-50 rounded-lg p-3">
                    <p className="text-xs text-gray-400">{k}</p>
                    <p className="font-medium text-gray-800 mt-0.5">{v}</p>
                  </div>
                ))}
              </div>
              <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                <p className="font-semibold text-green-700 mb-2 text-sm">5 Pillar Modul ERP</p>
                <ol className="text-xs text-green-600 space-y-1 list-decimal list-inside">
                  <li>Core Logistics & WMS — Inventory, Transfer, Cycle Count, Expiry</li>
                  <li>Supply Chain & Commercial — Purchasing, Sales, Vendor, ROP</li>
                  <li>Strategic Collaboration — Trip Planning, DO, POD Digital</li>
                  <li>Optimization & BI — Reports, Valuasi, Slow Moving, Turnover</li>
                  <li>Financial Control — Invoices, AR Aging, Returns, Multi-Currency</li>
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
