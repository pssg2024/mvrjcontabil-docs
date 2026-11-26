import React, { useState } from 'react';
import { 
  X, 
  Printer, 
  Calendar, 
  Clock, 
  ShieldCheck, 
  FileText, 
  Calculator, 
  Users, 
  CheckCircle2, 
  AlertTriangle, 
  Info,
  Building2,
  DollarSign,
  Briefcase
} from 'lucide-react';

interface EscalaEC141ModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EscalaEC141Modal: React.FC<EscalaEC141ModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'ec141' | 'dsr' | 'banco' | 'dp'>('ec141');

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200 print:bg-white print:absolute print:inset-0 print:z-0">
      <div 
        className="bg-[#091124] w-full max-w-5xl h-full sm:h-[92vh] sm:rounded-3xl shadow-2xl border border-slate-800 overflow-hidden flex flex-col text-slate-100 print:border-0 print:shadow-none print:h-auto print:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header - Screen Only */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#070e1e] shrink-0 print:hidden">
          <div className="flex items-center space-x-3.5 flex-1 min-w-0 mr-4">
            <div className="p-2.5 bg-[#DFB76C]/15 border border-[#DFB76C]/30 text-[#DFB76C] rounded-xl shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base text-white tracking-tight truncate">
                  Guia Prático: Fim da Escala 6x1 & EC 141/2026
                </h3>
                <span className="bg-[#DFB76C]/20 text-[#DFB76C] text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#DFB76C]/40">
                  Novo
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate">
                Detalhes operacionais, transição para 40h/5x2, banco de horas e impactos no DP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handlePrint}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Imprimir / Salvar PDF"
            >
              <Printer className="w-4 h-4 text-[#DFB76C]" />
              <span className="hidden sm:inline">Imprimir Guia</span>
            </button>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINT ONLY HEADER */}
        <div className="hidden print:block w-full border-b-2 border-slate-900 pb-5 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-black text-[#0B1736] tracking-tight uppercase">
                MVRJ <span className="text-[#C59B4B]">CONTÁBIL</span>
              </h1>
              <p className="text-xs text-slate-600 font-semibold uppercase tracking-wide">
                Guia Técnico Oficial • Fim da Escala 6x1 (EC 141/2026) e Banco de Horas
              </p>
            </div>
          </div>
        </div>

        {/* Segmented Navigation Tabs */}
        <div className="px-6 pt-4 pb-2 bg-[#091124] border-b border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0 print:hidden">
          {[
            { id: 'ec141', label: '1. A Nova Escala 5x2 & EC 141', icon: Calendar },
            { id: 'dsr', label: '2. DSR, Feriados e Divisor', icon: Calculator },
            { id: 'banco', label: '3. Banco de Horas & eSocial', icon: Clock },
            { id: 'dp', label: '4. Plano de Ação para o DP', icon: Briefcase },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#DFB76C] text-slate-950 shadow-md'
                    : 'bg-[#0B1736] hover:bg-slate-800 text-slate-300 border border-slate-800'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-slate-950' : 'text-[#DFB76C]'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6 scrollbar-thin scrollbar-thumb-slate-700 print:overflow-visible">
          
          {/* TAB 1: EC 141 / ESCALA 5X2 */}
          {activeTab === 'ec141' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="bg-gradient-to-r from-blue-950/65 via-indigo-950/60 to-slate-900 border border-blue-900/50 rounded-2xl p-5 text-white shadow-lg space-y-3">
                <div className="flex items-center gap-2 text-[#DFB76C] text-xs font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Emenda Constitucional nº 141/2026</span>
                </div>
                <h2 className="text-lg sm:text-xl font-black tracking-tight">
                  O Fim da Escala 6x1 e a Consolidação do Modelo 5x2
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  A aprovação da PEC alterou o <strong className="text-white">art. 7º, inciso XIII, da Constituição Federal de 1988</strong>, estabelecendo novos limites de jornada e garantindo ao trabalhador <strong className="text-[#DFB76C]">dois repousos semanais remunerados (DSR)</strong>, sendo um deles preferencialmente aos domingos.
                </p>
              </div>

              {/* COMPARISON TABLE */}
              <div className="bg-[#0B1736] rounded-2xl border border-slate-800 overflow-hidden shadow-md">
                <div className="px-5 py-3.5 bg-[#070e1e] border-b border-slate-800 flex items-center justify-between">
                  <h3 className="font-bold text-xs sm:text-sm text-white flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#DFB76C]" />
                    <span>Comparativo Geral de Limites</span>
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 font-semibold text-[11px] uppercase tracking-wider bg-slate-900/50">
                        <th className="p-3.5">Parâmetro</th>
                        <th className="p-3.5 text-slate-400">Antes (Escala 6x1)</th>
                        <th className="p-3.5 text-[#DFB76C]">Com a EC 141/2026</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 font-medium text-slate-200">
                      <tr>
                        <td className="p-3.5 font-bold text-white">Jornada Diária Máxima</td>
                        <td className="p-3.5 text-slate-400">8 horas</td>
                        <td className="p-3.5 font-semibold text-[#DFB76C]">8 horas (ou até 8h24 na fase de 42h com CCT)</td>
                      </tr>
                      <tr>
                        <td className="p-3.5 font-bold text-white">Limite Semanal</td>
                        <td className="p-3.5 text-slate-400">44 horas</td>
                        <td className="p-3.5 font-bold text-emerald-400">40 horas (42h na transição com CCT/ACT)</td>
                      </tr>
                      <tr>
                        <td className="p-3.5 font-bold text-white">Jornada Mensal de Referência</td>
                        <td className="p-3.5 text-slate-400">220 horas</td>
                        <td className="p-3.5 font-bold text-emerald-400">200 horas (210h na transição)</td>
                      </tr>
                      <tr>
                        <td className="p-3.5 font-bold text-white">Repouso Semanal Remunerado</td>
                        <td className="p-3.5 text-slate-400">1 dia (geralmente domingo)</td>
                        <td className="p-3.5 font-bold text-[#DFB76C]">2 dias (um, preferencialmente, aos domingos)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* SALARY PROTECTION & SATURDAY 48 MINS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#0B1736] rounded-2xl border border-slate-800 p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>A Jornada Diminui, o Salário Não</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Conforme o <strong className="text-white">art. 7º, inciso VI, da CF/88</strong>, fica expressamente vedada a redução da remuneração nominal dos trabalhadores. A empresa reduz a carga semanal para 40h e mantém integralmente o salário nominal.
                  </p>
                </div>

                <div className="bg-[#0B1736] rounded-2xl border border-slate-800 p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Fim dos 48 Minutos no Sábado</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Muitas empresas combinavam 48 minutos a mais por dia de segunda a sexta para compensar o sábado e fechar 44h. Com o teto de 40h semanais, <strong className="text-white">esse acordo deixa de existir</strong>. O empregador deve desfazê-lo e atualizar o sistema de ponto.
                  </p>
                </div>
              </div>

              {/* TRANSITION SCHEDULE */}
              <div className="bg-[#0B1736] rounded-2xl border border-slate-800 p-5 space-y-4">
                <h3 className="font-bold text-sm text-white flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#DFB76C]" />
                  <span>Cronograma Escalonado de Transição</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-4 rounded-xl bg-[#070e1e] border border-slate-800 space-y-1.5">
                    <span className="text-[10px] font-bold text-[#DFB76C] uppercase tracking-wider">Fase 1 (Com CCT / ACT)</span>
                    <h4 className="font-bold text-xs text-white">Até 42 horas semanais</h4>
                    <p className="text-[11px] text-slate-400">
                      Vigora a partir de <strong className="text-slate-200">16 de dezembro de 2026</strong>, exigindo autorização coletiva (permite até 8h24 por dia). Válido até 16/12/2027.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#070e1e] border border-slate-800 space-y-1.5">
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Fase Final / Aplicação Direta</span>
                    <h4 className="font-bold text-xs text-white">40 horas semanais para todos</h4>
                    <p className="text-[11px] text-slate-400">
                      Obrigatório a partir de <strong className="text-slate-200">16 de dezembro de 2027</strong> (ou imediatamente a partir de 16/12/2026 para empresas <strong className="text-amber-300">sem CCT ou ACT</strong>).
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DSR, FERIADOS E DIVISOR */}
          {activeTab === 'dsr' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="bg-[#0B1736] rounded-2xl border border-slate-800 p-5 space-y-4">
                <div className="flex items-center gap-2 text-[#DFB76C] text-xs font-bold uppercase tracking-wider">
                  <Calculator className="w-4 h-4" />
                  <span>O Novo Divisor do Salário-Hora</span>
                </div>
                <h3 className="text-base font-bold text-white">
                  Impacto Financeiro e Custo Unitário da Hora Trabalhada
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Como o salário mensal permanece o mesmo (<strong className="text-white">art. 7º, VI, da CF/88</strong>) e a quantidade de horas mensais trabalhadas diminui para <strong className="text-[#DFB76C]">200 horas</strong>, o custo unitário da hora trabalhada aumenta.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div className="p-4 rounded-xl bg-[#070e1e] border border-slate-800 text-center space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Antigo (44h)</span>
                    <div className="text-lg font-black text-slate-300 font-mono">Divisor 220</div>
                    <p className="text-[11px] text-slate-500">Salário ÷ 220</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#070e1e] border border-slate-800 text-center space-y-1">
                    <span className="text-[10px] font-bold text-[#DFB76C] uppercase">Transição (42h)</span>
                    <div className="text-lg font-black text-[#DFB76C] font-mono">Divisor 210</div>
                    <p className="text-[11px] text-slate-400">Salário ÷ 210 (Com CCT)</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#070e1e] border border-slate-800 text-center space-y-1">
                    <span className="text-[10px] font-bold text-emerald-400 uppercase">Novo Padrão (40h)</span>
                    <div className="text-lg font-black text-emerald-400 font-mono">Divisor 200</div>
                    <p className="text-[11px] text-slate-400">Salário ÷ 200 (Súmula 431/TST)</p>
                  </div>
                </div>

                {/* PRACTICAL EXAMPLE R$ 2.200 */}
                <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-900/60 space-y-2">
                  <h4 className="font-bold text-xs text-white">Exemplo Prático (Salário de R$ 2.200,00):</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-[#070e1e] border border-slate-800">
                      <span className="text-slate-400 block">Divisor 220 (44h):</span>
                      <strong className="text-white font-mono">R$ 10,00/h</strong> (HE 50%: <span className="text-[#DFB76C]">R$ 15,00</span>)
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#070e1e] border border-slate-800">
                      <span className="text-slate-400 block">Divisor 210 (42h):</span>
                      <strong className="text-white font-mono">R$ 10,48/h</strong> (HE 50%: <span className="text-[#DFB76C]">R$ 15,71</span>)
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#070e1e] border border-slate-800">
                      <span className="text-slate-400 block">Divisor 200 (40h):</span>
                      <strong className="text-white font-mono">R$ 11,00/h</strong> (HE 50%: <span className="text-emerald-400">R$ 16,50</span>)
                    </div>
                  </div>
                </div>
              </div>

              {/* DSR E FERIADOS NA ESCALA 5X2 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#0B1736] rounded-2xl border border-slate-800 p-5 space-y-3">
                  <h4 className="font-bold text-xs text-white flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#DFB76C]" />
                    <span>O Feriado na Escala 5x2</span>
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Na escala 5x2, o feriado <strong className="text-white">não substitui automaticamente</strong> o repouso semanal remunerado (DSR).
                  </p>
                  <ul className="space-y-1.5 text-[11px] text-slate-300">
                    <li className="flex items-start gap-1.5">
                      <span className="text-[#DFB76C] font-bold">•</span>
                      <span><strong>Feriado em folga fixa:</strong> Não é necessário conceder outra folga.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-[#DFB76C] font-bold">•</span>
                      <span><strong>Feriado em dia normal:</strong> Mantêm-se os 2 repousos semanais, além do feriado livre.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-[#DFB76C] font-bold">•</span>
                      <span><strong>Trabalho no feriado:</strong> Pagamento em dobro ou concessão de folga compensatória.</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-[#0B1736] rounded-2xl border border-slate-800 p-5 space-y-3">
                  <h4 className="font-bold text-xs text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#DFB76C]" />
                    <span>Cálculo do DSR sobre Horas Extras</span>
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed font-mono bg-[#070e1e] p-2.5 rounded-xl border border-slate-800 text-[#DFB76C]">
                    DSR = (Valor Horas Extras ÷ Dias Úteis) × Dias Não Úteis
                  </p>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    <strong className="text-white">Exemplo (Novembro de 2026):</strong> 19 dias úteis e 11 dias não úteis (5 domingos + 2 feriados + 4 sábados). Com R$ 600,00 de HE no mês: <strong className="text-emerald-400">DSR = 600 ÷ 19 × 11 = R$ 347,37</strong>.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: BANCO DE HORAS E ESOCIAL */}
          {activeTab === 'banco' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="bg-[#0B1736] rounded-2xl border border-slate-800 p-5 space-y-4">
                <div className="flex items-center gap-2 text-[#DFB76C] text-xs font-bold uppercase tracking-wider">
                  <Clock className="w-4 h-4" />
                  <span>Validade e Prazos do Banco de Horas (Lei 13.467/2017)</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Com a nova sistemática, o prazo máximo para compensação das horas acumuladas depende da modalidade de acordo adotada:
                </p>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 font-semibold text-[11px] uppercase tracking-wider bg-slate-900/50">
                        <th className="p-3.5">Modalidade de Acordo</th>
                        <th className="p-3.5">Prazo Máximo para Compensação</th>
                        <th className="p-3.5">Base Legal (CLT)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 font-medium text-slate-200">
                      <tr>
                        <td className="p-3.5 font-bold text-white">Acordo individual tácito ou escrito</td>
                        <td className="p-3.5 text-amber-400 font-bold">Dentro do mesmo mês</td>
                        <td className="p-3.5 text-slate-400">Art. 59, § 6º</td>
                      </tr>
                      <tr>
                        <td className="p-3.5 font-bold text-white">Acordo individual escrito de banco de horas</td>
                        <td className="p-3.5 text-[#DFB76C] font-bold">Até 6 meses</td>
                        <td className="p-3.5 text-slate-400">Art. 59, § 5º</td>
                      </tr>
                      <tr>
                        <td className="p-3.5 font-bold text-white">Convenção ou Acordo Coletivo de Trabalho</td>
                        <td className="p-3.5 text-emerald-400 font-bold">Até 12 meses (1 ano)</td>
                        <td className="p-3.5 text-slate-400">Art. 59, § 2º</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-slate-400">
                  * Horas positivas não compensadas no prazo legal devem ser pagas como horas extras com adicional mínimo de 50%. <strong className="text-amber-300">Nota: A empresa NÃO pode lançar o segundo repouso no banco de horas.</strong>
                </p>
              </div>

              {/* ESOCIAL RUBRICS */}
              <div className="bg-[#0B1736] rounded-2xl border border-slate-800 p-5 space-y-3">
                <h4 className="font-bold text-xs text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#DFB76C]" />
                  <span>Rubricas do Banco de Horas no eSocial (Tabela 03)</span>
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  As movimentações são cadastradas no evento <strong className="text-white">S-1010 – Tabela de Rubricas</strong>:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-3 rounded-xl bg-[#070e1e] border border-slate-800">
                    <span className="font-mono text-[#DFB76C] font-bold">Código 1003:</span> Horas extraordinárias
                  </div>
                  <div className="p-3 rounded-xl bg-[#070e1e] border border-slate-800">
                    <span className="font-mono text-[#DFB76C] font-bold">Código 1004:</span> Pagamento de horas extras do banco de horas
                  </div>
                  <div className="p-3 rounded-xl bg-[#070e1e] border border-slate-800">
                    <span className="font-mono text-[#DFB76C] font-bold">Código 9950:</span> Horas creditadas no banco de horas
                  </div>
                  <div className="p-3 rounded-xl bg-[#070e1e] border border-slate-800">
                    <span className="font-mono text-[#DFB76C] font-bold">Código 9951:</span> Horas debitadas do banco de horas
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: PLANO DE AÇÃO DP */}
          {activeTab === 'dp' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="bg-[#0B1736] rounded-2xl border border-slate-800 p-5 space-y-4">
                <div className="flex items-center gap-2 text-[#DFB76C] text-xs font-bold uppercase tracking-wider">
                  <Briefcase className="w-4 h-4" />
                  <span>Roteiro de Atividades do Departamento Pessoal</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Para garantir conformidade e evitar passivos trabalhistas com a EC 141/2026, siga este plano de ação prático:
                </p>

                <div className="space-y-3">
                  {[
                    {
                      step: '1',
                      title: 'Mapeamento dos Contratos Vigentes',
                      desc: 'Identificar quais colaboradores estão no regime de 44 horas e organizá-los por setor e função.',
                    },
                    {
                      step: '2',
                      title: 'Formalização de Aditivos Contratuais',
                      desc: 'Formalizar aditivo ao contrato individual de trabalho registrando a nova jornada semanal (40h), sem nenhuma redução salarial.',
                    },
                    {
                      step: '3',
                      title: 'Atualização no eSocial (Evento S-2206)',
                      desc: 'Informar a alteração contratual de jornada e horário no evento S-2206. Na competência de dezembro, o controle já considera 200 horas mensais.',
                    },
                    {
                      step: '4',
                      title: 'Ajuste no Ponto Eletrônico e Folha',
                      desc: 'Atualizar os relógios de ponto (REP-C, REP-A e REP-P) e o sistema de folha com os novos divisores (200), jornadas diárias e tolerâncias de atraso.',
                    },
                    {
                      step: '5',
                      title: 'Comunicação e Treinamento dos Gestores',
                      desc: 'Capacitar os líderes sobre a proibição de excesso de jornada e a readequação das rotinas operacionais dentro dos novos limites.',
                    },
                  ].map((item) => (
                    <div key={item.step} className="p-3.5 rounded-xl bg-[#070e1e] border border-slate-800 flex items-start gap-3">
                      <div className="w-6 h-6 rounded-lg bg-[#DFB76C] text-slate-950 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {item.step}
                      </div>
                      <div className="space-y-0.5">
                        <h4 className="font-bold text-xs text-white">{item.title}</h4>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-[#070e1e] flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-400">
            MVRJ Contábil • Consultoria Trabalhista & DP
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-[#DFB76C] hover:brightness-105 text-slate-950 text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
          >
            Entendido, Fechar Guia
          </button>
        </div>
      </div>
    </div>
  );
};
