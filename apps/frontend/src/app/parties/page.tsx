'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import Link from 'next/link'

const partyTypeColor: Record<string, string> = {
  CUSTOMER:     'text-blue-400 bg-blue-500/10',
  FAN:          'text-pink-400 bg-pink-500/10',
  ATHLETE:      'text-emerald-400 bg-emerald-500/10',
  ORGANIZATION: 'text-violet-400 bg-violet-500/10',
  STAFF:        'text-[#808085] bg-[#F4F7FC]',
  SPONSOR:      'text-yellow-400 bg-yellow-500/10',
  OPERATOR:     'text-[#7B5BF2] bg-[#7B5BF2]/10',
}

export default function PartiesPage() {
  const [parties, setParties]   = useState<any[]>([])
  const [loading, setLoading]   = useState(true)
  const [filter, setFilter]     = useState('')
  const [typeFilter, setTypeFilter] = useState('')

  useEffect(() => {
    api.parties.list(typeFilter || undefined)
      .then(p => { setParties(p); setLoading(false) })
  }, [typeFilter])

  const filtered = parties.filter(p =>
    !filter ||
    p.name.toLowerCase().includes(filter.toLowerCase()) ||
    (p.email ?? '').toLowerCase().includes(filter.toLowerCase()) ||
    (p.tax_id ?? '').includes(filter) ||
    (p.legal_name ?? '').toLowerCase().includes(filter.toLowerCase())
  )

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-[#2F2E2E]">Clientes y partes</h1>
          <p className="text-sm text-[#808085] mt-1">{parties.length} registrados</p>
        </div>
      </div>

      <div className="flex gap-3 mb-6">
        <input type="text" placeholder="Buscar por nombre, email, CUIT..."
          value={filter} onChange={e => setFilter(e.target.value)}
          className="flex-1 max-w-sm bg-white border border-[#D8E2F0] rounded-lg px-4 py-2 text-sm text-[#2F2E2E] placeholder-gray-600 focus:outline-none focus:border-gray-600" />
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
          className="bg-white border border-[#D8E2F0] rounded-lg px-3 py-2 text-sm text-[#808085] focus:outline-none">
          <option value="">Todos los tipos</option>
          {['CUSTOMER','FAN','ATHLETE','ORGANIZATION','STAFF','SPONSOR'].map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="text-[#A0A0A8] text-sm">Cargando...</div>
      ) : (
        <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#D8E2F0]">
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Nombre</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Tipo</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Contacto</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Fiscal</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((p: any) => (
                <tr key={p.id} className="border-b border-[#E2EAF4] hover:bg-[#F4F7FC]/50 transition-colors">
                  <td className="px-5 py-3">
                    <div className="text-sm text-[#4A4A50]">{p.name}</div>
                    {p.legal_name && <div className="text-xs text-[#A0A0A8]">{p.legal_name}</div>}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${partyTypeColor[p.party_type] ?? 'text-[#808085] bg-[#F4F7FC]'}`}>
                      {p.party_type}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="text-xs text-[#808085]">{p.email ?? '—'}</div>
                    <div className="text-xs text-[#A0A0A8]">{p.phone ?? ''}</div>
                  </td>
                  <td className="px-5 py-3">
                    {p.tax_id && <div className="text-xs font-mono text-[#808085]">{p.tax_id}</div>}
                    {p.tax_condition && <div className="text-xs text-[#A0A0A8]">{p.tax_condition}</div>}
                  </td>
                  <td className="px-5 py-3">
                    <Link href={`/parties/${p.id}`}
                      className="text-xs text-[#7B5BF2] hover:text-[#9B7BFF] transition-colors">
                      Ver →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && !loading && (
            <div className="text-center py-8 text-[#A0A0A8] text-sm">Sin resultados</div>
          )}
        </div>
      )}
    </div>
  )
}
