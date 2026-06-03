import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, Loader2, ArrowRight, Package } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { authApi } from '../api/client';
import toast from 'react-hot-toast';

interface LoginForm { username: string; password: string; }

const DEMO_ACCOUNTS = [
  { username: 'superadmin',    role: 'Super Admin',     color: '#818cf8' },
  { username: 'manager.jkt',   role: 'Branch Manager',  color: '#38bdf8' },
  { username: 'sales.jkt',     role: 'Sales Staff',     color: '#34d399' },
  { username: 'warehouse.bdg', role: 'Warehouse Staff', color: '#fbbf24' },
];

// ─── Particle Canvas ───────────────────────────────────────────────────────────
function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Particles
    const count = 60;
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.3,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      opacity: Math.random() * 0.5 + 0.1,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw connecting lines
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(129, 140, 248, ${0.07 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.5;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      // Draw particles
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(165, 180, 252, ${p.opacity})`;
        ctx.fill();

        // Update
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
      });

      animId = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animId);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />;
}

// ─── Animated Number Counter ───────────────────────────────────────────────────
function Counter({ to, suffix = '' }: { to: number; suffix?: string }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = to / 40;
    const t = setInterval(() => {
      start += step;
      if (start >= to) { setVal(to); clearInterval(t); }
      else setVal(Math.floor(start));
    }, 30);
    return () => clearInterval(t);
  }, [to]);
  return <>{val}{suffix}</>;
}

// ─── Main Component ─────────────────────────────────────────────────────────────
export default function LoginPage() {
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [mounted, setMounted]   = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const { setAuth } = useAuthStore();
  const navigate    = useNavigate();

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<LoginForm>();
  const watchedUser = watch('username', '');
  const watchedPass = watch('password', '');

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50);
    return () => clearTimeout(t);
  }, []);

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    try {
      const res = await authApi.login(data);
      const { user, accessToken, refreshToken } = res.data.data;
      setAuth(user, accessToken, refreshToken);
      toast.success(`Selamat datang, ${user.fullName}! 🎉`);
      navigate('/');
    } catch {
      // handled by interceptor
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex overflow-hidden" style={{ background: '#07071a' }}>
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(24px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeLeft {
          from { opacity: 0; transform: translateX(-32px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes fadeRight {
          from { opacity: 0; transform: translateX(32px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes shimmer {
          0%   { background-position: -200% center; }
          100% { background-position:  200% center; }
        }
        @keyframes lineGrow {
          from { transform: scaleX(0); }
          to   { transform: scaleX(1); }
        }
        @keyframes pulse-soft {
          0%, 100% { opacity: 0.6; }
          50%       { opacity: 1; }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          33%       { transform: translateY(-12px) rotate(1deg); }
          66%       { transform: translateY(-6px) rotate(-1deg); }
        }
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        @keyframes blink-cursor {
          0%, 100% { opacity: 1; } 50% { opacity: 0; }
        }

        .text-gradient {
          background: linear-gradient(135deg, #c7d2fe 0%, #a5b4fc 30%, #818cf8 60%, #6366f1 100%);
          background-size: 200% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: shimmer 5s linear infinite;
        }
        .glass-card {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.07);
          backdrop-filter: blur(20px);
        }
        .input-dark {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08);
          color: #e2e8f0;
          transition: all 0.2s ease;
        }
        .input-dark::placeholder { color: rgba(148,163,184,0.4); }
        .input-dark:focus {
          background: rgba(99,102,241,0.06);
          border-color: rgba(99,102,241,0.5);
          box-shadow: 0 0 0 3px rgba(99,102,241,0.12), 0 0 20px rgba(99,102,241,0.06);
          outline: none;
        }
        .btn-login {
          background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
          box-shadow: 0 4px 24px rgba(99,102,241,0.3), inset 0 1px 0 rgba(255,255,255,0.1);
          transition: all 0.25s ease;
        }
        .btn-login:hover:not(:disabled) {
          background: linear-gradient(135deg, #4338ca 0%, #6d28d9 100%);
          box-shadow: 0 8px 32px rgba(99,102,241,0.45), inset 0 1px 0 rgba(255,255,255,0.15);
          transform: translateY(-1px);
        }
        .btn-login:active:not(:disabled) {
          transform: translateY(0);
          box-shadow: 0 2px 12px rgba(99,102,241,0.3);
        }
        .demo-btn:hover { background: rgba(255,255,255,0.04); }
        .ring-glow {
          animation: spin-slow 12s linear infinite;
        }
      `}</style>

      {/* ── LEFT PANEL ─────────────────────────────────────────────────── */}
      <div className="hidden lg:flex flex-col w-[52%] relative overflow-hidden"
        style={{ background: 'linear-gradient(160deg, #0c0c2a 0%, #0f0f35 40%, #0a1628 100%)' }}>

        {/* Particle network */}
        <ParticleCanvas />

        {/* Ambient glows */}
        <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)' }} />
        <div className="absolute bottom-[-15%] right-[-10%] w-[600px] h-[600px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.07) 0%, transparent 70%)' }} />

        <div className="relative z-10 flex flex-col h-full px-14 py-12">
          {/* Logo */}
          <div style={{ animation: mounted ? 'fadeLeft 0.7s ease both' : 'none' }}>
            <div className="flex items-center gap-3">
              <div className="relative" style={{ animation: mounted ? 'float 6s ease-in-out infinite' : 'none' }}>
                {/* Outer ring */}
                <div className="absolute inset-[-6px] rounded-2xl border border-indigo-500/20 ring-glow" />
                <div className="w-11 h-11 rounded-xl flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.3) 0%, rgba(139,92,246,0.2) 100%)', border: '1px solid rgba(99,102,241,0.3)', boxShadow: '0 0 20px rgba(99,102,241,0.2), inset 0 1px 0 rgba(255,255,255,0.1)' }}>
                  <Package size={20} className="text-indigo-300" />
                </div>
              </div>
              <div>
                <p className="font-bold text-white text-base leading-tight tracking-tight">ERP Distribution</p>
                <p className="text-slate-500 text-xs tracking-wide">Zen Multimedia Indonesia</p>
              </div>
            </div>
          </div>

          {/* Center content */}
          <div className="flex-1 flex flex-col justify-center">
            <div style={{ animation: mounted ? 'fadeLeft 0.7s ease 0.15s both' : 'none' }}>
              {/* Pill badge */}
              <div className="inline-flex items-center gap-2 mb-6">
                <div className="w-1.5 h-1.5 rounded-full bg-green-400" style={{ animation: 'pulse-soft 2s ease infinite' }} />
                <span className="text-xs font-medium text-slate-400 tracking-widest uppercase">
                  Platform Enterprise Aktif
                </span>
              </div>

              {/* Main headline */}
              <h1 className="text-[3.5rem] font-black leading-[1.05] tracking-tight mb-6">
                <span className="text-white block">Kelola</span>
                <span className="text-gradient block">Distribusi</span>
                <span className="text-white block">Lebih Cerdas</span>
              </h1>

              <p className="text-slate-400 text-base leading-relaxed max-w-sm" style={{ fontWeight: 400 }}>
                Sistem ERP terintegrasi — dari gudang, penjualan, logistik, hingga laporan keuangan
                <span className="text-indigo-400"> berbasis PSAK.</span>
              </p>
            </div>

            {/* Feature pills */}
            <div className="mt-10 flex flex-wrap gap-2"
              style={{ animation: mounted ? 'fadeLeft 0.7s ease 0.3s both' : 'none' }}>
              {['WMS & Inventory', 'Sales & Purchasing', 'Logistik & DO', 'Keuangan PSAK', 'BI & Laporan'].map((f, i) => (
                <span key={f} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    color: 'rgba(203,213,225,0.8)',
                    animationDelay: `${0.3 + i * 0.07}s`,
                  }}>
                  <span className="w-1 h-1 rounded-full"
                    style={{ background: ['#818cf8','#38bdf8','#34d399','#fb923c','#a78bfa'][i] }} />
                  {f}
                </span>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div style={{ animation: mounted ? 'fadeLeft 0.7s ease 0.45s both' : 'none' }}>
            {/* Separator */}
            <div className="w-full h-px mb-6"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.3), transparent)' }} />
            <div className="grid grid-cols-3 gap-4">
              {[
                { n: 81, suffix: '+', label: 'Model Data' },
                { n: 5, suffix: '', label: 'Pilar Modul' },
                { n: 7, suffix: '', label: 'Mata Uang' },
              ].map(({ n, suffix, label }) => (
                <div key={label}>
                  <p className="text-2xl font-black text-white leading-none">
                    {mounted ? <Counter to={n} suffix={suffix} /> : `0${suffix}`}
                  </p>
                  <p className="text-slate-500 text-xs mt-1 tracking-wide">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── RIGHT PANEL ────────────────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center relative overflow-hidden"
        style={{ background: '#07071a' }}>

        {/* Subtle radial glow behind card */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[600px] h-[600px] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 65%)' }} />
        </div>

        <div className="relative z-10 w-full max-w-[400px] px-6 py-8"
          style={{ animation: mounted ? 'fadeRight 0.7s ease 0.1s both' : 'none' }}>

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.3)' }}>
              <Package size={17} className="text-indigo-400" />
            </div>
            <div>
              <p className="text-white font-bold text-sm">ERP Distribution</p>
              <p className="text-slate-500 text-xs">Zen Multimedia Indonesia</p>
            </div>
          </div>

          {/* Form header */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-1.5 tracking-tight">Masuk ke Sistem</h2>
            <p className="text-slate-500 text-sm">Gunakan akun yang telah diberikan oleh administrator</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Username */}
            <div style={{ animation: mounted ? 'fadeUp 0.5s ease 0.25s both' : 'none' }}>
              <label className="block text-xs font-semibold text-slate-400 mb-2 tracking-wide uppercase">
                Username
              </label>
              <div className="relative">
                <input
                  type="text"
                  autoComplete="username"
                  placeholder="Masukkan username"
                  className="input-dark w-full px-4 py-3 rounded-xl text-sm"
                  style={{ fontFamily: 'inherit' }}
                  onFocus={() => setFocusedField('username')}
                  {...(() => { const r = register('username', { required: 'Username wajib diisi' }); return { ...r, onBlur: (e: React.FocusEvent<HTMLInputElement>) => { setFocusedField(null); r.onBlur(e); } }; })()}
                />
                {/* Filled indicator */}
                {watchedUser && (
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-indigo-400" />
                )}
              </div>
              {errors.username && (
                <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                  <span>⚠</span> {errors.username.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div style={{ animation: mounted ? 'fadeUp 0.5s ease 0.33s both' : 'none' }}>
              <label className="block text-xs font-semibold text-slate-400 mb-2 tracking-wide uppercase">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  className="input-dark w-full px-4 py-3 pr-11 rounded-xl text-sm"
                  style={{ fontFamily: 'inherit' }}
                  onFocus={() => setFocusedField('password')}
                  {...(() => { const r = register('password', { required: 'Password wajib diisi' }); return { ...r, onBlur: (e: React.FocusEvent<HTMLInputElement>) => { setFocusedField(null); r.onBlur(e); } }; })()}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400 transition-colors"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                  <span>⚠</span> {errors.password.message}
                </p>
              )}
            </div>

            {/* Submit button */}
            <div style={{ animation: mounted ? 'fadeUp 0.5s ease 0.41s both' : 'none' }}>
              <button
                type="submit"
                disabled={loading}
                className="btn-login w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl text-sm font-bold text-white mt-2 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
              >
                {loading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Memproses…</span>
                  </>
                ) : (
                  <>
                    <span>Masuk</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-6"
            style={{ animation: mounted ? 'fadeUp 0.5s ease 0.48s both' : 'none' }}>
            <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.06)' }} />
            <span className="text-xs text-slate-600 tracking-widest">AKUN DEMO</span>
            <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.06)' }} />
          </div>

          {/* Demo accounts */}
          <div className="glass-card rounded-2xl overflow-hidden"
            style={{ animation: mounted ? 'fadeUp 0.5s ease 0.55s both' : 'none' }}>
            <div className="px-4 py-2.5 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
              <p className="text-[10px] font-bold text-slate-600 tracking-[0.15em] uppercase">
                Password: <span className="text-indigo-500 font-mono">admin123</span>
              </p>
            </div>
            {DEMO_ACCOUNTS.map((acc, i) => (
              <button
                key={acc.username}
                onClick={() => { setValue('username', acc.username); setValue('password', 'admin123'); }}
                className="demo-btn w-full flex items-center gap-3 px-4 py-3 transition-colors text-left group border-b last:border-b-0"
                style={{
                  borderColor: 'rgba(255,255,255,0.04)',
                  animationDelay: `${0.55 + i * 0.06}s`,
                }}
              >
                {/* Avatar */}
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 transition-all group-hover:scale-105"
                  style={{ background: acc.color + '18', border: `1px solid ${acc.color}35` }}>
                  <span style={{ color: acc.color }}>{acc.username[0].toUpperCase()}</span>
                </div>
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-300 group-hover:text-white transition-colors leading-tight">
                    {acc.username}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">{acc.role}</p>
                </div>
                {/* Arrow */}
                <ArrowRight size={13}
                  className="text-slate-700 group-hover:text-slate-400 group-hover:translate-x-0.5 transition-all opacity-0 group-hover:opacity-100" />
              </button>
            ))}
          </div>

          {/* Footer */}
          <p className="text-center text-slate-700 text-[11px] mt-6 tracking-wide"
            style={{ animation: mounted ? 'fadeUp 0.5s ease 0.75s both' : 'none' }}>
            © 2026 PT Zen Multimedia Indonesia · ERP Distribution v1.0
          </p>
        </div>
      </div>
    </div>
  );
}
