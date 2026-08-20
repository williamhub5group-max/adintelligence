import React, { useState } from 'react';
import { Settings2, Check, X, RotateCcw } from 'lucide-react';
import { UserBenchmarks } from '../types';
import { DEFAULT_BENCHMARKS } from '../utils/diagnostics';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  benchmarks: UserBenchmarks;
  onSave: (newBenchmarks: UserBenchmarks) => void;
}

export default function SettingsModal({ isOpen, onClose, benchmarks, onSave }: SettingsModalProps) {
  const [form, setForm] = useState<UserBenchmarks>({ ...benchmarks });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    onClose();
  };

  const resetToDefaults = () => {
    setForm({ ...DEFAULT_BENCHMARKS });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#050811] border border-[#141b2d] rounded-2xl max-w-lg w-full p-6 space-y-6 shadow-2xl relative">
        
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#000000] border border-blue-500/20 text-blue-400 rounded-xl">
              <Settings2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white uppercase tracking-tight">Configurar Metas & Benchmarks</h3>
              <p className="text-xs text-zinc-400 font-medium">
                Ajuste os parâmetros de referência para o motor de decisão determinístico
              </p>
            </div>
          </div>
          
          <button 
            onClick={onClose}
            className="text-zinc-500 hover:text-white p-1 rounded-lg hover:bg-[#0a0f1d] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono">
            
            {/* Target CPL */}
            <div className="space-y-1">
              <label className="text-zinc-300 font-bold uppercase tracking-wider text-[10px] block">CPL Desejado (R$)</label>
              <input
                type="number"
                step="0.10"
                value={form.targetCpl}
                onChange={(e) => setForm({ ...form, targetCpl: parseFloat(e.target.value) || 0 })}
                className="w-full bg-[#000000] border border-[#141b2d] focus:border-blue-500 rounded-xl px-3 py-2 text-white font-bold outline-none"
              />
              <span className="text-[10px] text-zinc-500 font-sans block">Custo máximo por Lead</span>
            </div>

            {/* Target CPA */}
            <div className="space-y-1">
              <label className="text-zinc-300 font-bold uppercase tracking-wider text-[10px] block">CPA Desejado (R$)</label>
              <input
                type="number"
                step="1.00"
                value={form.targetCpa}
                onChange={(e) => setForm({ ...form, targetCpa: parseFloat(e.target.value) || 0 })}
                className="w-full bg-[#000000] border border-[#141b2d] focus:border-blue-500 rounded-xl px-3 py-2 text-white font-bold outline-none"
              />
              <span className="text-[10px] text-zinc-500 font-sans block">Custo máximo por Compra</span>
            </div>

            {/* Target CTR */}
            <div className="space-y-1">
              <label className="text-zinc-300 font-bold uppercase tracking-wider text-[10px] block">CTR Mínimo Meta (%)</label>
              <input
                type="number"
                step="0.10"
                value={form.targetCtr}
                onChange={(e) => setForm({ ...form, targetCtr: parseFloat(e.target.value) || 0 })}
                className="w-full bg-[#000000] border border-[#141b2d] focus:border-blue-500 rounded-xl px-3 py-2 text-white font-bold outline-none"
              />
              <span className="text-[10px] text-zinc-500 font-sans block">Taxa de cliques no link</span>
            </div>

            {/* Target CPC */}
            <div className="space-y-1">
              <label className="text-zinc-300 font-bold uppercase tracking-wider text-[10px] block">CPC Máximo Teto (R$)</label>
              <input
                type="number"
                step="0.10"
                value={form.targetCpc}
                onChange={(e) => setForm({ ...form, targetCpc: parseFloat(e.target.value) || 0 })}
                className="w-full bg-[#000000] border border-[#141b2d] focus:border-blue-500 rounded-xl px-3 py-2 text-white font-bold outline-none"
              />
              <span className="text-[10px] text-zinc-500 font-sans block">Custo máximo por clique</span>
            </div>

            {/* Target ROAS */}
            <div className="space-y-1">
              <label className="text-zinc-300 font-bold uppercase tracking-wider text-[10px] block">ROAS Mínimo Alvo (x)</label>
              <input
                type="number"
                step="0.10"
                value={form.targetRoas}
                onChange={(e) => setForm({ ...form, targetRoas: parseFloat(e.target.value) || 0 })}
                className="w-full bg-[#000000] border border-[#141b2d] focus:border-blue-500 rounded-xl px-3 py-2 text-white font-bold outline-none"
              />
              <span className="text-[10px] text-zinc-500 font-sans block">Retorno mínimo sobre investimento</span>
            </div>

            {/* Target CPM */}
            <div className="space-y-1">
              <label className="text-zinc-300 font-bold uppercase tracking-wider text-[10px] block">CPM Esperado (R$)</label>
              <input
                type="number"
                step="1.00"
                value={form.targetCpm}
                onChange={(e) => setForm({ ...form, targetCpm: parseFloat(e.target.value) || 0 })}
                className="w-full bg-[#000000] border border-[#141b2d] focus:border-blue-500 rounded-xl px-3 py-2 text-white font-bold outline-none"
              />
              <span className="text-[10px] text-zinc-500 font-sans block">Custo por 1.000 impressões</span>
            </div>

          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#141b2d]">
            <button
              type="button"
              onClick={resetToDefaults}
              className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white font-mono transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar Padrões</span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-[#000000] hover:bg-[#0a0f1d] border border-[#141b2d] text-zinc-300 rounded-xl text-xs font-bold cursor-pointer transition-colors"
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-extrabold cursor-pointer transition-colors shadow-lg shadow-blue-600/20"
              >
                <Check className="w-4 h-4" />
                <span>Salvar Alterações</span>
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
}

