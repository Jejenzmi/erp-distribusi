import { AlertTriangle, CheckCircle, Info, X } from 'lucide-react';

type Variant = 'danger' | 'warning' | 'info' | 'success';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  variant?: Variant;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const variantConfig: Record<Variant, { icon: React.ReactNode; confirmClass: string; iconBg: string }> = {
  danger: {
    icon: <AlertTriangle size={24} className="text-red-500" />,
    confirmClass: 'bg-red-600 hover:bg-red-700 text-white',
    iconBg: 'bg-red-50',
  },
  warning: {
    icon: <AlertTriangle size={24} className="text-yellow-500" />,
    confirmClass: 'bg-yellow-500 hover:bg-yellow-600 text-white',
    iconBg: 'bg-yellow-50',
  },
  info: {
    icon: <Info size={24} className="text-blue-500" />,
    confirmClass: 'bg-blue-600 hover:bg-blue-700 text-white',
    iconBg: 'bg-blue-50',
  },
  success: {
    icon: <CheckCircle size={24} className="text-green-500" />,
    confirmClass: 'bg-green-600 hover:bg-green-700 text-white',
    iconBg: 'bg-green-50',
  },
};

export default function ConfirmDialog({
  open,
  title,
  message,
  variant = 'danger',
  confirmText = 'Ya, Lanjutkan',
  cancelText = 'Batal',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  const cfg = variantConfig[variant];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={!loading ? onCancel : undefined}
        style={{ animation: 'fadeIn 0.15s ease' }}
      />

      {/* Dialog */}
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
        style={{ animation: 'scaleIn 0.2s ease' }}
      >
        {/* Close button */}
        <button
          onClick={onCancel}
          disabled={loading}
          className="absolute top-4 right-4 p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <X size={16} />
        </button>

        <div className="p-6">
          {/* Icon */}
          <div className={`w-14 h-14 ${cfg.iconBg} rounded-2xl flex items-center justify-center mb-4`}>
            {cfg.icon}
          </div>

          {/* Content */}
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
          <p className="text-sm text-gray-500 leading-relaxed">{message}</p>
        </div>

        {/* Actions */}
        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50 ${cfg.confirmClass}`}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.37 0 0 5.37 0 12h4z" />
                </svg>
                Memproses...
              </span>
            ) : confirmText}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.92) translateY(8px) } to { opacity: 1; transform: scale(1) translateY(0) } }
      `}</style>
    </div>
  );
}
