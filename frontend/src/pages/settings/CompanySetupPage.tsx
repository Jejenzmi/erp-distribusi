import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { settingsApi } from '../../api/client';
import toast from 'react-hot-toast';
import {
  Building2, MapPin, Phone, Globe, CreditCard, Settings, Package,
  ChevronRight, ChevronLeft, CheckCircle2, Layers, BarChart2,
  FileText, Warehouse, ShieldCheck, Landmark, AlertCircle,
  Hash, Percent, Calendar, Clock, Info,
} from 'lucide-react';

// ==================== STEP CONFIG ====================
const STEPS = [
  { id: 1, label: 'Identitas',    icon: Building2,   desc: 'Nama & informasi dasar perusahaan' },
  { id: 2, label: 'Lokasi',       icon: MapPin,       desc: 'Alamat & kontak perusahaan' },
  { id: 3, label: 'Legal & Bank', icon: Landmark,     desc: 'NPWP, legalitas, dan rekening bank' },
  { id: 4, label: 'Inventori',    icon: Package,      desc: 'Metode penilaian persediaan' },
  { id: 5, label: 'Akuntansi',    icon: BarChart2,    desc: 'Pajak, mata uang, tahun fiskal' },
  { id: 6, label: 'Sistem',       icon: Settings,     desc: 'Nomor dokumen & fitur sistem' },
  { id: 7, label: 'Review',       icon: CheckCircle2, desc: 'Konfirmasi & simpan' },
];

const MONTHS = [
  'Januari','Februari','Maret','April','Mei','Juni',
  'Juli','Agustus','September','Oktober','November','Desember',
];

const TIMEZONES = [
  { value: 'Asia/Jakarta',  label: 'WIB — Waktu Indonesia Barat (UTC+7)' },
  { value: 'Asia/Makassar', label: 'WITA — Waktu Indonesia Tengah (UTC+8)' },
  { value: 'Asia/Jayapura', label: 'WIT — Waktu Indonesia Timur (UTC+9)' },
];

// ==================== INVENTORY METHOD CARDS ====================
const INVENTORY_METHODS = [
  {
    value: 'FIFO',
    label: 'FIFO',
    fullLabel: 'First In, First Out',
    icon: '📦',
    color: 'from-emerald-500 to-teal-600',
    bg: 'bg-emerald-50 border-emerald-200',
    activeBg: 'bg-emerald-600',
    desc: 'Barang yang pertama masuk adalah yang pertama keluar. Ideal untuk produk dengan masa kedaluwarsa.',
    psak: 'Sesuai PSAK 14 (Persediaan)',
    pros: ['Nilai persediaan mendekati harga pasar', 'Cocok untuk produk perishable', 'Direkomendasikan untuk distribusi'],
    cons: ['Laba lebih tinggi saat inflasi', 'Nilai COGS lebih rendah'],
  },
  {
    value: 'AVERAGE',
    label: 'Average',
    fullLabel: 'Weighted Average Cost',
    icon: '⚖️',
    color: 'from-blue-500 to-indigo-600',
    bg: 'bg-blue-50 border-blue-200',
    activeBg: 'bg-blue-600',
    desc: 'Biaya rata-rata tertimbang dari semua unit persediaan. Metode paling umum di Indonesia.',
    psak: 'Sesuai PSAK 14 (Persediaan)',
    pros: ['Sederhana dan mudah dihitung', 'Stabil tidak terpengaruh fluktuasi harga', 'Paling banyak digunakan di Indonesia'],
    cons: ['Tidak mencerminkan FIFO fisik', 'Kurang tepat untuk produk premium'],
  },
  {
    value: 'LIFO',
    label: 'LIFO',
    fullLabel: 'Last In, First Out',
    icon: '🔄',
    color: 'from-orange-500 to-red-600',
    bg: 'bg-orange-50 border-orange-200',
    activeBg: 'bg-orange-600',
    desc: 'Barang yang terakhir masuk adalah yang pertama keluar. Umumnya digunakan di industri tertentu.',
    psak: '⚠️ Tidak diperbolehkan PSAK 14',
    pros: ['Cocok untuk industri mining/komoditas', 'Mengurangi pajak saat inflasi'],
    cons: ['Tidak diizinkan PSAK 14 / IFRS', 'Nilai persediaan understate'],
  },
];

