import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { financeApi } from '../../api/client';
import { useCurrencyStore } from '../../store/currencyStore';
import DataTable from '../../components/ui/DataTable';
import { Plus, CheckCircle, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { useFieldArray, useForm } from 'react-hook-form';
import Can from '../../components/ui/Can';

const JOURNAL_TYPES = [
  { value: 'SALE', label: 'Penjualan' },
  { value: 'PURCHASE', label: 'Pembelian' },
  { value: 'RECEIPT', label: 'Penerimaan Kas' },
  { value: 'PAYMENT', label: 'Pembayaran' },
  { value: 'TRANSFER', label: 'Transfer' },
  { value: 'ADJUSTMENT', label: 'Penyesuaian' },
  { value: 'OPENING', label: 'Saldo Awal' },
  { value: 'CLOSING', label: 'Penutup' },
];

interface JournalLine { coaId: string; description: string; debitAmount: string; creditAmount: string; }
interface JournalForm { type: string; transactionDate: string; description: string; lines: JournalLine[]; }

export default function JournalEntryPage() {
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [expandedJournal, setExpandedJournal] = useState<string | null>(null);
  const qc = useQueryClient();
  const { format: fmt } = useCurrencyStore();

  const { register, handleSubmit, control, watch, reset, formState: { errors } } = useForm<JournalForm>({
    defaultValues: {
      type: 'ADJUSTMENT',
      transactionDate: new Date().toISOString().split('T')[0],
      description: '',
      lines: [
        { coaId: '', description: '', debitAmount: '', creditAmount: '' },
        { coaId: '', description: '', debitAmount: '', creditAmount: '' },
      ],
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'lines' });

  const { data, isLoading } = useQuery({
    queryKey: ['journals', page],
    queryFn: () => financeApi.getJournals({ page, limit: 20 }),
  });

  const coaQuery = useQuery({
    queryKey: ['coa-all'],
    queryFn: () => financeApi.getCOA({}),
    enabled: showModal,
  });
  const accounts: any[] = coaQuery.data?.data?.data || [];

  const createMutation = useMutation({
    mutationFn: (d: JournalForm) => financeApi.createJournal(d),
    onSuccess: () => {
      toast.success('Jurnal berhasil dibuat ✓');
      qc.invalidateQueries({ queryKey: ['journals'] });
      setShowModal(false);
      reset();
    },
  });

  const postMutation = useMutation({
    mutationFn: (id: string) => financeApi.postJournal(id),
    onSuccess: () => {
      toast.success('Jurnal diposting ✓');
      qc.invalidateQueries({ queryKey: ['journals'] });
    },
  });

  const journals: any[] = data?.data?.data?.data || [];
  const meta = data?.data?.data?.meta;
  const watchLines = watch('lines');
  const totalDebit = watchLines.reduce((s, l) => s + (parseFloat(l.debitAmount) || 0), 0);
  const totalCredit = watchLines.reduce((s, l) => s + (parseFloat(l.creditAmount) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01 && totalDebit > 0;

  const columns = [
    { key: 'journalNo', header: 'No. Jurnal', render: (r: any) => <span className="font-mono font-semibold text-primary-600 text-sm">{r.journalNo}</span> },
    { key: 'type', header: 'Tipe', render: (r: any) => <span className="badge badge-blue">{JOURNAL_TYPES.find(t => t.value === r.type)?.label || r.type}</span> },
    { key: 'transactionDate', header: 'Tanggal', render: (r: any) => format(new Date(r.transactionDate), 'dd MMM yyyy', { locale: idLocale }) },
    { key: 'description', header: 'Keterangan', render: (r: any) => <span className="text-sm text-gray-600 line-clamp-1">{r.description}</span> },
    { key: 'totalDebit', header: 'Debit', render: (r: any) => <span className="font-semibold text-blue-700">{fmt(r.totalDebit)}</span>, className: 'text-right' },
    { key: 'totalCredit', header: 'Kredit', render: (r: any) => <span className="font-semibold text-purple-700">{fmt(r.totalCredit)}</span>, className: 'text-right' },
    {
      key: 'isPosted', header: 'Status',
      render: (r: any) => r.isPosted
        ? <span className="badge badge-green">Posted</span>
        : <span className="badge badge-yellow">Draft</span>,
    },
    {
      key: 'actions', header: 'Aksi',
      render: (r: any) => (
        <div className="flex gap-1 items-center">
          <button
            className="p-1 rounded hover:bg-gray-100 text-gray-500"
            onClick={() => setExpandedJournal(expandedJournal === r.id ? null : r.id)}
            title="Detail"
          >
            {expandedJournal === r.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {!r.isPosted && (
            <button
              className="p-1.5 rounded hover:bg-green-50 text-green-600"
              title="Posting"
              onClick={() => postMutation.mutate(r.id)}
            >
              <CheckCircle size={14} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Jurnal Umum (General Journal)</h1>
          <p className="text-sm text-gray-500">Pencatatan transaksi double-entry bookkeeping</p>
        </div>
        <Can module="finance" action="create">
          <button className="btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={16} /> Buat Jurnal
          </button>
        </Can>
      </div>

      <div className="card p-0">
        <DataTable
          columns={columns}
          data={journals}
          loading={isLoading}
          meta={meta}
          onPageChange={setPage}
          emptyText="Belum ada jurnal"
          expandedRow={expandedJournal}
          renderExpanded={(r: any) => (
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Detail Baris Jurnal</p>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-gray-500 border-b">
                    <th className="text-left pb-1">Kode Akun</th>
                    <th className="text-left pb-1">Nama Akun</th>
                    <th className="text-left pb-1">Keterangan</th>
                    <th className="text-right pb-1">Debit</th>
                    <th className="text-right pb-1">Kredit</th>
                  </tr>
                </thead>
                <tbody>
                  {r.lines?.map((l: any, i: number) => (
                    <tr key={i} className="border-b border-gray-100">
                      <td className="py-1 font-mono text-xs text-gray-500">{l.coa?.code}</td>
                      <td className="py-1 font-medium">{l.coa?.name}</td>
                      <td className="py-1 text-gray-500 text-xs">{l.description || '-'}</td>
                      <td className="py-1 text-right text-blue-700">{l.debitAmount > 0 ? fmt(l.debitAmount) : '-'}</td>
                      <td className="py-1 text-right text-purple-700">{l.creditAmount > 0 ? fmt(l.creditAmount) : '-'}</td>
                    </tr>
                  ))}
                  <tr className="font-semibold border-t-2 border-gray-300">
                    <td colSpan={3} className="py-1 text-right text-xs text-gray-500 uppercase">Total</td>
                    <td className="py-1 text-right text-blue-700">{fmt(r.totalDebit)}</td>
                    <td className="py-1 text-right text-purple-700">{fmt(r.totalCredit)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        />
      </div>

      {/* Modal Buat Jurnal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 overflow-y-auto">
          <div className="min-h-screen flex items-start justify-center p-4 pt-10">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl">
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-lg font-bold text-gray-900">Buat Jurnal Baru</h2>
                <p className="text-sm text-gray-500 mt-1">Double-entry bookkeeping — Debit = Kredit</p>
              </div>
              <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="p-6 space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="form-label">Tipe Jurnal *</label>
                    <select className="form-select" {...register('type', { required: true })}>
                      {JOURNAL_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Tanggal Transaksi *</label>
                    <input type="date" className="form-input" {...register('transactionDate', { required: true })} />
                  </div>
                  <div className="col-span-1">
                    <label className="form-label">Keterangan *</label>
                    <input className="form-input" placeholder="Deskripsi transaksi" {...register('description', { required: true })} />
                  </div>
                </div>

                {/* Lines */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-gray-700">Baris Jurnal</p>
                    <button
                      type="button"
                      className="text-xs text-primary-600 hover:text-primary-800 font-medium"
                      onClick={() => append({ coaId: '', description: '', debitAmount: '', creditAmount: '' })}
                    >
                      + Tambah Baris
                    </button>
                  </div>
                  <div className="border border-gray-200 rounded-xl overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                        <tr>
                          <th className="py-2 px-3 text-left">Akun</th>
                          <th className="py-2 px-3 text-left">Keterangan</th>
                          <th className="py-2 px-3 text-right w-36">Debit</th>
                          <th className="py-2 px-3 text-right w-36">Kredit</th>
                          <th className="py-2 px-3 w-8" />
                        </tr>
                      </thead>
                      <tbody>
                        {fields.map((field, i) => (
                          <tr key={field.id} className="border-t border-gray-100">
                            <td className="py-1.5 px-3">
                              <select className="form-select text-xs py-1" {...register(`lines.${i}.coaId`, { required: true })}>
                                <option value="">Pilih akun...</option>
                                {accounts.map(a => (
                                  <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
                                ))}
                              </select>
                            </td>
                            <td className="py-1.5 px-3">
                              <input className="form-input text-xs py-1" placeholder="Keterangan baris" {...register(`lines.${i}.description`)} />
                            </td>
                            <td className="py-1.5 px-3">
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                className="form-input text-xs py-1 text-right"
                                placeholder="0"
                                {...register(`lines.${i}.debitAmount`)}
                              />
                            </td>
                            <td className="py-1.5 px-3">
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                className="form-input text-xs py-1 text-right"
                                placeholder="0"
                                {...register(`lines.${i}.creditAmount`)}
                              />
                            </td>
                            <td className="py-1.5 px-3">
                              {fields.length > 2 && (
                                <button type="button" onClick={() => remove(i)} className="p-1 text-red-400 hover:text-red-600">
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                        <tr className="bg-gray-50 border-t-2 border-gray-200 font-semibold">
                          <td colSpan={2} className="py-2 px-3 text-right text-xs text-gray-500 uppercase">Total</td>
                          <td className="py-2 px-3 text-right text-blue-700">{totalDebit.toLocaleString('id-ID')}</td>
                          <td className="py-2 px-3 text-right text-purple-700">{totalCredit.toLocaleString('id-ID')}</td>
                          <td />
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  {totalDebit > 0 && !isBalanced && (
                    <p className="text-xs text-red-500 mt-1.5">
                      ⚠️ Jurnal tidak balance! Selisih: {Math.abs(totalDebit - totalCredit).toLocaleString('id-ID')}
                    </p>
                  )}
                  {isBalanced && (
                    <p className="text-xs text-green-600 mt-1.5">✓ Jurnal balance</p>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
                  <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); reset(); }}>Batal</button>
                  <button type="submit" className="btn-primary" disabled={createMutation.isPending || !isBalanced}>
                    {createMutation.isPending ? 'Menyimpan...' : 'Simpan Jurnal'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
