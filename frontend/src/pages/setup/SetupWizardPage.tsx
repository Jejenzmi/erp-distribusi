import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { settingsApi } from '../../api/client';
import toast from 'react-hot-toast';
import {
  Building2, MapPin, Landmark, Package, BarChart2, Settings,
  CheckCircle2, ChevronRight, ChevronLeft, ArrowRight,
  Globe, Phone, Hash, Percent, Calendar, Warehouse,
  CreditCard, ShieldCheck, FileText, Info, AlertCircle,
  Sparkles, Rocket, Check,
} from 'lucide-react';

// ─────────────────────────────────────────────
// STEP CONFIG
// ─────────────────────────────────────────────
const STEPS = [
  { id: 1, key: 'identity',   icon: Building2,  label: 'Identitas',    desc: 'Nama & informasi dasar' },
  { id: 2, key: 'location',   icon: MapPin,     label: 'Lokasi',       desc: 'Alamat kantor pusat' },
  { id: 3, key: 'legal',      icon: Landmark,   label: 'Legal & Bank', desc: 'Legalitas & rekening' },
  { id: 4, key: 'inventory',  icon: Package,    label: 'Inventori',    desc: 'Metode penilaian stok' },
  { id: 5, key: 'accounting', icon: BarChart2,  label: 'Akuntansi',    desc: 'Pajak & mata uang' },
  { id: 6, key: 'system',     icon: Settings,   label: 'Sistem',       desc: 'Dokumen & fitur' },
  { id: 7, key: 'finish',     icon: Rocket,     label: 'Selesai',      desc: 'Konfirmasi & mulai' },
];

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

const INVENTORY_METHODS = [
  {
    value: 'FIFO', label: 'FIFO', full: 'First In, First Out',
    emoji: '📦', grad: 'from-emerald-500 to-teal-600',
    border: 'border-emerald-400', glow: 'shadow-emerald-500/20',
    bg: 'bg-emerald-500/10',
    desc: 'Barang pertama masuk = pertama keluar. Ideal untuk produk perishable & distribusi umum.',
    psak: 'Sesuai PSAK 14', psak_ok: true,
    pros: ['Nilai persediaan mendekati harga pasar', 'Cocok untuk fast-moving & perishable', 'Recommended untuk distribusi'],
    cons: ['Laba lebih tinggi saat inflasi', 'Lebih kompleks dihitung manual'],
  },
  {
    value: 'AVERAGE', label: 'Average', full: 'Weighted Average Cost',
    emoji: '⚖️', grad: 'from-indigo-500 to-violet-600',
    border: 'border-indigo-400', glow: 'shadow-indigo-500/20',
    bg: 'bg-indigo-500/10',
    desc: 'Rata-rata tertimbang dari semua unit. Metode paling populer di Indonesia.',
    psak: 'Sesuai PSAK 14', psak_ok: true,
    pros: ['Sederhana & mudah dihitung', 'Stabil saat fluktuasi harga', 'Paling umum digunakan'],
    cons: ['Tidak mencerminkan alur fisik barang', 'Nilai agak tertinggal harga pasar'],
  },
  {
    value: 'LIFO', label: 'LIFO', full: 'Last In, First Out',
    emoji: '🔄', grad: 'from-orange-500 to-red-600',
    border: 'border-orange-400', glow: 'shadow-orange-500/20',
    bg: 'bg-orange-500/10',
    desc: 'Barang terakhir masuk = pertama keluar. Umumnya untuk industri komoditas.',
    psak: '⚠ Tidak diizinkan PSAK 14', psak_ok: false,
    pros: ['Mengurangi pajak saat inflasi', 'Cocok mining/komoditas'],
    cons: ['DILARANG oleh PSAK 14 & IFRS', 'Persediaan undervalued'],
  },
];