// ==================== MAIN COMPONENT ====================
export default function CompanySetupPage() {
  const [step, setStep] = useState(1);
  const [completed, setCompleted] = useState<Set<number>>(new Set());
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['company-settings'],
    queryFn: settingsApi.get,
  });

  const company = data?.data?.data?.company;
  const settings = data?.data?.data?.settings;

  const { register, handleSubmit, watch, setValue, control, formState: { errors } } = useForm({
    defaultValues: {
      // Company
      name: '', address: '', city: '', province: '', phone: '', email: '', taxId: '', website: '',
      // Legal
      siupNo: '', nibNo: '', tdpNo: '',
      // Bank
      bankName: '', bankAccount: '', bankBranch: '', bankSwift: '',
      // Inventory
      inventoryMethod: 'AVERAGE',
      // Accounting
      currency: 'IDR', currencySymbol: 'Rp', taxRate: 11,
      fiscalYearStart: 1, timezone: 'Asia/Jakarta', language: 'id',
      // System
      invoicePrefix: 'INV', soPrefix: 'SO', poPrefix: 'PO', grPrefix: 'GR',
      lowStockThreshold: 10,
      enableMultiWarehouse: true, enableSerialNumber: false,
      enableBatchTracking: false, enableApprovalFlow: true,
      stampText: '', footerNote: '',
    },
  });

  // Populate form from fetched data
  useEffect(() => {
    if (company) {
      setValue('name', company.name || '');
      setValue('address', company.address || '');
      setValue('city', company.city || '');
      setValue('province', company.province || '');
      setValue('phone', company.phone || '');
      setValue('email', company.email || '');
      setValue('taxId', company.taxId || '');
    }
    if (settings) {
      setValue('inventoryMethod', settings.inventoryMethod || 'AVERAGE');
      setValue('currency', settings.currency || 'IDR');
      setValue('currencySymbol', settings.currencySymbol || 'Rp');
      setValue('taxRate', settings.taxRate ?? 11);
      setValue('fiscalYearStart', settings.fiscalYearStart ?? 1);
      setValue('timezone', settings.timezone || 'Asia/Jakarta');
      setValue('language', settings.language || 'id');
      setValue('website', settings.website || '');
      setValue('bankName', settings.bankName || '');
      setValue('bankAccount', settings.bankAccount || '');
      setValue('bankBranch', settings.bankBranch || '');
      setValue('bankSwift', settings.bankSwift || '');
      setValue('siupNo', settings.siupNo || '');
      setValue('nibNo', settings.nibNo || '');
      setValue('tdpNo', settings.tdpNo || '');
      setValue('invoicePrefix', settings.invoicePrefix || 'INV');
      setValue('soPrefix', settings.soPrefix || 'SO');
      setValue('poPrefix', settings.poPrefix || 'PO');
      setValue('grPrefix', settings.grPrefix || 'GR');
      setValue('lowStockThreshold', settings.lowStockThreshold ?? 10);
      setValue('enableMultiWarehouse', settings.enableMultiWarehouse ?? true);
      setValue('enableSerialNumber', settings.enableSerialNumber ?? false);
      setValue('enableBatchTracking', settings.enableBatchTracking ?? false);
      setValue('enableApprovalFlow', settings.enableApprovalFlow ?? true);
      setValue('stampText', settings.stampText || '');
      setValue('footerNote', settings.footerNote || '');
    }
  }, [company, settings, setValue]);

  const mutation = useMutation({
    mutationFn: (d: any) => settingsApi.update(d),
    onSuccess: () => {
      toast.success('✅ Profil perusahaan berhasil disimpan!');
      qc.invalidateQueries({ queryKey: ['company-settings'] });
      setCompleted(prev => new Set([...prev, step]));
    },
    onError: () => toast.error('Gagal menyimpan, coba lagi.'),
  });

  const watchedMethod = watch('inventoryMethod');
  const watchedVals = watch();

  const nextStep = () => {
    setCompleted(prev => new Set([...prev, step]));
    setStep(s => Math.min(s + 1, STEPS.length));
  };
  const prevStep = () => setStep(s => Math.max(s - 1, 1));

  const onSave = (data: any) => {
    mutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-200">
            <Building2 size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Profil Perusahaan</h1>
            <p className="text-sm text-gray-500">Setup wizard — konfigurasi lengkap sistem ERP Anda</p>
          </div>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Sidebar Steps */}
        <div className="w-56 flex-shrink-0">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {STEPS.map((s, idx) => {
              const Icon = s.icon;
              const isActive = step === s.id;
              const isDone = completed.has(s.id);
              return (
                <button
                  key={s.id}
                  onClick={() => setStep(s.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all border-b border-gray-50 last:border-0
                    ${isActive ? 'bg-indigo-50 border-l-2 border-l-indigo-500' : 'hover:bg-gray-50'}`}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-sm font-bold
                    ${isActive ? 'bg-indigo-500 text-white' : isDone ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-400'}`}>
                    {isDone && !isActive ? <CheckCircle2 size={14} /> : idx + 1}
                  </div>
                  <div className="min-w-0">
                    <p className={`text-xs font-semibold truncate ${isActive ? 'text-indigo-700' : isDone ? 'text-emerald-700' : 'text-gray-500'}`}>
                      {s.label}
                    </p>
                    <p className="text-[10px] text-gray-400 truncate leading-tight">{s.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Progress */}
          <div className="mt-4 bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <div className="flex justify-between text-xs text-gray-500 mb-2">
              <span>Progress</span>
              <span className="font-semibold text-indigo-600">{Math.round((completed.size / STEPS.length) * 100)}%</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-500"
                style={{ width: `${(completed.size / STEPS.length) * 100}%` }}
              />
            </div>
            <p className="text-[10px] text-gray-400 mt-2">{completed.size}/{STEPS.length} langkah selesai</p>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          <form onSubmit={handleSubmit(onSave)}>
            {/* Step 1 — Identitas */}
            {step === 1 && (
              <StepCard title="Identitas Perusahaan" icon={<Building2 size={18} className="text-indigo-600" />}
                desc="Informasi dasar yang akan tampil di semua dokumen resmi perusahaan.">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="form-label">Nama Perusahaan *</label>
                    <input className="form-input" placeholder="PT. Contoh Distribusi Indonesia"
                      {...register('name', { required: 'Nama perusahaan wajib diisi' })} />
                    {errors.name && <FieldError msg={String(errors.name.message)} />}
                  </div>
                  <div>
                    <label className="form-label">Email Perusahaan</label>
                    <input type="email" className="form-input" placeholder="info@perusahaan.com" {...register('email')} />
                  </div>
                  <div>
                    <label className="form-label">Telepon</label>
                    <input className="form-input" placeholder="+62 21 1234 5678" {...register('phone')} />
                  </div>
                  <div className="col-span-2">
                    <label className="form-label">Website</label>
                    <div className="relative">
                      <Globe size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input className="form-input pl-9" placeholder="https://www.perusahaan.com" {...register('website')} />
                    </div>
                  </div>
                </div>
              </StepCard>
            )}

            {/* Step 2 — Lokasi */}
            {step === 2 && (
              <StepCard title="Alamat & Lokasi" icon={<MapPin size={18} className="text-indigo-600" />}
                desc="Alamat lengkap yang akan digunakan pada invoice, surat jalan, dan dokumen legal.">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="form-label">Alamat Lengkap</label>
                    <textarea rows={3} className="form-input resize-none"
                      placeholder="Jl. Sudirman No. 1, Gedung ABC Lantai 10"
                      {...register('address')} />
                  </div>
                  <div>
                    <label className="form-label">Kota</label>
                    <input className="form-input" placeholder="Jakarta Selatan" {...register('city')} />
                  </div>
                  <div>
                    <label className="form-label">Provinsi</label>
                    <input className="form-input" placeholder="DKI Jakarta" {...register('province')} />
                  </div>
                  <div>
                    <label className="form-label">Zona Waktu</label>
                    <select className="form-select" {...register('timezone')}>
                      {TIMEZONES.map(tz => (
                        <option key={tz.value} value={tz.value}>{tz.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Bahasa Sistem</label>
                    <select className="form-select" {...register('language')}>
                      <option value="id">🇮🇩 Bahasa Indonesia</option>
                      <option value="en">🇬🇧 English</option>
                    </select>
                  </div>
                </div>
              </StepCard>
            )}

            {/* Step 3 — Legal & Bank */}
            {step === 3 && (
              <StepCard title="Legal & Rekening Bank" icon={<Landmark size={18} className="text-indigo-600" />}
                desc="Informasi legalitas perusahaan dan rekening bank untuk dokumen keuangan.">
                <div className="space-y-6">
                  {/* Legal */}
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                      <ShieldCheck size={14} className="text-emerald-500" /> Legalitas
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="form-label">NPWP</label>
                        <input className="form-input font-mono" placeholder="00.000.000.0-000.000" {...register('taxId')} />
                      </div>
                      <div>
                        <label className="form-label">NIB (Nomor Induk Berusaha)</label>
                        <input className="form-input font-mono" placeholder="9120000000000" {...register('nibNo')} />
                      </div>
                      <div>
                        <label className="form-label">No. SIUP</label>
                        <input className="form-input font-mono" placeholder="503/..." {...register('siupNo')} />
                      </div>
                      <div>
                        <label className="form-label">No. TDP</label>
                        <input className="form-input font-mono" placeholder="..." {...register('tdpNo')} />
                      </div>
                    </div>
                  </div>

                  {/* Bank */}
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                      <CreditCard size={14} className="text-blue-500" /> Rekening Bank
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="form-label">Nama Bank</label>
                        <input className="form-input" placeholder="Bank BCA / Mandiri / BRI" {...register('bankName')} />
                      </div>
                      <div>
                        <label className="form-label">Nomor Rekening</label>
                        <input className="form-input font-mono" placeholder="1234567890" {...register('bankAccount')} />
                      </div>
                      <div>
                        <label className="form-label">Kantor Cabang</label>
                        <input className="form-input" placeholder="KCP Sudirman" {...register('bankBranch')} />
                      </div>
                      <div>
                        <label className="form-label">Kode SWIFT (opsional)</label>
                        <input className="form-input font-mono uppercase" placeholder="CENAIDJA" {...register('bankSwift')} />
                      </div>
                    </div>
                  </div>
                </div>
              </StepCard>
            )}

            {/* Step 4 — Inventory Method */}
            {step === 4 && (
              <StepCard title="Metode Penilaian Persediaan" icon={<Package size={18} className="text-indigo-600" />}
                desc="Pilih metode akuntansi untuk penilaian persediaan barang dagangan. Keputusan ini berdampak pada laporan keuangan.">

                <div className="space-y-4">
                  <Controller
                    name="inventoryMethod"
                    control={control}
                    render={({ field }) => (
                      <div className="space-y-3">
                        {INVENTORY_METHODS.map(m => (
                          <MethodCard
                            key={m.value}
                            method={m}
                            selected={field.value === m.value}
                            onSelect={() => field.onChange(m.value)}
                          />
                        ))}
                      </div>
                    )}
                  />

                  {/* PSAK Note */}
                  <div className="mt-4 bg-blue-50 border border-blue-100 rounded-xl p-4">
                    <div className="flex gap-3">
                      <Info size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-blue-800 mb-1">Catatan PSAK 14</p>
                        <p className="text-xs text-blue-700 leading-relaxed">
                          Pernyataan Standar Akuntansi Keuangan No. 14 mengizinkan metode <strong>FIFO</strong> dan <strong>Rata-rata Tertimbang (Average)</strong>.
                          Metode LIFO <strong>tidak diperkenankan</strong> oleh PSAK 14 dan IFRS.
                          Untuk perusahaan distribusi di Indonesia, metode <strong>Average</strong> atau <strong>FIFO</strong> paling umum digunakan.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Warehouse Settings */}
                  <div className="bg-gray-50 rounded-xl p-4 mt-2">
                    <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                      <Warehouse size={14} className="text-gray-500" /> Pengaturan Gudang & Tracking
                    </h4>
                    <div className="space-y-3">
                      {[
                        { name: 'enableMultiWarehouse' as const, label: 'Multi Gudang', desc: 'Kelola stok di beberapa lokasi gudang berbeda' },
                        { name: 'enableSerialNumber' as const, label: 'Serial Number', desc: 'Tracking setiap unit produk dengan nomor seri unik' },
                        { name: 'enableBatchTracking' as const, label: 'Batch Tracking', desc: 'Lacak lot/batch produk (berguna untuk expiry date)' },
                      ].map(feat => (
                        <Controller
                          key={feat.name}
                          name={feat.name}
                          control={control}
                          render={({ field }) => (
                            <label className="flex items-start gap-3 cursor-pointer group">
                              <div className="relative mt-0.5">
                                <input type="checkbox" className="sr-only" checked={!!field.value}
                                  onChange={e => field.onChange(e.target.checked)} />
                                <div className={`w-10 h-5.5 rounded-full transition-colors ${field.value ? 'bg-indigo-500' : 'bg-gray-200'}`}>
                                  <div className={`absolute top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow transition-transform ${field.value ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
                                </div>
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-700">{feat.label}</p>
                                <p className="text-xs text-gray-400">{feat.desc}</p>
                              </div>
                            </label>
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </StepCard>
            )}

            {/* Step 5 — Akuntansi */}
            {step === 5 && (
              <StepCard title="Pengaturan Akuntansi" icon={<BarChart2 size={18} className="text-indigo-600" />}
                desc="Konfigurasi mata uang, tarif pajak, dan periode fiskal perusahaan.">
                <div className="space-y-5">
                  {/* Currency */}
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">Mata Uang</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="form-label">Kode Mata Uang</label>
                        <select className="form-select" {...register('currency')}>
                          <option value="IDR">IDR — Rupiah Indonesia</option>
                          <option value="USD">USD — US Dollar</option>
                          <option value="SGD">SGD — Singapore Dollar</option>
                          <option value="EUR">EUR — Euro</option>
                        </select>
                      </div>
                      <div>
                        <label className="form-label">Simbol Mata Uang</label>
                        <div className="relative">
                          <Hash size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                          <input className="form-input pl-9 font-mono" placeholder="Rp" {...register('currencySymbol')} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Tax */}
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">Pajak & Fiskal</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="form-label">Tarif PPN (%)</label>
                        <div className="relative">
                          <Percent size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                          <input type="number" min="0" max="100" step="0.1"
                            className="form-input pl-9" {...register('taxRate', { valueAsNumber: true })} />
                        </div>
                        <p className="text-xs text-gray-400 mt-1">PPN Indonesia saat ini: 11%</p>
                      </div>
                      <div>
                        <label className="form-label">Bulan Awal Tahun Fiskal</label>
                        <div className="relative">
                          <Calendar size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                          <select className="form-select pl-9" {...register('fiscalYearStart', { valueAsNumber: true })}>
                            {MONTHS.map((m, i) => (
                              <option key={i + 1} value={i + 1}>{m}</option>
                            ))}
                          </select>
                        </div>
                        <p className="text-xs text-gray-400 mt-1">Umumnya Januari (sesuai tahun kalender)</p>
                      </div>
                      <div className="col-span-2">
                        <label className="form-label">Ambang Batas Stok Rendah (%)</label>
                        <div className="relative">
                          <AlertCircle size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                          <input type="number" min="1" max="100"
                            className="form-input pl-9" {...register('lowStockThreshold', { valueAsNumber: true })} />
                        </div>
                        <p className="text-xs text-gray-400 mt-1">Alert otomatis ketika stok ≤ persentase ini dari reorder point</p>
                      </div>
                    </div>
                  </div>
                </div>
              </StepCard>
            )}

            {/* Step 6 — Sistem */}
            {step === 6 && (
              <StepCard title="Pengaturan Sistem" icon={<Settings size={18} className="text-indigo-600" />}
                desc="Konfigurasi prefiks nomor dokumen dan fitur-fitur sistem ERP.">
                <div className="space-y-5">
                  {/* Document Prefixes */}
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-1">Prefiks Nomor Dokumen</h4>
                    <p className="text-xs text-gray-400 mb-3">Kode awal untuk setiap jenis dokumen (contoh: INV/2024/001)</p>
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        { name: 'invoicePrefix' as const, label: 'Invoice', example: 'INV-2024-001' },
                        { name: 'soPrefix' as const,      label: 'Sales Order', example: 'SO-2024-001' },
                        { name: 'poPrefix' as const,      label: 'Purchase Order', example: 'PO-2024-001' },
                        { name: 'grPrefix' as const,      label: 'Goods Receipt', example: 'GR-2024-001' },
                      ].map(doc => (
                        <div key={doc.name}>
                          <label className="form-label">{doc.label}</label>
                          <div className="relative">
                            <FileText size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input className="form-input pl-9 font-mono uppercase" {...register(doc.name)} />
                          </div>
                          <p className="text-[10px] text-gray-400 mt-1">Contoh: {doc.example}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Approval */}
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">Alur Persetujuan</h4>
                    <Controller
                      name="enableApprovalFlow"
                      control={control}
                      render={({ field }) => (
                        <label className="flex items-start gap-3 cursor-pointer bg-indigo-50 border border-indigo-100 rounded-xl p-4">
                          <input type="checkbox" className="mt-0.5" checked={!!field.value}
                            onChange={e => field.onChange(e.target.checked)} />
                          <div>
                            <p className="text-sm font-semibold text-indigo-800">Aktifkan Approval Flow</p>
                            <p className="text-xs text-indigo-600 mt-0.5">
                              PO, SO, dan Transfer Stok memerlukan persetujuan atasan sebelum diproses.
                              Nonaktifkan untuk pemrosesan langsung (tidak direkomendasikan untuk produksi).
                            </p>
                          </div>
                        </label>
                      )}
                    />
                  </div>

                  {/* Footer & Stamp */}
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className="form-label">Teks Stempel / Tanda Tangan Dokumen</label>
                      <input className="form-input" placeholder="Hormat kami, PT. Nama Perusahaan"
                        {...register('stampText')} />
                    </div>
                    <div>
                      <label className="form-label">Catatan Footer Dokumen</label>
                      <textarea rows={2} className="form-input resize-none"
                        placeholder="Terima kasih atas kepercayaan Anda. Dokumen ini sah tanpa tanda tangan."
                        {...register('footerNote')} />
                    </div>
                  </div>
                </div>
              </StepCard>
            )}

            {/* Step 7 — Review */}
            {step === 7 && (
              <StepCard title="Review & Konfirmasi" icon={<CheckCircle2 size={18} className="text-indigo-600" />}
                desc="Periksa semua pengaturan sebelum disimpan ke sistem.">
                <div className="space-y-4">
                  <ReviewSection title="Identitas Perusahaan" icon={<Building2 size={14} />}>
                    <ReviewRow label="Nama" value={watchedVals.name} />
                    <ReviewRow label="Email" value={watchedVals.email} />
                    <ReviewRow label="Telepon" value={watchedVals.phone} />
                    <ReviewRow label="Website" value={watchedVals.website} />
                  </ReviewSection>

                  <ReviewSection title="Lokasi" icon={<MapPin size={14} />}>
                    <ReviewRow label="Alamat" value={watchedVals.address} />
                    <ReviewRow label="Kota" value={watchedVals.city} />
                    <ReviewRow label="Provinsi" value={watchedVals.province} />
                    <ReviewRow label="Zona Waktu" value={watchedVals.timezone} />
                  </ReviewSection>

                  <ReviewSection title="Legal & Bank" icon={<Landmark size={14} />}>
                    <ReviewRow label="NPWP" value={watchedVals.taxId} mono />
                    <ReviewRow label="NIB" value={watchedVals.nibNo} mono />
                    <ReviewRow label="Bank" value={watchedVals.bankName} />
                    <ReviewRow label="No. Rekening" value={watchedVals.bankAccount} mono />
                  </ReviewSection>

                  <ReviewSection title="Metode Inventori" icon={<Package size={14} />}>
                    <ReviewRow
                      label="Metode Penilaian"
                      value={INVENTORY_METHODS.find(m => m.value === watchedVals.inventoryMethod)?.fullLabel || watchedVals.inventoryMethod}
                      highlight
                    />
                    <ReviewRow label="Multi Gudang" value={watchedVals.enableMultiWarehouse ? 'Aktif' : 'Nonaktif'} />
                    <ReviewRow label="Serial Number" value={watchedVals.enableSerialNumber ? 'Aktif' : 'Nonaktif'} />
                    <ReviewRow label="Batch Tracking" value={watchedVals.enableBatchTracking ? 'Aktif' : 'Nonaktif'} />
                  </ReviewSection>

                  <ReviewSection title="Akuntansi" icon={<BarChart2 size={14} />}>
                    <ReviewRow label="Mata Uang" value={`${watchedVals.currencySymbol} (${watchedVals.currency})`} />
                    <ReviewRow label="PPN" value={`${watchedVals.taxRate}%`} />
                    <ReviewRow label="Tahun Fiskal" value={`Mulai ${MONTHS[(watchedVals.fiscalYearStart || 1) - 1]}`} />
                    <ReviewRow label="Stok Rendah" value={`≤ ${watchedVals.lowStockThreshold}%`} />
                  </ReviewSection>

                  <ReviewSection title="Dokumen" icon={<FileText size={14} />}>
                    <ReviewRow label="Prefix Invoice" value={watchedVals.invoicePrefix} mono />
                    <ReviewRow label="Prefix SO" value={watchedVals.soPrefix} mono />
                    <ReviewRow label="Prefix PO" value={watchedVals.poPrefix} mono />
                    <ReviewRow label="Approval Flow" value={watchedVals.enableApprovalFlow ? 'Wajib' : 'Opsional'} />
                  </ReviewSection>

                  {/* Save */}
                  <div className="bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl p-5 text-white text-center">
                    <CheckCircle2 size={28} className="mx-auto mb-2 opacity-90" />
                    <p className="font-bold text-lg">Siap Disimpan</p>
                    <p className="text-sm opacity-80 mt-1">Semua pengaturan akan langsung berlaku setelah disimpan.</p>
                    <button
                      type="submit"
                      disabled={mutation.isPending}
                      className="mt-4 bg-white text-indigo-700 font-bold px-8 py-2.5 rounded-xl hover:bg-indigo-50 transition-colors disabled:opacity-50"
                    >
                      {mutation.isPending ? 'Menyimpan...' : '💾 Simpan Semua Pengaturan'}
                    </button>
                  </div>
                </div>
              </StepCard>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between mt-5">
              <button type="button" onClick={prevStep} disabled={step === 1}
                className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                <ChevronLeft size={16} /> Sebelumnya
              </button>

              <div className="flex items-center gap-1">
                {STEPS.map(s => (
                  <div key={s.id} className={`transition-all rounded-full ${
                    step === s.id ? 'w-5 h-2 bg-indigo-500' :
                    completed.has(s.id) ? 'w-2 h-2 bg-emerald-400' : 'w-2 h-2 bg-gray-200'
                  }`} />
                ))}
              </div>

              {step < STEPS.length ? (
                <button type="button" onClick={nextStep}
                  className="flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800 transition-colors">
                  Selanjutnya <ChevronRight size={16} />
                </button>
              ) : (
                <div className="w-24" />
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// ==================== SUB-COMPONENTS ====================

function StepCard({ title, icon, desc, children }: {
  title: string; icon: React.ReactNode; desc: string; children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-50 bg-gray-50/50">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">{icon}</div>
          <div>
            <h2 className="font-semibold text-gray-900 text-base">{title}</h2>
            <p className="text-xs text-gray-500">{desc}</p>
          </div>
        </div>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function FieldError({ msg }: { msg: string }) {
  return (
    <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
      <AlertCircle size={11} /> {msg}
    </p>
  );
}

function MethodCard({ method: m, selected, onSelect }: {
  method: typeof INVENTORY_METHODS[0]; selected: boolean; onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full text-left rounded-2xl border-2 p-4 transition-all duration-200 group
        ${selected ? 'border-indigo-400 shadow-md shadow-indigo-100 bg-indigo-50/50' : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'}`}
    >
      <div className="flex items-start gap-4">
        {/* Radio */}
        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors
          ${selected ? 'border-indigo-500 bg-indigo-500' : 'border-gray-300 group-hover:border-gray-400'}`}>
          {selected && <div className="w-2 h-2 rounded-full bg-white" />}
        </div>

        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xl">{m.icon}</span>
            <span className={`text-base font-bold ${selected ? 'text-indigo-700' : 'text-gray-800'}`}>{m.label}</span>
            <span className="text-sm text-gray-500">—</span>
            <span className="text-sm text-gray-600">{m.fullLabel}</span>
            {m.value === 'AVERAGE' && (
              <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-semibold ml-auto">
                Direkomendasikan
              </span>
            )}
          </div>

          <p className="text-xs text-gray-600 leading-relaxed mb-2">{m.desc}</p>

          {/* PSAK badge */}
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium
            ${m.value === 'LIFO' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
            {m.psak}
          </span>

          {/* Pros/Cons */}
          {selected && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="bg-emerald-50 rounded-lg p-2.5">
                <p className="text-[10px] font-semibold text-emerald-700 mb-1.5">✓ Kelebihan</p>
                {m.pros.map((p, i) => <p key={i} className="text-[10px] text-emerald-600 leading-tight">• {p}</p>)}
              </div>
              <div className="bg-orange-50 rounded-lg p-2.5">
                <p className="text-[10px] font-semibold text-orange-700 mb-1.5">⚠ Pertimbangan</p>
                {m.cons.map((c, i) => <p key={i} className="text-[10px] text-orange-600 leading-tight">• {c}</p>)}
              </div>
            </div>
          )}
        </div>
      </div>
    </button>
  );
}

function ReviewSection({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-gray-100 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 bg-gray-50 border-b border-gray-100">
        <span className="text-gray-400">{icon}</span>
        <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">{title}</span>
      </div>
      <div className="divide-y divide-gray-50">{children}</div>
    </div>
  );
}

function ReviewRow({ label, value, mono, highlight }: {
  label: string; value?: any; mono?: boolean; highlight?: boolean;
}) {
  const display = value || '—';
  return (
    <div className="flex items-center justify-between px-4 py-2">
      <span className="text-xs text-gray-500">{label}</span>
      <span className={`text-xs font-medium ${mono ? 'font-mono' : ''} ${highlight ? 'text-indigo-600 font-semibold' : 'text-gray-700'}`}>
        {display}
      </span>
    </div>
  );
}
