import { useAuthStore } from '../../store/authStore';

/**
 * Render children hanya jika user punya izin (module, action).
 * Dipakai untuk menyembunyikan tombol aksi (Tambah/Edit/Hapus/Approve)
 * agar fungsi tiap role benar-benar berbeda di UI, bukan hanya di menu.
 */
export default function Can({ module, action = 'view', children }: { module: string; action?: string; children: React.ReactNode }) {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  if (!hasPermission(module, action)) return null;
  return <>{children}</>;
}

/** Hook praktis: const can = useCan(); can('products','create') */
export function useCan() {
  return useAuthStore((s) => s.hasPermission);
}