// ─────────────────────────────────────────────
// PARTICLE CANVAS
// ─────────────────────────────────────────────
function ParticleBg() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    let raf: number;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    const pts = Array.from({ length: 40 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3,
      r: Math.random() * 1.5 + 0.5,
    }));
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(139,92,246,0.4)';
        ctx.fill();
      }
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
          if (d < 100) {
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.strokeStyle = `rgba(139,92,246,${0.08 * (1 - d / 100)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={ref} className="fixed inset-0 pointer-events-none" style={{ zIndex: 0 }} />;
}

// ─────────────────────────────────────────────
// MAIN WIZARD
// ─────────────────────────────────────────────
export default function SetupWizardPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [animDir, setAnimDir] = useState<'next' | 'prev'>('next');
  const [visible, setVisible] = useState(true);

  const { register, handleSubmit, watch, control, formState: { errors } } = useForm({
    defaultValues: {
      name: '', address: '', city: '', province: '', phone: '', email: '', website: '',
      taxId: '', nibNo: '', siupNo: '', tdpNo: '',
      bankName: '', bankAccount: '', bankBranch: '', bankSwift: '',
      inventoryMethod: 'AVERAGE',
      currency: 'IDR', currencySymbol: 'Rp', taxRate: 11,
      fiscalYearStart: 1, timezone: 'Asia/Jakarta',
      invoicePrefix: 'INV', soPrefix: 'SO', poPrefix: 'PO', grPrefix: 'GR',
      lowStockThreshold: 10,
      enableMultiWarehouse: true, enableSerialNumber: false,
      enableBatchTracking: false, enableApprovalFlow: true,
    },
  });

  const watchMethod = watch('inventoryMethod');
  const watchName = watch('name');
  const vals = watch();

  const mutation = useMutation({
    mutationFn: (d: any) => settingsApi.update(d),
    onSuccess: () => {
      toast.success('🚀 Setup selesai! Selamat datang di ERP Anda.');
      setTimeout(() => navigate('/'), 1200);
    },
    onError: () => toast.error('Gagal menyimpan, coba lagi.'),
  });

  const goTo = (next: number) => {
    setAnimDir(next > step ? 'next' : 'prev');
    setVisible(false);
    setTimeout(() => { setStep(next); setVisible(true); }, 200);
  };

  const onFinish = (data: any) => mutation.mutate(data);

  return (
    <div className="fixed inset-0 overflow-hidden" style={{ background: 'linear-gradient(135deg, #05051a 0%, #0a0a2e 40%, #0d0829 100%)' }}>
      <ParticleBg />

      {/* Glow orbs */}
      <div className="fixed top-[-20%] left-[-10%] w-[60vw] h-[60vh] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)' }} />
      <div className="fixed bottom-[-20%] right-[-10%] w-[50vw] h-[50vh] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.06) 0%, transparent 70%)' }} />

      <style>{`
        @keyframes wizUp { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
        @keyframes wizDown { from { opacity:0; transform:translateY(-24px); } to { opacity:1; transform:translateY(0); } }
        .anim-up { animation: wizUp 0.22s ease both; }
        .anim-down { animation: wizDown 0.22s ease both; }
        .method-card { transition: all 0.2s ease; }
        .method-card:hover { transform: translateY(-2px); }
        .toggle-track { width:44px; height:24px; border-radius:12px; transition:background 0.2s; position:relative; cursor:pointer; }
        .toggle-thumb { position:absolute; top:3px; width:18px; height:18px; background:white; border-radius:50%; box-shadow:0 1px 4px rgba(0,0,0,0.3); transition:transform 0.2s; }
      `}</style>

      <div className="relative z-10 flex h-screen">

        {/* ── LEFT PANEL: Steps sidebar ── */}
        <div className="w-72 flex-shrink-0 flex flex-col justify-between p-8 border-r border-white/5">
          {/* Logo */}
          <div>
            <div className="flex items-center gap-3 mb-10">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
                <Sparkles size={18} className="text-white" />
              </div>
              <div>
                <p className="text-white font-bold text-sm leading-tight">ERP Distribution</p>
                <p className="text-white/40 text-xs">Setup Wizard</p>
              </div>
            </div>

            {/* Step list */}
            <div className="space-y-1">
              {STEPS.map((s, idx) => {
                const Icon = s.icon;
                const isActive = step === s.id;
                const isDone = step > s.id;
                return (
                  <div key={s.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all"
                    style={{ background: isActive ? 'rgba(99,102,241,0.15)' : 'transparent' }}>
                    {/* Icon/number */}
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold transition-all"
                      style={{
                        background: isActive ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' :
                          isDone ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.05)',
                        color: isActive ? 'white' : isDone ? '#10b981' : 'rgba(255,255,255,0.3)',
                      }}>
                      {isDone ? <Check size={14} /> : isActive ? <Icon size={14} /> : idx + 1}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate"
                        style={{ color: isActive ? 'white' : isDone ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.25)' }}>
                        {s.label}
                      </p>
                      <p className="text-[10px] truncate" style={{ color: 'rgba(255,255,255,0.2)' }}>{s.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-8">
            <div className="flex justify-between text-xs mb-2" style={{ color: 'rgba(255,255,255,0.3)' }}>
              <span>Progres</span>
              <span style={{ color: '#818cf8' }}>{Math.round(((step - 1) / (STEPS.length - 1)) * 100)}%</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
              <div className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${((step - 1) / (STEPS.length - 1)) * 100}%`,
                  background: 'linear-gradient(90deg, #6366f1, #8b5cf6)',
                }} />
            </div>
            <p className="text-[10px] mt-2" style={{ color: 'rgba(255,255,255,0.2)' }}>
              Langkah {step} dari {STEPS.length}
            </p>
          </div>
        </div>

        {/* ── RIGHT PANEL: Content ── */}
        <div className="flex-1 overflow-y-auto">
          <form onSubmit={handleSubmit(onFinish)}>
            <div className="max-w-2xl mx-auto px-8 py-10">
              <div className={visible ? (animDir === 'next' ? 'anim-up' : 'anim-down') : 'opacity-0'}>

                {/* ── STEP 1: Identitas ── */}
                {step === 1 && (
                  <StepShell
                    num={1} icon={<Building2 size={22} />}
                    title="Identitas Perusahaan"
                    subtitle="Informasi ini akan tampil di semua dokumen resmi — invoice, surat jalan, laporan keuangan."
                  >
                    <Field label="Nama Perusahaan *" error={errors.name?.message as string}>
                      <input className="input-wizard" placeholder="PT. Distribusi Nusantara Makmur"
                        {...register('name', { required: 'Nama perusahaan wajib diisi' })} />
                    </Field>
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Email Resmi">
                        <input type="email" className="input-wizard" placeholder="info@perusahaan.co.id" {...register('email')} />
                      </Field>
                      <Field label="Nomor Telepon">
                        <div className="relative">
                          <Phone size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'rgba(255,255,255,0.3)' }} />
                          <input className="input-wizard pl-9" placeholder="+62 21 1234 5678" {...register('phone')} />
                        </div>
                      </Field>
                    </div>
                    <Field label="Website">
                      <div className="relative">
                        <Globe size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'rgba(255,255,255,0.3)' }} />
                        <input className="input-wizard pl-9" placeholder="https://www.perusahaan.co.id" {...register('website')} />
                      </div>
                    </Field>
                  </StepShell>
                )}

                {/* ── STEP 2: Lokasi ── */}
                {step === 2 && (
                  <StepShell num={2} icon={<MapPin size={22} />} title="Lokasi & Zona Waktu"
                    subtitle="Alamat kantor pusat dan pengaturan regional sistem.">
                    <Field label="Alamat Lengkap">
                      <textarea rows={3} className="input-wizard resize-none"
                        placeholder="Jl. Sudirman No. 1, Gedung Distribusi Lt. 10&#10;Jakarta Pusat 10220"
                        {...register('address')} />
                    </Field>
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Kota">
                        <input className="input-wizard" placeholder="Jakarta Pusat" {...register('city')} />
                      </Field>
                      <Field label="Provinsi">
                        <input className="input-wizard" placeholder="DKI Jakarta" {...register('province')} />
                      </Field>
                      <Field label="Zona Waktu">
                        <select className="input-wizard" {...register('timezone')}>
                          <option value="Asia/Jakarta">WIB — Waktu Indonesia Barat (UTC+7)</option>
                          <option value="Asia/Makassar">WITA — Waktu Indonesia Tengah (UTC+8)</option>
                          <option value="Asia/Jayapura">WIT — Waktu Indonesia Timur (UTC+9)</option>
                        </select>
                      </Field>
                      <Field label="Bahasa Sistem">
                        <select className="input-wizard" {...register('language' as any)}>
                          <option value="id">🇮🇩 Bahasa Indonesia</option>
                          <option value="en">🇬🇧 English</option>
                        </select>
                      </Field>
                    </div>
                  </StepShell>
                )}

                {/* ── STEP 3: Legal & Bank ── */}
                {step === 3 && (
                  <StepShell num={3} icon={<Landmark size={22} />} title="Legal & Rekening Bank"
                    subtitle="Data legalitas untuk kepatuhan pajak dan rekening untuk dokumen pembayaran.">
                    <SectionTitle icon={<ShieldCheck size={13} />} label="Legalitas" />
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="NPWP">
                        <input className="input-wizard font-mono" placeholder="00.000.000.0-000.000" {...register('taxId')} />
                      </Field>
                      <Field label="NIB (Nomor Induk Berusaha)">
                        <input className="input-wizard font-mono" placeholder="9120000000000" {...register('nibNo')} />
                      </Field>
                      <Field label="No. SIUP">
                        <input className="input-wizard font-mono" placeholder="503/..." {...register('siupNo')} />
                      </Field>
                      <Field label="No. TDP">
                        <input className="input-wizard font-mono" placeholder="..." {...register('tdpNo')} />
                      </Field>
                    </div>
                    <SectionTitle icon={<CreditCard size={13} />} label="Rekening Bank" />
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Nama Bank">
                        <input className="input-wizard" placeholder="Bank BCA / Mandiri / BNI" {...register('bankName')} />
                      </Field>
                      <Field label="Nomor Rekening">
                        <input className="input-wizard font-mono" placeholder="1234567890" {...register('bankAccount')} />
                      </Field>
                      <Field label="Kantor Cabang">
                        <input className="input-wizard" placeholder="KCP Sudirman" {...register('bankBranch')} />
                      </Field>
                      <Field label="Kode SWIFT (Opsional)">
                        <input className="input-wizard font-mono uppercase" placeholder="CENAIDJA" {...register('bankSwift')} />
                      </Field>
                    </div>
                  </StepShell>
                )}

                {/* ── STEP 4: Inventory Method ── */}
                {step === 4 && (
                  <StepShell num={4} icon={<Package size={22} />} title="Metode Penilaian Persediaan"
                    subtitle="Pilih metode akuntansi untuk menghitung nilai stok. Pilihan ini berdampak langsung pada laporan keuangan PSAK.">
                    <Controller name="inventoryMethod" control={control} render={({ field }) => (
                      <div className="space-y-3">
                        {INVENTORY_METHODS.map(m => {
                          const sel = field.value === m.value;
                          return (
                            <button key={m.value} type="button" onClick={() => field.onChange(m.value)}
                              className={`method-card w-full text-left rounded-2xl border-2 p-5 ${sel ? m.border + ' ' + m.glow + ' shadow-xl' : 'border-white/10 hover:border-white/20'}`}
                              style={{ background: sel ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)' }}>
                              <div className="flex items-start gap-4">
                                {/* Radio */}
                                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${sel ? m.border.replace('border-', 'border-') + ' bg-gradient-to-br ' + m.grad : 'border-white/20'}`}>
                                  {sel && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                                    <span className="text-xl">{m.emoji}</span>
                                    <span className="text-base font-bold text-white">{m.label}</span>
                                    <span className="text-sm text-white/40">—</span>
                                    <span className="text-sm text-white/60">{m.full}</span>
                                    {m.value === 'AVERAGE' && (
                                      <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full font-semibold"
                                        style={{ background: 'rgba(16,185,129,0.15)', color: '#34d399' }}>
                                        Direkomendasikan
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-white/50 leading-relaxed">{m.desc}</p>
                                  <span className={`inline-block mt-2 text-[10px] px-2 py-0.5 rounded-full font-medium ${m.psak_ok ? 'bg-blue-500/15 text-blue-300' : 'bg-red-500/15 text-red-400'}`}>
                                    {m.psak}
                                  </span>
                                  {sel && (
                                    <div className="mt-3 grid grid-cols-2 gap-2">
                                      <div className="rounded-xl p-2.5" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.15)' }}>
                                        <p className="text-[10px] font-semibold text-emerald-400 mb-1.5">✓ Kelebihan</p>
                                        {m.pros.map((p, i) => <p key={i} className="text-[10px] text-emerald-300/70 leading-tight">• {p}</p>)}
                                      </div>
                                      <div className="rounded-xl p-2.5" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.15)' }}>
                                        <p className="text-[10px] font-semibold text-amber-400 mb-1.5">⚠ Perhatian</p>
                                        {m.cons.map((c, i) => <p key={i} className="text-[10px] text-amber-300/70 leading-tight">• {c}</p>)}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )} />

                    {/* PSAK note */}
                    <div className="mt-4 rounded-xl p-4 flex gap-3" style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)' }}>
                      <Info size={14} className="text-indigo-400 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-indigo-300/80 leading-relaxed">
                        <strong className="text-indigo-300">PSAK 14 (Persediaan):</strong> Mengizinkan metode <strong>FIFO</strong> dan <strong>Rata-rata Tertimbang</strong>.
                        Metode LIFO tidak diizinkan oleh PSAK 14 dan IFRS yang berlaku di Indonesia.
                      </p>
                    </div>

                    {/* Warehouse toggles */}
                    <div className="mt-4 rounded-xl p-4" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                      <p className="text-xs font-semibold text-white/60 mb-3 flex items-center gap-2">
                        <Warehouse size={12} /> Fitur Gudang & Tracking
                      </p>
                      <div className="space-y-3">
                        {[
                          { name: 'enableMultiWarehouse' as const, label: 'Multi Gudang', desc: 'Kelola stok di beberapa lokasi' },
                          { name: 'enableSerialNumber' as const, label: 'Serial Number', desc: 'Lacak setiap unit dengan nomor seri' },
                          { name: 'enableBatchTracking' as const, label: 'Batch / Lot Tracking', desc: 'Lacak batch produk & expiry date' },
                        ].map(f => (
                          <Controller key={f.name} name={f.name} control={control} render={({ field }) => (
                            <label className="flex items-center justify-between cursor-pointer group">
                              <div>
                                <p className="text-sm text-white/80">{f.label}</p>
                                <p className="text-xs text-white/30">{f.desc}</p>
                              </div>
                              <div className="toggle-track flex-shrink-0"
                                style={{ background: field.value ? '#6366f1' : 'rgba(255,255,255,0.1)' }}
                                onClick={() => field.onChange(!field.value)}>
                                <div className="toggle-thumb" style={{ transform: field.value ? 'translateX(20px)' : 'translateX(3px)' }} />
                              </div>
                            </label>
                          )} />
                        ))}
                      </div>
                    </div>
                  </StepShell>
                )}

                {/* ── STEP 5: Akuntansi ── */}
                {step === 5 && (
                  <StepShell num={5} icon={<BarChart2 size={22} />} title="Pengaturan Akuntansi"
                    subtitle="Konfigurasi mata uang, tarif pajak, dan periode fiskal perusahaan.">
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Mata Uang">
                        <select className="input-wizard" {...register('currency')}>
                          <option value="IDR">IDR — Rupiah Indonesia</option>
                          <option value="USD">USD — US Dollar</option>
                          <option value="SGD">SGD — Singapore Dollar</option>
                          <option value="EUR">EUR — Euro</option>
                        </select>
                      </Field>
                      <Field label="Simbol">
                        <div className="relative">
                          <Hash size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'rgba(255,255,255,0.3)' }} />
                          <input className="input-wizard pl-9 font-mono" placeholder="Rp" {...register('currencySymbol')} />
                        </div>
                      </Field>
                      <Field label="Tarif PPN (%)" hint="Indonesia saat ini: 11%">
                        <div className="relative">
                          <Percent size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'rgba(255,255,255,0.3)' }} />
                          <input type="number" min={0} max={100} step={0.1} className="input-wizard pl-9"
                            {...register('taxRate', { valueAsNumber: true })} />
                        </div>
                      </Field>
                      <Field label="Awal Tahun Fiskal" hint="Umumnya Januari">
                        <div className="relative">
                          <Calendar size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'rgba(255,255,255,0.3)' }} />
                          <select className="input-wizard pl-9" {...register('fiscalYearStart', { valueAsNumber: true })}>
                            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                          </select>
                        </div>
                      </Field>
                      <Field label="Ambang Batas Stok Rendah (%)" hint="Alert saat stok ≤ n% dari ROP" className="col-span-2">
                        <div className="relative">
                          <AlertCircle size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'rgba(255,255,255,0.3)' }} />
                          <input type="number" min={1} max={100} className="input-wizard pl-9"
                            {...register('lowStockThreshold', { valueAsNumber: true })} />
                        </div>
                      </Field>
                    </div>
                  </StepShell>
                )}

                {/* ── STEP 6: Sistem ── */}
                {step === 6 && (
                  <StepShell num={6} icon={<Settings size={22} />} title="Pengaturan Sistem"
                    subtitle="Konfigurasi nomor dokumen dan fitur approval. Bisa diubah kapan saja dari menu Pengaturan.">
                    <SectionTitle icon={<FileText size={12} />} label="Prefiks Nomor Dokumen" />
                    <div className="grid grid-cols-2 gap-4">
                      {([
                        { name: 'invoicePrefix', label: 'Invoice', eg: 'INV-2024-001' },
                        { name: 'soPrefix', label: 'Sales Order', eg: 'SO-2024-001' },
                        { name: 'poPrefix', label: 'Purchase Order', eg: 'PO-2024-001' },
                        { name: 'grPrefix', label: 'Goods Receipt', eg: 'GR-2024-001' },
                      ] as const).map(d => (
                        <Field key={d.name} label={d.label} hint={`Contoh: ${d.eg}`}>
                          <input className="input-wizard font-mono uppercase" {...register(d.name)} />
                        </Field>
                      ))}
                    </div>

                    <SectionTitle icon={<ShieldCheck size={12} />} label="Alur Persetujuan" />
                    <Controller name="enableApprovalFlow" control={control} render={({ field }) => (
                      <label className="flex items-start gap-4 cursor-pointer rounded-xl p-4"
                        style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.15)' }}>
                        <div className="toggle-track mt-0.5 flex-shrink-0"
                          style={{ background: field.value ? '#6366f1' : 'rgba(255,255,255,0.1)' }}
                          onClick={() => field.onChange(!field.value)}>
                          <div className="toggle-thumb" style={{ transform: field.value ? 'translateX(20px)' : 'translateX(3px)' }} />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white/90">Aktifkan Approval Flow</p>
                          <p className="text-xs text-indigo-300/70 mt-0.5 leading-relaxed">
                            PO, SO, dan Transfer Stok memerlukan persetujuan atasan sebelum diproses.
                            Direkomendasikan untuk lingkungan produksi.
                          </p>
                        </div>
                      </label>
                    )} />
                  </StepShell>
                )}

                {/* ── STEP 7: Finish ── */}
                {step === 7 && (
                  <div className="text-center">
                    {/* Rocket icon */}
                    <div className="w-20 h-20 mx-auto mb-6 rounded-2xl flex items-center justify-center"
                      style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 20px 60px rgba(99,102,241,0.4)' }}>
                      <Rocket size={36} className="text-white" />
                    </div>
                    <h2 className="text-3xl font-bold text-white mb-2">Siap Diluncurkan!</h2>
                    <p className="text-white/50 mb-8 text-sm leading-relaxed max-w-md mx-auto">
                      Semua pengaturan sudah dikonfigurasi. Klik tombol di bawah untuk menyimpan dan mulai menggunakan ERP Distribution System Anda.
                    </p>

                    {/* Review cards */}
                    <div className="grid grid-cols-2 gap-3 mb-8 text-left max-w-lg mx-auto">
                      {[
                        { label: 'Perusahaan', value: vals.name || '—' },
                        { label: 'Kota', value: vals.city || '—' },
                        { label: 'Metode Inventori', value: INVENTORY_METHODS.find(m => m.value === vals.inventoryMethod)?.full || '—' },
                        { label: 'Mata Uang', value: `${vals.currencySymbol} (${vals.currency})` },
                        { label: 'PPN', value: `${vals.taxRate}%` },
                        { label: 'Prefix Invoice', value: vals.invoicePrefix },
                      ].map(item => (
                        <div key={item.label} className="rounded-xl p-3"
                          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                          <p className="text-[10px] text-white/30 uppercase tracking-wide">{item.label}</p>
                          <p className="text-sm font-semibold text-white/90 mt-0.5 truncate">{item.value}</p>
                        </div>
                      ))}
                    </div>

                    {/* Big CTA */}
                    <button type="submit" disabled={mutation.isPending}
                      className="relative inline-flex items-center gap-3 px-10 py-4 rounded-2xl text-white font-bold text-base transition-all hover:scale-105 disabled:opacity-60 disabled:scale-100"
                      style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 10px 40px rgba(99,102,241,0.4)' }}>
                      {mutation.isPending ? (
                        <><span className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" /> Menyimpan...</>
                      ) : (
                        <><Rocket size={20} /> Mulai Gunakan ERP<ArrowRight size={18} /></>
                      )}
                    </button>

                    <p className="text-[11px] text-white/25 mt-4">Pengaturan dapat diubah kapan saja melalui menu Profil Perusahaan</p>
                  </div>
                )}

                {/* ── Navigation ── */}
                {step < 7 && (
                  <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/5">
                    <button type="button" onClick={() => goTo(step - 1)} disabled={step === 1}
                      className="flex items-center gap-2 text-sm font-medium transition-all disabled:opacity-20"
                      style={{ color: 'rgba(255,255,255,0.5)' }}>
                      <ChevronLeft size={16} /> Sebelumnya
                    </button>

                    {/* Dots */}
                    <div className="flex items-center gap-1.5">
                      {STEPS.map(s => (
                        <div key={s.id} className="rounded-full transition-all"
                          style={{
                            width: step === s.id ? '20px' : '6px',
                            height: '6px',
                            background: step === s.id ? '#818cf8' : step > s.id ? '#6366f1' : 'rgba(255,255,255,0.1)',
                          }} />
                      ))}
                    </div>

                    <button type="button" onClick={() => goTo(step + 1)}
                      className="flex items-center gap-2 text-sm font-bold px-5 py-2.5 rounded-xl transition-all hover:opacity-90"
                      style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: 'white' }}>
                      {step === 6 ? 'Review' : 'Selanjutnya'} <ChevronRight size={16} />
                    </button>
                  </div>
                )}

                {step === 7 && (
                  <div className="flex justify-center mt-6">
                    <button type="button" onClick={() => goTo(step - 1)}
                      className="flex items-center gap-2 text-sm font-medium"
                      style={{ color: 'rgba(255,255,255,0.35)' }}>
                      <ChevronLeft size={14} /> Kembali edit
                    </button>
                  </div>
                )}

              </div>
            </div>
          </form>
        </div>
      </div>

      {/* CSS for inputs */}
      <style>{`
        .input-wizard {
          width: 100%;
          padding: 10px 14px;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 12px;
          color: white;
          font-size: 14px;
          outline: none;
          font-family: inherit;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .input-wizard::placeholder { color: rgba(255,255,255,0.2); }
        .input-wizard:focus {
          border-color: rgba(99,102,241,0.5);
          box-shadow: 0 0 0 3px rgba(99,102,241,0.12);
        }
        .input-wizard option { background: #1e1b4b; color: white; }
        select.input-wizard { cursor: pointer; }
      `}</style>
    </div>
  );
}

// ── Helpers ──
function StepShell({ num, icon, title, subtitle, children }: {
  num: number; icon: React.ReactNode; title: string; subtitle: string; children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-start gap-4 mb-8">
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.3), rgba(139,92,246,0.3))', border: '1px solid rgba(99,102,241,0.3)' }}>
          <span style={{ color: '#a5b4fc' }}>{icon}</span>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest mb-0.5" style={{ color: '#818cf8' }}>Langkah {num}</p>
          <h2 className="text-2xl font-bold text-white leading-tight">{title}</h2>
          <p className="text-sm mt-1 leading-relaxed" style={{ color: 'rgba(255,255,255,0.4)' }}>{subtitle}</p>
        </div>
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function Field({ label, hint, error, children, className = '' }: {
  label: string; hint?: string; error?: string; children: React.ReactNode; className?: string;
}) {
  return (
    <div className={className}>
      <label className="block text-xs font-semibold mb-2 uppercase tracking-wide" style={{ color: 'rgba(255,255,255,0.45)' }}>{label}</label>
      {children}
      {hint && <p className="text-[10px] mt-1" style={{ color: 'rgba(255,255,255,0.2)' }}>{hint}</p>}
      {error && <p className="text-[11px] mt-1 text-red-400 flex items-center gap-1"><AlertCircle size={10} />{error}</p>}
    </div>
  );
}

function SectionTitle({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 pb-1 mb-1 mt-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      <span style={{ color: 'rgba(255,255,255,0.3)' }}>{icon}</span>
      <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>{label}</p>
    </div>
  );
}
