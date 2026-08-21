import React, { useState } from 'react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend, 
  LineChart, 
  Line 
} from 'recharts';
import { EntityMetrics } from '../types';

interface ChartsSectionProps {
  campaigns: EntityMetrics[];
  creatives: EntityMetrics[];
}

export default function ChartsSection({ campaigns, creatives }: ChartsSectionProps) {
  const [activeChart, setActiveChart] = useState<'spend_leads' | 'ctr_cpl' | 'creatives'>('spend_leads');

  // Prepare Campaign Data for Chart
  const campaignChartData = campaigns.map(c => ({
    name: c.name.length > 20 ? c.name.slice(0, 20) + '...' : c.name,
    Investimento: c.spend,
    Leads: c.leads > 0 ? c.leads : c.results,
    CPL: c.cpl,
    CTR: c.ctr,
    CPC: c.cpc,
    ROAS: c.roas
  }));

  // Prepare Creative Data for Chart
  const creativeChartData = creatives.slice(0, 8).map(cr => ({
    name: cr.name.length > 18 ? cr.name.slice(0, 18) + '...' : cr.name,
    CTR: cr.ctr,
    CPL: cr.cpl,
    Score: cr.score,
    Investimento: cr.spend
  }));

  return (
    <div id="charts-section" className="bg-[#090d16] border border-[#151d2f] rounded-xl p-5 space-y-4">
      
      {/* Header Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#151d2f] pb-3">
        <div>
          <h3 className="text-sm font-bold text-white">Visualização de Performance</h3>
          <p className="text-xs text-zinc-400 mt-0.5 font-normal">
            Correlação entre investimento, tração de anúncios e custo por resultado
          </p>
        </div>

        <div className="flex items-center gap-1 bg-[#05070c] p-1 border border-[#182033] rounded-lg text-xs">
          <button
            onClick={() => setActiveChart('spend_leads')}
            className={`px-2.5 py-1 rounded transition-all cursor-pointer font-medium ${
              activeChart === 'spend_leads' ? 'bg-[#151d2f] text-white font-semibold' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Investimento x Leads
          </button>
          <button
            onClick={() => setActiveChart('ctr_cpl')}
            className={`px-2.5 py-1 rounded transition-all cursor-pointer font-medium ${
              activeChart === 'ctr_cpl' ? 'bg-[#151d2f] text-white font-semibold' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            CTR x CPL
          </button>
          <button
            onClick={() => setActiveChart('creatives')}
            className={`px-2.5 py-1 rounded transition-all cursor-pointer font-medium ${
              activeChart === 'creatives' ? 'bg-[#151d2f] text-white font-semibold' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Score de Criativos
          </button>
        </div>
      </div>

      {/* Chart Canvas Container */}
      <div className="w-full h-72 pt-2">
        <ResponsiveContainer width="100%" height="100%">
          {activeChart === 'spend_leads' ? (
            <BarChart data={campaignChartData} margin={{ top: 10, right: 10, left: -10, bottom: 25 }}>
              <CartesianGrid strokeDasharray="2 2" stroke="#151d2f" vertical={false} />
              <XAxis dataKey="name" stroke="#52525b" fontSize={10} interval={0} angle={-15} textAnchor="end" />
              <YAxis yAxisId="left" stroke="#71717a" fontSize={10} tickFormatter={(v) => `R$ ${v}`} />
              <YAxis yAxisId="right" orientation="right" stroke="#3b82f6" fontSize={10} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#090d16', borderColor: '#182033', borderRadius: '8px', fontSize: '11px', color: '#fff' }} 
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              <Bar yAxisId="left" dataKey="Investimento" fill="#475569" radius={[3, 3, 0, 0]} name="Investimento (R$)" />
              <Bar yAxisId="right" dataKey="Leads" fill="#3b82f6" radius={[3, 3, 0, 0]} name="Resultados / Leads" />
            </BarChart>
          ) : activeChart === 'ctr_cpl' ? (
            <LineChart data={campaignChartData} margin={{ top: 10, right: 10, left: -10, bottom: 25 }}>
              <CartesianGrid strokeDasharray="2 2" stroke="#151d2f" vertical={false} />
              <XAxis dataKey="name" stroke="#52525b" fontSize={10} interval={0} angle={-15} textAnchor="end" />
              <YAxis yAxisId="left" stroke="#3b82f6" fontSize={10} unit="%" />
              <YAxis yAxisId="right" orientation="right" stroke="#f43f5e" fontSize={10} unit="R$" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#090d16', borderColor: '#182033', borderRadius: '8px', fontSize: '11px', color: '#fff' }} 
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              <Line yAxisId="left" type="monotone" dataKey="CTR" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} name="CTR (%)" />
              <Line yAxisId="right" type="monotone" dataKey="CPL" stroke="#f43f5e" strokeWidth={2} dot={{ r: 3 }} name="CPL (R$)" />
            </LineChart>
          ) : (
            <BarChart data={creativeChartData} margin={{ top: 10, right: 10, left: -10, bottom: 25 }}>
              <CartesianGrid strokeDasharray="2 2" stroke="#151d2f" vertical={false} />
              <XAxis dataKey="name" stroke="#52525b" fontSize={10} interval={0} angle={-15} textAnchor="end" />
              <YAxis stroke="#71717a" fontSize={10} domain={[0, 100]} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#090d16', borderColor: '#182033', borderRadius: '8px', fontSize: '11px', color: '#fff' }} 
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              <Bar dataKey="Score" fill="#3b82f6" radius={[3, 3, 0, 0]} name="Score do Criativo (0-100)" />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

    </div>
  );
}


