import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

/**
 * Pemilih alamat berjenjang berbasis data wilayah Indonesia 2026
 * (Provinsi → Kabupaten/Kota → Kecamatan → Desa/Kelurahan).
 * Sumber: MohammadAboud/api-wilayah-indonesia-2026 via jsDelivr CDN.
 */
const BASE = 'https://cdn.jsdelivr.net/gh/MohammadAboud/api-wilayah-indonesia-2026@main/api';
const fetchJson = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error('Gagal memuat wilayah');
  return r.json();
};

export interface AddressValue {
  provinceName: string; regencyName: string; districtName: string; villageName: string;
  detail: string; postalCode: string; full: string;
}

interface Region { id: string; name: string }

export default function AddressPicker({ onChange }: { onChange: (v: AddressValue) => void }) {
  const [prov, setProv] = useState<Region | null>(null);
  const [reg, setReg] = useState<Region | null>(null);
  const [dist, setDist] = useState<Region | null>(null);
  const [vill, setVill] = useState<Region | null>(null);
  const [detail, setDetail] = useState('');
  const [postalCode, setPostalCode] = useState('');

  const provinces = useQuery({ queryKey: ['wil-prov'], queryFn: () => fetchJson(`${BASE}/provinces.json`), staleTime: Infinity });
  const regencies = useQuery({ queryKey: ['wil-reg', prov?.id], queryFn: () => fetchJson(`${BASE}/regencies/${prov!.id}.json`), enabled: !!prov, staleTime: Infinity });
  const districts = useQuery({ queryKey: ['wil-dist', reg?.id], queryFn: () => fetchJson(`${BASE}/districts/${reg!.id}.json`), enabled: !!reg, staleTime: Infinity });
  const villages = useQuery({ queryKey: ['wil-vill', dist?.id], queryFn: () => fetchJson(`${BASE}/villages/${dist!.id}.json`), enabled: !!dist, staleTime: Infinity });

  const emit = (next: Partial<{ prov: Region | null; reg: Region | null; dist: Region | null; vill: Region | null; detail: string; postalCode: string }>) => {
    const p = next.prov !== undefined ? next.prov : prov;
    const r = next.reg !== undefined ? next.reg : reg;
    const d = next.dist !== undefined ? next.dist : dist;
    const v = next.vill !== undefined ? next.vill : vill;
    const det = next.detail !== undefined ? next.detail : detail;
    const pc = next.postalCode !== undefined ? next.postalCode : postalCode;
    const parts = [det, v?.name, d?.name, r?.name, p?.name, pc].filter(Boolean);
    onChange({
      provinceName: p?.name || '', regencyName: r?.name || '', districtName: d?.name || '', villageName: v?.name || '',
      detail: det, postalCode: pc, full: parts.join(', '),
    });
  };

  const pick = (list: Region[] | undefined, id: string) => (list || []).find((x) => x.id === id) || null;

  const sel = 'form-select';
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">Provinsi</label>
          <select className={sel} value={prov?.id || ''} onChange={(e) => { const p = pick(provinces.data, e.target.value); setProv(p); setReg(null); setDist(null); setVill(null); emit({ prov: p, reg: null, dist: null, vill: null }); }}>
            <option value="">— pilih —</option>
            {(provinces.data || []).map((x: Region) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </div>
        <div>
          <label className="form-label">Kabupaten/Kota</label>
          <select className={sel} value={reg?.id || ''} disabled={!prov} onChange={(e) => { const r = pick(regencies.data, e.target.value); setReg(r); setDist(null); setVill(null); emit({ reg: r, dist: null, vill: null }); }}>
            <option value="">{prov ? (regencies.isLoading ? 'memuat...' : '— pilih —') : 'pilih provinsi dulu'}</option>
            {(regencies.data || []).map((x: Region) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </div>
        <div>
          <label className="form-label">Kecamatan</label>
          <select className={sel} value={dist?.id || ''} disabled={!reg} onChange={(e) => { const d = pick(districts.data, e.target.value); setDist(d); setVill(null); emit({ dist: d, vill: null }); }}>
            <option value="">{reg ? (districts.isLoading ? 'memuat...' : '— pilih —') : '—'}</option>
            {(districts.data || []).map((x: Region) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </div>
        <div>
          <label className="form-label">Desa/Kelurahan</label>
          <select className={sel} value={vill?.id || ''} disabled={!dist} onChange={(e) => { const v = pick(villages.data, e.target.value); setVill(v); emit({ vill: v }); }}>
            <option value="">{dist ? (villages.isLoading ? 'memuat...' : '— pilih —') : '—'}</option>
            {(villages.data || []).map((x: Region) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <label className="form-label">Detail Alamat (jalan, no., RT/RW)</label>
          <input className="form-input" value={detail} onChange={(e) => { setDetail(e.target.value); emit({ detail: e.target.value }); }} placeholder="Jl. ... No. ..." />
        </div>
        <div>
          <label className="form-label">Kode Pos</label>
          <input className="form-input" value={postalCode} onChange={(e) => { setPostalCode(e.target.value); emit({ postalCode: e.target.value }); }} />
        </div>
      </div>
    </div>
  );
}
