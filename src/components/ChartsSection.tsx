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
    name: c.name.length > 22 ? c.name.slice(0, 22) + '...' : c.name,
    Investimento: c.spend,
    Leads: c.leads,
    CPL: c.cpl,
    CTR: c.ctr,
    CPC: c.cpc,
    ROAS: c.roas
  }));

  // Prepare Creative Data for Chart
  const creativeChartData = creatives.slice(0, 8).map(cr => ({
    name: cr.name.length > 20 ? cr.name.slice(0, 20) + '...' : cr.name,
    CTR: cr.ctr,
    CPL: cr.cpl,
    Score: cr.score,
    Investimento: cr.spend
  }));

  return (
    <div id="charts-section" className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 space-y-6 shadow-sm">
      
      {/* Header Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#141b2d] pb-4">
        <div>
          <h3 className="text-base font-extrabold text-white uppercase tracking-tight">Visualizações & Performance</h3>
          <p className="text-xs text-zinc-400 mt-0.5 font-medium">
            Análise gráfica de distribuição financeira e eficiência por ativo
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-[#000000] p-1 border border-[#141b2d] rounded-xl text-xs font-semibold">
          <button
            onClick={() => setActiveChart('spend_leads')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeChart === 'spend_leads' ? 'bg-blue-600 text-white font-bold shadow-sm shadow-blue-600/20' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Investimento x Leads
          </button>
          <button
            onClick={() => setActiveChart('ctr_cpl')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeChart === 'ctr_cpl' ? 'bg-blue-600 text-white font-bold shadow-sm shadow-blue-600/20' : 'text-zinc-400 hover:text-white'
            }`}
          >
            CTR x CPL por Campanha
          </button>
          <button
            onClick={() => setActiveChart('creatives')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeChart === 'creatives' ? 'bg-blue-600 text-white font-bold shadow-sm shadow-blue-600/20' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Score de Criativos
          </button>
        </div>
      </div>

      {/* Chart Canvas Container */}
      <div className="w-full h-80 pt-2">
        <ResponsiveContainer width="100%" height="100%">
          {activeChart === 'spend_leads' ? (
            <BarChart data={campaignChartData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#121a2d" opacity={0.8} />
              <XAxis dataKey="name" stroke="#71717a" fontSize={11} interval={0} angle={-15} textAnchor="end" />
              <YAxis yAxisId="left" stroke="#a1a1aa" fontSize={11} />
              <YAxis yAxisId="right" orientation="right" stroke="#3b82f6" fontSize={11} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#000000', borderColor: '#1e2942', borderRadius: '12px', fontSize: '12px', color: '#fff' }} 
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Bar yAxisId="left" dataKey="Investimento" fill="#ffffff" radius={[4, 4, 0, 0]} name="Investimento (R$)" />
              <Bar yAxisId="right" dataKey="Leads" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Total de Leads" />
            </BarChart>
          ) : activeChart === 'ctr_cpl' ? (
            <LineChart data={campaignChartData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#121a2d" opacity={0.8} />
              <XAxis dataKey="name" stroke="#71717a" fontSize={11} interval={0} angle={-15} textAnchor="end" />
              <YAxis yAxisId="left" stroke="#60a5fa" fontSize={11} unit="%" />
              <YAxis yAxisId="right" orientation="right" stroke="#ef4444" fontSize={11} unit="R$" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#000000', borderColor: '#1e2942', borderRadius: '12px', fontSize: '12px', color: '#fff' }} 
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Line yAxisId="left" type="monotone" dataKey="CTR" stroke="#60a5fa" strokeWidth={2.5} dot={{ r: 4 }} name="CTR (%)" />
              <Line yAxisId="right" type="monotone" dataKey="CPL" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 4 }} name="CPL (R$)" />
            </LineChart>
          ) : (
            <BarChart data={creativeChartData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#121a2d" opacity={0.8} />
              <XAxis dataKey="name" stroke="#71717a" fontSize={11} interval={0} angle={-15} textAnchor="end" />
              <YAxis stroke="#ffffff" fontSize={11} domain={[0, 100]} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#000000', borderColor: '#1e2942', borderRadius: '12px', fontSize: '12px', color: '#fff' }} 
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Bar dataKey="Score" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Score do Criativo (0-100)" />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

    </div>
  );
}

