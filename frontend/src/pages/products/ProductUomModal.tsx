import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productApi, masterApi } from '../../api/client';
import { X, Plus, Trash2, Boxes, Check } from 'lucide-react';
import toast from 'react-hot-toast';

interface Props {
  product: { id: string; code: string; name: string; baseUoMId?: string };
  onClose: () => void;
}

/** Modal kelola satuan jual (ProductUom) per produk: tambah, ubah faktor, hapus. */
export default function ProductUomModal({ product, onClose }: Props) {
  const qc = useQueryClient();
  const [newUomId, setNewUomId] = useState('');
  const [newFactor, setNewFactor] = useState('');
  const [newBarcode, setNewBarcode] = useState('');
  // Edit state per baris
  const [editFactor, setEditFactor] = useState<Record<string, string>>({});

  const { data: detail, isLoading } = useQuery({
    queryKey: ['product-detail', product.id],
    queryFn: () => productApi.getById(product.id),
  });
  const { data: uomData } = useQuery({ queryKey: ['uoms'], queryFn: () => masterApi.getUoMs() });

  const prod = detail?.data?.data || detail?.data;
  const baseUoMId: string = prod?.baseUoMId || product.baseUoMId || '';
  const rows: any[] = prod?.ProductUom || [];
  const allUoms: any[] = uomData?.data?.data || uomData?.data || [];
  const baseUom = allUoms.find((u: any) => u.id === baseUoMId);

  // UoM yang belum dipakai & bukan satuan dasar
  const usedIds = new Set(rows.map((r) => r.uomId));
  const availableUoms = allUoms.filter((u: any) => u.id !== baseUoMId && !usedIds.has(u.id));

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['product-detail', product.id] });
    qc.invalidateQueries({ queryKey: ['products'] });
  };

  const addMut = useMutation({
    mutationFn: () => productApi.addUom(product.id, { uomId: newUomId, conversionFactor: Number(newFactor), barcode: newBarcode || undefined }),
    onSuccess: () => { toast.success('Satuan jual ditambahkan'); setNewUomId(''); setNewFactor(''); setNewBarcode(''); invalidate(); },
  });
  const updMut = useMutation({
    mutationFn: ({ rowId, data }: { rowId: string; data: object }) => productApi.updateUom(rowId, data),
    onSuccess: () => { toast.success('Satuan diperbarui'); invalidate(); },
  });
  const delMut = useMutation({
    mutationFn: (rowId: string) => productApi.deleteUom(rowId),
    onSuccess: () => { toast.success('Satuan dihapus'); invalidate(); },
  });

  const uomCode = (r: any) => r.units_of_measure_product_uom_uomIdTounits_of_measure?.code || '?';
  const uomName = (r: any) => r.units_of_measure_product_uom_uomIdTounits_of_measure?.name || '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center"><Boxes size={16} className="text-indigo-600" /></div>
            <div>
              <h3 className="font-bold text-gray-900">Satuan Jual</h3>
              <p className="text-xs text-gray-400 font-mono">{product.code} — {product.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400"><X size={18} /></button>
        </div>

        <div className="p-6 space-y-5">
          {/* Satuan dasar */}
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl p-3">
            <span className="badge badge-green">Satuan Dasar</span>
            <span className="font-semibold text-sm">{baseUom ? `${baseUom.code} — ${baseUom.name}` : '—'}</span>
            <span className="text-xs text-gray-400 ml-auto">faktor konversi = 1 (acuan stok)</span>
          </div>

          {/* Daftar satuan jual */}
          <div>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wide mb-2">Satuan Jual Tambahan</p>
            {isLoading ? <p className="text-sm text-gray-400 py-4 text-center">Memuat...</p> :
              rows.length === 0 ? <p className="text-sm text-gray-400 py-4 text-center bg-gray-50 rounded-xl">Belum ada satuan jual tambahan</p> :
              <div className="border rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-500 text-xs">
                    <tr>
                      <th className="text-left p-2.5">Satuan</th>
                      <th className="text-right p-2.5 w-44">1 satuan = ? {baseUom?.code || 'dasar'}</th>
                      <th className="text-center p-2.5 w-24">Aktif</th>
                      <th className="w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const fv = editFactor[r.id] ?? String(r.conversionFactor);
                      const changed = Number(fv) !== r.conversionFactor && Number(fv) > 0;
                      return (
                        <tr key={r.id} className="border-t">
                          <td className="p-2.5"><p className="font-semibold">{uomCode(r)}</p><p className="text-xs text-gray-400">{uomName(r)}</p></td>
                          <td className="p-2.5">
                            <div className="flex items-center gap-1.5 justify-end">
                              <input type="number" min={0} className="form-input text-right w-24"
                                value={fv} onChange={(e) => setEditFactor((s) => ({ ...s, [r.id]: e.target.value }))} />
                              {changed && (
                                <button title="Simpan faktor" className="p-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100"
                                  onClick={() => updMut.mutate({ rowId: r.id, data: { conversionFactor: Number(fv) } })}>
                                  <Check size={14} />
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="p-2.5 text-center">
                            <input type="checkbox" className="w-4 h-4 rounded accent-primary-600" checked={r.isActive}
                              onChange={(e) => updMut.mutate({ rowId: r.id, data: { isActive: e.target.checked } })} />
                          </td>
                          <td className="p-2.5 text-center">
                            <button className="text-red-500 hover:bg-red-50 p-1 rounded" title="Hapus"
                              onClick={() => { if (confirm(`Hapus satuan ${uomCode(r)}?`)) delMut.mutate(r.id); }}>
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>}
          </div>

          {/* Tambah satuan baru */}
          <div className="border-t pt-4">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wide mb-2">Tambah Satuan</p>
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex-1 min-w-[140px]">
                <label className="form-label">Satuan</label>
                <select className="form-select" value={newUomId} onChange={(e) => setNewUomId(e.target.value)}>
                  <option value="">— Pilih —</option>
                  {availableUoms.map((u: any) => <option key={u.id} value={u.id}>{u.code} — {u.name}</option>)}
                </select>
              </div>
              <div className="w-36">
                <label className="form-label">Faktor (= ? {baseUom?.code || 'dasar'})</label>
                <input type="number" min={0} className="form-input" placeholder="mis. 24" value={newFactor} onChange={(e) => setNewFactor(e.target.value)} />
              </div>
              <div className="w-40">
                <label className="form-label">Barcode (opsional)</label>
                <input className="form-input" value={newBarcode} onChange={(e) => setNewBarcode(e.target.value)} />
              </div>
              <button className="btn btn-primary flex items-center gap-1" disabled={addMut.isPending || !newUomId || !Number(newFactor)}
                onClick={() => addMut.mutate()}>
                <Plus size={14} /> Tambah
              </button>
            </div>
            {availableUoms.length === 0 && <p className="text-xs text-gray-400 mt-2">Semua satuan dari master sudah ditambahkan.</p>}
          </div>

          <p className="text-xs text-gray-400 bg-blue-50 border border-blue-100 p-3 rounded-lg">
            💡 Faktor konversi = jumlah satuan dasar per 1 satuan jual. Contoh: 1 DUS = 24 {baseUom?.code || 'PCS'} → isi <b>24</b>. Dipakai otomatis saat penerimaan/penjualan untuk mengkonversi ke stok satuan dasar.
          </p>
        </div>
      </div>
    </div>
  );
}
