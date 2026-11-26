import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BellRing,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  Megaphone,
  Search,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { UserProfile } from '../types';
import { showToast } from '../lib/toast';
import {
  checkHasActiveTransitionNoticeInMural,
  CollaboratorTransitionRecord,
  CRITICAL_TRANSITION_MILESTONES,
  CriticalTransitionMilestone,
  EscalaAlertSettings,
  EscalaRegime,
  formatCountdownLabel,
  getDaysRemainingUntil,
  getEscalaAlertSettings,
  getPendingCriticalCollaborators,
  loadCollaboratorTransitions,
  publishTransitionNoticeToMural,
  saveCollaboratorTransitions,
  saveEscalaAlertSettings,
} from '../lib/escala5x2-service';
import { UserAvatar } from './UserAvatar';
import { ResizableTh, ResetTableColumnsButton, useResizableColumns, ColumnWidthSpec } from './ResizableTh';

interface Escala5x2AdminPanelProps {
  currentUser: UserProfile;
  profiles: UserProfile[];
  onMuralPublished?: () => void;
  onAuditLog?: (action: string, details: Record<string, any>) => void;
}

type ChartViewMode = 'jornada' | 'financeiro';
type OperationalTabMode = 'comparativo' | 'excecoes' | 'banco_esocial' | 'colaboradores';

const REGIME_LABELS: Record<EscalaRegime, string> = {
  '6x1_44h': '6x1 (44h sem.)',
  '5x2_42h_cct': '5x2 Transição (42h c/ CCT)',
  '5x2_40h': '5x2 Definitivo (40h)',
};

const formatBRL = (val: number) =>
  val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const Escala5x2AdminPanel: React.FC<Escala5x2AdminPanelProps> = ({
  currentUser,
  profiles,
  onMuralPublished,
}) => {
  const [chartView, setChartView] = useState<ChartViewMode>('jornada');
  const [operationalTab, setOperationalTab] = useState<OperationalTabMode>('comparativo');

  // Simulador financeiro interativo (valores iniciais idênticos ao PDF)
  const [baseSalaryInput, setBaseSalaryInput] = useState<string>('2200');
  const [overtimeTotalInput, setOvertimeTotalInput] = useState<string>('600');
  const [workingDaysInput, setWorkingDaysInput] = useState<string>('19');
  const [nonWorkingDaysInput, setNonWorkingDaysInput] = useState<string>('11');

  // Configurações de lembretes automáticos (toasts) e destaque no Mural Interno
  const [alertSettings, setAlertSettings] = useState<EscalaAlertSettings>(() => getEscalaAlertSettings());
  const [hasActiveMuralPost, setHasActiveMuralPost] = useState<boolean>(false);
  const [publishingMilestoneId, setPublishingMilestoneId] = useState<string | null>(null);

  // Rastreamento por colaborador
  const [transitions, setTransitions] = useState<Record<string, CollaboratorTransitionRecord>>(() =>
    loadCollaboratorTransitions(profiles)
  );
  const [collabSearch, setCollabSearch] = useState('');
  const [collabFilter, setCollabFilter] = useState<'all' | 'pending' | 'completed'>('all');

  // Colunas redimensionáveis persistidas via Zustand
  const compCols = useResizableColumns(
    'admin_escala5x2_comparativo',
    useMemo<ColumnWidthSpec[]>(
      () => [
        { id: 'criterio', defaultWidth: 225, minWidth: 140, maxWidth: 420 },
        { id: 'regime_6x1', defaultWidth: 225, minWidth: 140, maxWidth: 420 },
        { id: 'transicao_42h', defaultWidth: 255, minWidth: 150, maxWidth: 440 },
        { id: 'padrao_5x2', defaultWidth: 265, minWidth: 160, maxWidth: 480 },
      ],
      []
    )
  );

  const domCols = useResizableColumns(
    'admin_escala5x2_domingos',
    useMemo<ColumnWidthSpec[]>(
      () => [
        { id: 'grupo', defaultWidth: 230, minWidth: 140, maxWidth: 400 },
        { id: 'regra', defaultWidth: 340, minWidth: 180, maxWidth: 560 },
        { id: 'base_legal', defaultWidth: 210, minWidth: 130, maxWidth: 380 },
      ],
      []
    )
  );

  const setoresCols = useResizableColumns(
    'admin_escala5x2_setores',
    useMemo<ColumnWidthSpec[]>(
      () => [
        { id: 'setor', defaultWidth: 205, minWidth: 120, maxWidth: 340 },
        { id: 'estrategia', defaultWidth: 340, minWidth: 180, maxWidth: 580 },
      ],
      []
    )
  );

  const bancoCols = useResizableColumns(
    'admin_escala5x2_banco_horas',
    useMemo<ColumnWidthSpec[]>(
      () => [
        { id: 'modalidade', defaultWidth: 235, minWidth: 140, maxWidth: 400 },
        { id: 'prazo', defaultWidth: 140, minWidth: 100, maxWidth: 280 },
        { id: 'base_legal', defaultWidth: 145, minWidth: 100, maxWidth: 300 },
      ],
      []
    )
  );

  const collabCols = useResizableColumns(
    'admin_escala5x2_colaboradores',
    useMemo<ColumnWidthSpec[]>(
      () => [
        { id: 'colaborador', defaultWidth: 225, minWidth: 150, maxWidth: 420 },
        { id: 'regime', defaultWidth: 195, minWidth: 140, maxWidth: 320 },
        { id: 'data_critica', defaultWidth: 165, minWidth: 125, maxWidth: 260 },
        { id: 'cct_act', defaultWidth: 92, minWidth: 72, maxWidth: 180 },
        { id: 'aditivo', defaultWidth: 88, minWidth: 72, maxWidth: 180 },
        { id: 'esocial', defaultWidth: 118, minWidth: 84, maxWidth: 200 },
        { id: 'ponto_rep', defaultWidth: 100, minWidth: 78, maxWidth: 190 },
        { id: 'alerta', defaultWidth: 108, minWidth: 88, maxWidth: 220 },
      ],
      []
    )
  );

  useEffect(() => {
    setTransitions(loadCollaboratorTransitions(profiles));
  }, [profiles]);

  useEffect(() => {
    checkHasActiveTransitionNoticeInMural().then(setHasActiveMuralPost);
  }, []);

  const milestonesWithDays = useMemo(() => {
    return CRITICAL_TRANSITION_MILESTONES.map((m) => ({
      ...m,
      daysRemaining: getDaysRemainingUntil(m.date),
    }));
  }, []);

  const activeCollaborators = useMemo(
    () => profiles.filter((p) => p.status === 'active' || p.status === 'approved'),
    [profiles]
  );

  const pendingCollaborators = useMemo(
    () => getPendingCriticalCollaborators(profiles, transitions, alertSettings.alertThresholdDays),
    [profiles, transitions, alertSettings.alertThresholdDays]
  );

  // Disparo automático de lembretes (Toast) ao abrir a seção administrativa quando ativo
  useEffect(() => {
    if (!alertSettings.autoToastEnabled) return;
    const sessionKey = 'mvrj_admin_escala5x2_auto_toast_fired';
    try {
      if (sessionStorage.getItem(sessionKey)) return;
      sessionStorage.setItem(sessionKey, '1');
    } catch {}

    const imminent = milestonesWithDays.filter(
      (m) => m.daysRemaining >= -3 && m.daysRemaining <= alertSettings.alertThresholdDays
    );

    if (imminent.length > 0) {
      const next = imminent[0];
      showToast(
        `${next.shortTitle} (${formatCountdownLabel(next.daysRemaining)}). ${
          pendingCollaborators.length > 0
            ? `${pendingCollaborators.length} colaborador(es) aguardando adequação (Aditivo / S-2206 / Ponto).`
            : 'Verifique o cronograma e os parâmetros de folha (divisor 200).'
        }`,
        'warning',
        {
          title: 'Lembrete Automático · Transição Escala 5x2 (EC 141)',
          duration: 6200,
        }
      );
    }
  }, [alertSettings.autoToastEnabled, alertSettings.alertThresholdDays, milestonesWithDays, pendingCollaborators.length]);

  const handleToggleAutoToast = () => {
    const next = { ...alertSettings, autoToastEnabled: !alertSettings.autoToastEnabled };
    setAlertSettings(next);
    saveEscalaAlertSettings(next);
    showToast(
      next.autoToastEnabled
        ? 'Lembretes automáticos por toast ativados para datas críticas da escala 5x2.'
        : 'Lembretes automáticos por toast pausados.',
      next.autoToastEnabled ? 'success' : 'info'
    );
  };

  const handleToggleMuralHighlight = () => {
    const next = { ...alertSettings, muralHighlightEnabled: !alertSettings.muralHighlightEnabled };
    setAlertSettings(next);
    saveEscalaAlertSettings(next);
    showToast(
      next.muralHighlightEnabled
        ? 'Destaque visual das datas críticas ativado no Mural Interno de Avisos.'
        : 'Destaque visual automático removido do Mural Interno.',
      next.muralHighlightEnabled ? 'success' : 'info'
    );
  };

  const handleThresholdChange = (days: number) => {
    const next = { ...alertSettings, alertThresholdDays: days };
    setAlertSettings(next);
    saveEscalaAlertSettings(next);
  };

  const handleTriggerRemindersNow = () => {
    const imminent = milestonesWithDays.filter(
      (m) => m.daysRemaining >= -7 && m.daysRemaining <= alertSettings.alertThresholdDays
    );

    if (imminent.length === 0) {
      showToast(
        `Nenhum marco dentro dos próximos ${alertSettings.alertThresholdDays} dias. Próximo marco: ${milestonesWithDays[0]?.dateLabel}.`,
        'info',
        { title: 'Cronograma Escala 5x2' }
      );
      return;
    }

    imminent.slice(0, 2).forEach((m, idx) => {
      window.setTimeout(() => {
        showToast(
          `${m.title} — ${formatCountdownLabel(m.daysRemaining)}. ${m.scope}.`,
          m.daysRemaining <= 15 ? 'warning' : 'info',
          {
            title: `Alerta de Transição (${m.dateLabel})`,
            duration: 6000,
          }
        );
      }, idx * 350);
    });

    if (pendingCollaborators.length > 0) {
      window.setTimeout(() => {
        const names = pendingCollaborators
          .slice(0, 3)
          .map((c) => c.profile.full_name.split(' ')[0])
          .join(', ');
        const extra = pendingCollaborators.length > 3 ? ` +${pendingCollaborators.length - 3}` : '';
        showToast(
          `Colaboradores com transição crítica pendente (Aditivo / S-2206 / Ponto): ${names}${extra}.`,
          'warning',
          {
            title: `Pendências do DP (${pendingCollaborators.length})`,
            duration: 6500,
          }
        );
      }, 750);
    }
  };

  const handlePublishMilestoneToMural = async (milestone: CriticalTransitionMilestone) => {
    if (publishingMilestoneId) return;
    setPublishingMilestoneId(milestone.id);
    try {
      await publishTransitionNoticeToMural({
        authorName: currentUser.full_name || 'Administração / DP',
        milestone,
        pendingCount: pendingCollaborators.length,
      });
      setHasActiveMuralPost(true);
      onMuralPublished?.();
      showToast(
        `Comunicado "${milestone.shortTitle}" publicado com destaque no Mural Interno em tempo real.`,
        'success',
        { title: 'Mural Interno Atualizado' }
      );
    } catch (err: any) {
      showToast(err?.message || 'Erro ao publicar destaque no mural interno.', 'error');
    } finally {
      setPublishingMilestoneId(null);
    }
  };

  const updateCollaboratorRecord = (
    profileId: string,
    patch: Partial<CollaboratorTransitionRecord>
  ) => {
    setTransitions((prev) => {
      const current = prev[profileId] || {
        profileId,
        currentRegime: '6x1_44h' as EscalaRegime,
        targetRegime: '5x2_40h' as const,
        transitionDate: '2026-12-16',
        hasCctAct: false,
        aditivoAssinado: false,
        esocialS2206Enviado: false,
        pontoAjustado: false,
        updatedAt: new Date().toISOString(),
      };
      const updated = {
        ...prev,
        [profileId]: {
          ...current,
          ...patch,
          updatedAt: new Date().toISOString(),
        },
      };
      saveCollaboratorTransitions(updated);
      return updated;
    });
  };

  // Cálculos do simulador financeiro (Divisor 220 -> 210 -> 200 & DSR)
  const salaryNum = Math.max(0, Number(baseSalaryInput.replace(',', '.')) || 0);
  const hour220 = salaryNum / 220;
  const hour210 = salaryNum / 210;
  const hour200 = salaryNum / 200;
  const he220 = hour220 * 1.5;
  const he210 = hour210 * 1.5;
  const he200 = hour200 * 1.5;
  const maxHeChart = Math.max(he200, 1);

  const heTotalNum = Math.max(0, Number(overtimeTotalInput.replace(',', '.')) || 0);
  const workingDaysNum = Math.max(1, Number(workingDaysInput) || 19);
  const nonWorkingDaysNum = Math.max(0, Number(nonWorkingDaysInput) || 11);
  const computedDsr = (heTotalNum / workingDaysNum) * nonWorkingDaysNum;

  const filteredCollaborators = useMemo(() => {
    return activeCollaborators.filter((p) => {
      const rec = transitions[p.id];
      const isDone = rec
        ? rec.currentRegime !== '6x1_44h' && rec.aditivoAssinado && rec.esocialS2206Enviado && rec.pontoAjustado
        : false;
      if (collabFilter === 'pending' && isDone) return false;
      if (collabFilter === 'completed' && !isDone) return false;
      if (collabSearch.trim()) {
        const q = collabSearch.toLowerCase();
        return (
          p.full_name.toLowerCase().includes(q) ||
          p.sector.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeCollaborators, transitions, collabFilter, collabSearch]);

  const completedTransitionsCount = activeCollaborators.filter((p) => {
    const rec = transitions[p.id];
    return rec && rec.currentRegime !== '6x1_44h' && rec.aditivoAssinado && rec.esocialS2206Enviado && rec.pontoAjustado;
  }).length;

  return (
    <div className="space-y-6">
      {/* 1. CABEÇALHO EXECUTIVO E CONTROLES DE ALERTA / MURAL */}
      <div className="bg-[#091124] border border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-xs text-[#DFB76C] font-semibold">
            <Calendar className="w-4 h-4 shrink-0" />
            <span>Emenda Constitucional nº 141/2026</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-400">Transição 6x1 para 5x2</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
            Administração da Nova Escala 5x2 &amp; Cronograma de Transição
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Comparativo operacional e financeiro da redução de 44h para 40h semanais (divisor 200), monitoramento de datas críticas de transição e envio de destaques ao mural interno.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleTriggerRemindersNow}
            className="px-4 py-2 rounded-xl bg-[#0B1736] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-100 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <BellRing className="w-4 h-4 text-[#DFB76C]" />
            <span>Disparar Lembretes (Toast)</span>
          </button>

          <button
            type="button"
            disabled={publishingMilestoneId !== null}
            onClick={() => handlePublishMilestoneToMural(CRITICAL_TRANSITION_MILESTONES[1])}
            className="px-4 py-2 rounded-xl bg-[#DFB76C] hover:brightness-105 disabled:opacity-60 text-slate-950 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Megaphone className="w-4 h-4" />
            <span>{publishingMilestoneId ? 'Publicando...' : 'Destacar no Mural Interno'}</span>
          </button>
        </div>
      </div>

      {/* 2. KPI STRIP TABULAR (4 COLUNAS) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-[#091124] border border-slate-800">
          <span className="text-xs text-slate-400 font-medium block">Limite Semanal</span>
          <div className="mt-1 flex items-baseline gap-2">
            <strong className="text-xl font-bold font-mono tabular-nums text-white">44h → 40h</strong>
            <span className="text-xs font-mono tabular-nums text-[#DFB76C]">(-4h/sem)</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">42h na transição c/ CCT ou ACT</span>
        </div>

        <div className="p-4 rounded-xl bg-[#091124] border border-slate-800">
          <span className="text-xs text-slate-400 font-medium block">Divisor da Folha</span>
          <div className="mt-1 flex items-baseline gap-2">
            <strong className="text-xl font-bold font-mono tabular-nums text-white">220 → 200</strong>
            <span className="text-xs font-mono tabular-nums text-emerald-400">+10% hora</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Súmula 431/TST · Precedente 260</span>
        </div>

        <div className="p-4 rounded-xl bg-[#091124] border border-slate-800">
          <span className="text-xs text-slate-400 font-medium block">Repousos (DSR)</span>
          <div className="mt-1 flex items-baseline gap-2">
            <strong className="text-xl font-bold font-mono tabular-nums text-white">1 → 2 dias</strong>
            <span className="text-xs font-mono tabular-nums text-amber-400">Sem redução salarial</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">1 preferencialmente aos domingos</span>
        </div>

        <div className="p-4 rounded-xl bg-[#091124] border border-slate-800">
          <span className="text-xs text-slate-400 font-medium block">Equipes Adequadas</span>
          <div className="mt-1 flex items-baseline gap-2">
            <strong className="text-xl font-bold font-mono tabular-nums text-white">
              {completedTransitionsCount}/{activeCollaborators.length}
            </strong>
            <span className="text-xs font-mono tabular-nums text-rose-400">
              {pendingCollaborators.length} alerta(s)
            </span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Aditivo + S-2206 + Ponto REP</span>
        </div>
      </div>

      {/* 3. MONITORAMENTO DE DATAS CRÍTICAS, LEMBRETES AUTOMÁTICOS E MURAL INTERNO */}
      <div className="bg-[#091124] border border-slate-800 rounded-2xl p-5 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white">
              Datas Críticas de Transição &amp; Alertas Automáticos
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Prazos legais da EC 141/2026 monitorados em tempo real para o Departamento Pessoal e Mural Interno.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer select-none bg-[#0B1736] border border-slate-800 px-3 py-1.5 rounded-xl">
              <input
                type="checkbox"
                checked={alertSettings.autoToastEnabled}
                onChange={handleToggleAutoToast}
                className="accent-[#DFB76C] w-3.5 h-3.5 cursor-pointer"
              />
              <span>Lembretes automáticos (Toast)</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer select-none bg-[#0B1736] border border-slate-800 px-3 py-1.5 rounded-xl">
              <input
                type="checkbox"
                checked={alertSettings.muralHighlightEnabled}
                onChange={handleToggleMuralHighlight}
                className="accent-[#DFB76C] w-3.5 h-3.5 cursor-pointer"
              />
              <span>Destaque no Mural Interno</span>
            </label>

            <select
              value={alertSettings.alertThresholdDays}
              onChange={(e) => handleThresholdChange(Number(e.target.value))}
              aria-label="Janela de antecedência dos alertas"
              className="text-xs bg-[#0B1736] border border-slate-800 text-slate-200 rounded-xl px-3 py-1.5 outline-none focus:border-[#DFB76C] cursor-pointer"
            >
              <option value={15}>Alertar até 15 dias antes</option>
              <option value={30}>Alertar até 30 dias antes</option>
              <option value={45}>Alertar até 45 dias antes</option>
              <option value={60}>Alertar até 60 dias antes</option>
            </select>
          </div>
        </div>

        {/* Status do Mural Interno */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#0B1736] border border-slate-800 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <Megaphone className="w-4 h-4 text-[#DFB76C] shrink-0" />
            <div className="min-w-0">
              <span className="font-semibold text-white">
                {alertSettings.muralHighlightEnabled
                  ? 'Mural Interno exibindo destaque visual de transição 5x2'
                  : 'Destaque visual automático no Mural Interno está desativado'}
              </span>
              <span className="text-slate-400 mx-2">·</span>
              <span className={hasActiveMuralPost ? 'text-emerald-400 font-medium' : 'text-amber-400 font-medium'}>
                {hasActiveMuralPost
                  ? 'Comunicado oficial 5x2 publicado no mural'
                  : 'Sem comunicado 5x2 fixado via publicação'}
              </span>
            </div>
          </div>
          <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
            Janela de alerta: {alertSettings.alertThresholdDays} dias
          </span>
        </div>

        {/* Lista de Marcos Críticos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {milestonesWithDays.map((m) => {
            const isUrgent = m.daysRemaining <= 25;
            const isWithinThreshold = m.daysRemaining <= alertSettings.alertThresholdDays;
            const statusText = isUrgent ? 'Prazo Crítico' : isWithinThreshold ? 'Atenção' : 'Programado';
            const statusColor = isUrgent
              ? 'text-rose-400'
              : isWithinThreshold
              ? 'text-amber-400'
              : 'text-emerald-400';

            return (
              <div
                key={m.id}
                className={`p-4 rounded-xl border transition-colors flex flex-col justify-between gap-3 ${
                  isUrgent
                    ? 'bg-rose-950/15 border-rose-800/50'
                    : isWithinThreshold
                    ? 'bg-amber-950/15 border-amber-800/40'
                    : 'bg-[#070e1e] border-slate-800'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span className="font-bold text-white">{m.dateLabel}</span>
                      <span className="text-slate-500">·</span>
                      <span className={`font-semibold ${statusColor}`}>
                        {statusText} ({formatCountdownLabel(m.daysRemaining)})
                      </span>
                    </div>
                  </div>

                  <h4 className="text-sm font-bold text-white leading-snug">{m.title}</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">{m.description}</p>
                  <p className="text-[11px] text-slate-400">
                    {m.scope} · <span className="text-slate-300">{m.legalBasis}</span>
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() =>
                      showToast(`${m.title} — ${formatCountdownLabel(m.daysRemaining)}.`, isUrgent ? 'warning' : 'info', {
                        title: `Lembrete ${m.dateLabel}`,
                        duration: 5000,
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#0B1736] hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Gerar Toast
                  </button>
                  <button
                    type="button"
                    disabled={publishingMilestoneId === m.id}
                    onClick={() => handlePublishMilestoneToMural(m)}
                    className="px-3 py-1.5 rounded-lg bg-[#DFB76C]/15 hover:bg-[#DFB76C]/25 border border-[#DFB76C]/40 text-[11px] font-bold text-[#DFB76C] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                  >
                    <Send className="w-3 h-3" />
                    <span>{publishingMilestoneId === m.id ? 'Enviando...' : 'Publicar no Mural'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. GRÁFICO COMPARATIVO (6x1 vs 5x2) */}
      <div className="bg-[#091124] border border-slate-800 rounded-2xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="w-5 h-5 text-[#DFB76C] shrink-0" />
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">
                Gráfico Comparativo: Escala 6x1 vs Escala 5x2 (EC 141/2026)
              </h3>
              <p className="text-xs text-slate-400">
                Visualize a distribuição semanal de jornada/repousos, horários de saída e impacto financeiro no divisor.
              </p>
            </div>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-[#070e1e] border border-slate-800 self-start">
            <button
              type="button"
              onClick={() => setChartView('jornada')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                chartView === 'jornada' ? 'bg-[#DFB76C] text-slate-950 font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Jornada &amp; Horários
            </button>
            <button
              type="button"
              onClick={() => setChartView('financeiro')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                chartView === 'financeiro' ? 'bg-[#DFB76C] text-slate-950 font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Divisor &amp; Custo da Hora
            </button>
          </div>
        </div>

        {chartView === 'jornada' ? (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
            {/* Gráfico A: Distribuição Semanal 7 Dias (Seg–Dom) */}
            <div className="p-4 sm:p-5 rounded-xl bg-[#070e1e] border border-slate-800 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs sm:text-sm font-bold text-white">
                  Distribuição Semanal de Carga Horária e Repousos
                </h4>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">Seg a Dom</span>
              </div>

              <div className="space-y-4">
                {[
                  {
                    label: 'Antes · Escala 6x1 (44h)',
                    sub: '220h/mês · 6 dias trab. + 1 DSR',
                    totalHours: 44,
                    barColor: 'bg-slate-400',
                    days: ['7h20', '7h20', '7h20', '7h20', '7h20', '7h20', 'DSR'],
                  },
                  {
                    label: 'Transição c/ CCT/ACT · 5x2 (42h)',
                    sub: '210h/mês · 5 dias 8h24 + 2 DSR (até 16/12/27)',
                    totalHours: 42,
                    barColor: 'bg-[#DFB76C]',
                    days: ['8h24', '8h24', '8h24', '8h24', '8h24', 'DSR', 'DSR'],
                  },
                  {
                    label: 'Padrão EC 141 · Escala 5x2 (40h)',
                    sub: '200h/mês · 5 dias 8h00 + 2 DSR (obrigatório)',
                    totalHours: 40,
                    barColor: 'bg-emerald-500',
                    days: ['8h00', '8h00', '8h00', '8h00', '8h00', 'DSR', 'DSR'],
                  },
                ].map((row) => (
                  <div key={row.label} className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-bold text-white">{row.label}</span>
                      <span className="font-mono tabular-nums text-[11px] text-slate-400">{row.sub}</span>
                    </div>

                    {/* 7-day visual grid */}
                    <div className="grid grid-cols-7 gap-1.5">
                      {['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'].map((dayName, idx) => {
                        const cell = row.days[idx];
                        const isDsr = cell === 'DSR';
                        return (
                          <div
                            key={dayName}
                            className={`rounded-lg py-2 px-1 text-center border ${
                              isDsr
                                ? 'bg-emerald-950/35 border-emerald-700/50 text-emerald-300'
                                : 'bg-[#0B1736] border-slate-800 text-slate-100'
                            }`}
                          >
                            <span className="block text-[9px] text-slate-400 font-semibold">{dayName}</span>
                            <span className="block text-[11px] font-mono tabular-nums font-bold mt-0.5">
                              {cell}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Proportional width bar */}
                    <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${row.barColor}`}
                        style={{ width: `${(row.totalHours / 44) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Gráfico B: Quem entra às 7h (Página 8 do PDF) + Linha do Tempo SVG */}
            <div className="p-4 sm:p-5 rounded-xl bg-[#070e1e] border border-slate-800 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <h4 className="text-xs sm:text-sm font-bold text-white">
                  Simulação de Turno: Quem entra às 07h00 (1h de almoço)
                </h4>
                <p className="text-[11px] text-slate-400">
                  Comparativo direto do horário de saída e acréscimo diário permitido mediante CCT/ACT na transição.
                </p>
              </div>

              <svg
                viewBox="0 0 560 220"
                className="w-full h-auto"
                role="img"
                aria-label="Gráfico comparativo de horário de entrada às 7h e saída entre escalas 6x1 e 5x2"
              >
                {/* Grid lines 7h to 17h */}
                {[
                  { label: '07h', x: 110 },
                  { label: '09h', x: 194 },
                  { label: '11h', x: 278 },
                  { label: '13h', x: 362 },
                  { label: '15h', x: 446 },
                  { label: '17h', x: 530 },
                ].map((tick) => (
                  <g key={tick.label}>
                    <line
                      x1={tick.x}
                      y1={20}
                      x2={tick.x}
                      y2={182}
                      stroke="#1e293b"
                      strokeDasharray="3 3"
                      strokeWidth="1"
                    />
                    <text
                      x={tick.x}
                      y={202}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {tick.label}
                    </text>
                  </g>
                ))}

                {/* Row 1: 6x1 (6 dias) 7h -> 15h20 (1h almoço = 7h20 trab) */}
                <text x="6" y="50" fill="#cbd5e1" fontSize="11" fontWeight="700">
                  6x1 · 6 dias (44h)
                </text>
                <rect x="110" y="34" width="350" height="24" rx="6" fill="#94a3b8" opacity="0.88" />
                {/* Almoço 11h-12h */}
                <rect x="278" y="34" width="42" height="24" fill="#0f172a" opacity="0.65" />
                <text x="299" y="50" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="600">
                  Almoço
                </text>
                <text x="468" y="50" fill="#ffffff" fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="700">
                  15h20
                </text>

                {/* Row 2: 5x2 com acordo (42h) 7h -> 16h24 (+24 min/dia) */}
                <text x="6" y="106" fill="#DFB76C" fontSize="11" fontWeight="700">
                  5x2 c/ CCT (42h)
                </text>
                <rect x="110" y="90" width="395" height="24" rx="6" fill="#DFB76C" />
                <rect x="278" y="90" width="42" height="24" fill="#0f172a" opacity="0.55" />
                <text x="299" y="106" textAnchor="middle" fill="#f8fafc" fontSize="9" fontWeight="600">
                  Almoço
                </text>
                <text x="512" y="106" fill="#DFB76C" fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="700">
                  16h24
                </text>

                {/* Row 3: 5x2 sem acordo (40h) 7h -> 16h00 */}
                <text x="6" y="162" fill="#34d399" fontSize="11" fontWeight="700">
                  5x2 Padrão (40h)
                </text>
                <rect x="110" y="146" width="378" height="24" rx="6" fill="#10b981" />
                <rect x="278" y="146" width="42" height="24" fill="#0f172a" opacity="0.55" />
                <text x="299" y="162" textAnchor="middle" fill="#f8fafc" fontSize="9" fontWeight="600">
                  Almoço
                </text>
                <text x="495" y="162" fill="#34d399" fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="700">
                  16h00
                </text>
              </svg>

              <div className="p-3 rounded-lg bg-[#0B1736] border border-slate-800 text-[11px] text-slate-300 leading-relaxed">
                Com acordo coletivo (CCT/ACT), os +24 minutos diários para fechar 42h valem <strong className="text-white">somente até 16/12/2027</strong>. O antigo acordo de +48 min/dia para folgar sábado deixa de existir.
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
            {/* Simulador de Salário-Hora & Gráfico SVG de Barras */}
            <div className="p-4 sm:p-5 rounded-xl bg-[#070e1e] border border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-white">
                    Evolução do Salário-Hora &amp; Hora Extra 50% por Divisor
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Mesmo salário nominal com menos horas trabalhadas eleva o custo unitário da hora.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <label className="text-[11px] text-slate-400">Salário Base (R$):</label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={baseSalaryInput}
                    onChange={(e) => setBaseSalaryInput(e.target.value)}
                    className="w-28 px-2.5 py-1.5 rounded-lg bg-[#0B1736] border border-slate-700 text-xs font-mono tabular-nums text-white focus:border-[#DFB76C] outline-none"
                  />
                </div>
              </div>

              <div className="space-y-3.5 pt-2">
                {[
                  {
                    label: 'Divisor 220 (Escala 6x1 · 44h)',
                    hourVal: hour220,
                    heVal: he220,
                    color: 'bg-slate-400',
                    textColor: 'text-slate-200',
                  },
                  {
                    label: 'Divisor 210 (Transição c/ CCT · 42h)',
                    hourVal: hour210,
                    heVal: he210,
                    color: 'bg-[#DFB76C]',
                    textColor: 'text-[#DFB76C]',
                  },
                  {
                    label: 'Divisor 200 (Padrão 5x2 · 40h)',
                    hourVal: hour200,
                    heVal: he200,
                    color: 'bg-emerald-500',
                    textColor: 'text-emerald-400',
                  },
                ].map((item) => (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-white">{item.label}</span>
                      <span className={`font-mono tabular-nums font-bold ${item.textColor}`}>
                        Hora: {formatBRL(item.hourVal)} · HE 50%: {formatBRL(item.heVal)}
                      </span>
                    </div>
                    <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: `${Math.min(100, (item.heVal / maxHeChart) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                Impacto adicional: elevação reflete em <strong className="text-slate-200">adicional noturno</strong>, base do <strong className="text-slate-200">DSR</strong> e verbas rescisórias (saldo de salário, aviso prévio indenizado e horas extras pendentes com divisor 200).
              </div>
            </div>

            {/* Simulador de DSR na Escala 5x2 (Exemplo Novembro/2026) */}
            <div className="p-4 sm:p-5 rounded-xl bg-[#070e1e] border border-slate-800 space-y-4">
              <div className="space-y-1">
                <h4 className="text-xs sm:text-sm font-bold text-white">
                  Simulador de DSR sobre Horas Extras na Escala 5x2
                </h4>
                <p className="text-[11px] text-slate-400">
                  Padrão pré-carregado com o exemplo do PDF: Novembro de 2026 (5 domingos + 2 feriados + 4 sábados = 11 dias não úteis e 19 úteis).
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Horas Extras (R$)</label>
                  <input
                    type="number"
                    min="0"
                    value={overtimeTotalInput}
                    onChange={(e) => setOvertimeTotalInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1736] border border-slate-700 text-xs font-mono tabular-nums text-white focus:border-[#DFB76C] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Dias Úteis</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={workingDaysInput}
                    onChange={(e) => setWorkingDaysInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1736] border border-slate-700 text-xs font-mono tabular-nums text-white focus:border-[#DFB76C] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Dias Não Úteis</label>
                  <input
                    type="number"
                    min="0"
                    max="31"
                    value={nonWorkingDaysInput}
                    onChange={(e) => setNonWorkingDaysInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1736] border border-slate-700 text-xs font-mono tabular-nums text-white focus:border-[#DFB76C] outline-none"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0B1736] border border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] text-slate-400 block">
                    Fórmula: (HE ÷ Dias Úteis) × Dias Não Úteis
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-300 mt-0.5 block">
                    {formatBRL(heTotalNum)} ÷ {workingDaysNum} × {nonWorkingDaysNum}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-400 block">DSR Devido</span>
                  <strong className="text-xl font-black font-mono tabular-nums text-emerald-400">
                    {formatBRL(computedDsr)}
                  </strong>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-rose-950/20 border border-rose-800/40 text-[11px] text-rose-200 leading-relaxed">
                <strong className="text-white">Desconto por falta injustificada (Art. 6º, Lei 605/49):</strong> Com dois DSRs na semana, o empregado que faltar sem justificativa perde o dia da falta + os <strong className="text-white">2 repousos semanais</strong> (ex: faltou na terça, perde terça, sábado e domingo — podendo chegar a 4 dias em semanas com feriado).
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 5. TABELAS OPERACIONAIS COMPLETAS (DADOS DOS DOIS PDFs + CONTROLE DE COLABORADORES) */}
      <div className="bg-[#091124] border border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 bg-[#070e1e] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white">
              Matriz Operacional da Transição 6x1 → 5x2
            </h3>
            <p className="text-xs text-slate-400">
              Detalhamento completo das normas, exceções, banco de horas/eSocial e situação individual da equipe.
            </p>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'comparativo', label: 'Comparativo 6x1 vs 5x2' },
              { id: 'excecoes', label: 'Exceções & Setores' },
              { id: 'banco_esocial', label: 'Banco de Horas & eSocial' },
              { id: 'colaboradores', label: `Colaboradores (${activeCollaborators.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setOperationalTab(t.id as OperationalTabMode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  operationalTab === t.id
                    ? 'bg-[#DFB76C] text-slate-950 font-bold'
                    : 'bg-[#0B1736] text-slate-300 hover:text-white border border-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {operationalTab === 'comparativo' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">
                    Arraste a divisória entre os cabeçalhos para ajustar a largura das colunas.
                  </span>
                  <ResetTableColumnsButton visible={compCols.hasCustomWidths} onReset={compCols.resetAll} />
                </div>
                <div className="overflow-x-auto">
                  <table
                    className="w-full text-left text-xs border-collapse"
                    style={{ tableLayout: 'fixed', minWidth: `${compCols.totalWidth}px` }}
                  >
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 font-semibold text-[11px] uppercase tracking-wider bg-[#070e1e]">
                        <ResizableTh
                          colId="criterio"
                          widthPx={compCols.getColWidth('criterio')}
                          isResizing={compCols.activeDragCol === 'criterio'}
                          hasExplicitWidth={compCols.hasExplicitWidth('criterio')}
                          onResizeStart={compCols.startResize}
                          onResetColumn={compCols.resetColumn}
                          onNudgeColumn={compCols.nudgeColumnWidth}
                          className="p-3"
                        >
                          Critério Operacional
                        </ResizableTh>
                        <ResizableTh
                          colId="regime_6x1"
                          widthPx={compCols.getColWidth('regime_6x1')}
                          isResizing={compCols.activeDragCol === 'regime_6x1'}
                          hasExplicitWidth={compCols.hasExplicitWidth('regime_6x1')}
                          onResizeStart={compCols.startResize}
                          onResetColumn={compCols.resetColumn}
                          onNudgeColumn={compCols.nudgeColumnWidth}
                          className="p-3"
                        >
                          Antes (Regime 6x1)
                        </ResizableTh>
                        <ResizableTh
                          colId="transicao_42h"
                          widthPx={compCols.getColWidth('transicao_42h')}
                          isResizing={compCols.activeDragCol === 'transicao_42h'}
                          hasExplicitWidth={compCols.hasExplicitWidth('transicao_42h')}
                          onResizeStart={compCols.startResize}
                          onResetColumn={compCols.resetColumn}
                          onNudgeColumn={compCols.nudgeColumnWidth}
                          className="p-3"
                        >
                          Transição c/ CCT/ACT (16/12/26 a 16/12/27)
                        </ResizableTh>
                        <ResizableTh
                          colId="padrao_5x2"
                          widthPx={compCols.getColWidth('padrao_5x2')}
                          isResizing={compCols.activeDragCol === 'padrao_5x2'}
                          isLastColumn
                          hasExplicitWidth={compCols.hasExplicitWidth('padrao_5x2')}
                          onResizeStart={compCols.startResize}
                          onResetColumn={compCols.resetColumn}
                          onNudgeColumn={compCols.nudgeColumnWidth}
                          className="p-3 text-emerald-400"
                        >
                          Novo Padrão 5x2 (EC 141/2026)
                        </ResizableTh>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-slate-200">
                      <tr>
                        <td className="p-3 font-bold text-white break-words">Jornada Diária Máxima</td>
                        <td className="p-3 font-mono tabular-nums text-slate-400 break-words">8 horas (ou 7h20 em 6 dias)</td>
                        <td className="p-3 font-mono tabular-nums text-[#DFB76C] break-words">Até 8h24 (+24 min/dia em 5 dias)</td>
                        <td className="p-3 font-mono tabular-nums text-emerald-400 font-semibold break-words">8 horas (5 dias/semana)</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-bold text-white break-words">Limite Semanal</td>
                        <td className="p-3 font-mono tabular-nums text-slate-400 break-words">44 horas</td>
                        <td className="p-3 font-mono tabular-nums text-[#DFB76C] break-words">42 horas (exige CCT ou ACT)</td>
                        <td className="p-3 font-mono tabular-nums text-emerald-400 font-semibold break-words">40 horas (direto s/ CCT/ACT)</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-bold text-white break-words">Referência Mensal / Divisor</td>
                        <td className="p-3 font-mono tabular-nums text-slate-400 break-words">220 horas</td>
                        <td className="p-3 font-mono tabular-nums text-[#DFB76C] break-words">210 horas</td>
                        <td className="p-3 font-mono tabular-nums text-emerald-400 font-semibold break-words">200 horas (Súmula 431/TST)</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-bold text-white break-words">Repouso Semanal (DSR)</td>
                        <td className="p-3 text-slate-400 break-words">1 dia (preferencialmente domingo)</td>
                        <td className="p-3 text-[#DFB76C] break-words">2 dias por semana</td>
                        <td className="p-3 text-emerald-400 font-semibold break-words">2 dias (1 preferencialmente domingo)</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-bold text-white break-words">Compensação 48 min/dia (Sábado)</td>
                        <td className="p-3 text-slate-400 break-words">Prática comum seg–sex para fechar 44h</td>
                        <td className="p-3 text-amber-300 break-words">Substituído por teto de 42h c/ acordo</td>
                        <td className="p-3 text-rose-300 font-semibold break-words">Extinto (desfazer acordo na folha)</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-bold text-white break-words">Remuneração Nominal</td>
                        <td className="p-3 text-slate-400 break-words">Salário integral</td>
                        <td className="p-3 text-slate-200 break-words">Irredutibilidade (Art. 7º, VI CF/88)</td>
                        <td className="p-3 text-emerald-400 font-semibold break-words">100% mantida (hora unitária sobe)</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-bold text-white break-words">Tolerância de Ponto</td>
                        <td className="p-3 font-mono tabular-nums text-slate-400 break-words">10 min diários (Art. 58, § 1º CLT)</td>
                        <td className="p-3 font-mono tabular-nums text-slate-200 break-words">10 min diários mantidos</td>
                        <td className="p-3 font-mono tabular-nums text-slate-200 break-words">10 min diários (REP-C / REP-A / REP-P)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Preservação de regras de trabalho aos domingos */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-white">
                    Regras Preservadas para Trabalho aos Domingos na Nova Escala 5x2
                  </h4>
                  <ResetTableColumnsButton visible={domCols.hasCustomWidths} onReset={domCols.resetAll} />
                </div>
                <div className="overflow-x-auto">
                  <table
                    className="w-full text-left text-xs border-collapse"
                    style={{ tableLayout: 'fixed', minWidth: `${domCols.totalWidth}px` }}
                  >
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase bg-[#070e1e]">
                        <ResizableTh
                          colId="grupo"
                          widthPx={domCols.getColWidth('grupo')}
                          isResizing={domCols.activeDragCol === 'grupo'}
                          hasExplicitWidth={domCols.hasExplicitWidth('grupo')}
                          onResizeStart={domCols.startResize}
                          onResetColumn={domCols.resetColumn}
                          onNudgeColumn={domCols.nudgeColumnWidth}
                          className="p-3"
                        >
                          Grupo de Trabalhadores
                        </ResizableTh>
                        <ResizableTh
                          colId="regra"
                          widthPx={domCols.getColWidth('regra')}
                          isResizing={domCols.activeDragCol === 'regra'}
                          hasExplicitWidth={domCols.hasExplicitWidth('regra')}
                          onResizeStart={domCols.startResize}
                          onResetColumn={domCols.resetColumn}
                          onNudgeColumn={domCols.nudgeColumnWidth}
                          className="p-3"
                        >
                          Regra Obrigatória de Folga Dominical
                        </ResizableTh>
                        <ResizableTh
                          colId="base_legal"
                          widthPx={domCols.getColWidth('base_legal')}
                          isResizing={domCols.activeDragCol === 'base_legal'}
                          isLastColumn
                          hasExplicitWidth={domCols.hasExplicitWidth('base_legal')}
                          onResizeStart={domCols.startResize}
                          onResetColumn={domCols.resetColumn}
                          onNudgeColumn={domCols.nudgeColumnWidth}
                          className="p-3"
                        >
                          Base Legal
                        </ResizableTh>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-slate-200">
                      <tr>
                        <td className="p-3 font-semibold text-white break-words">Mulheres (todas as atividades)</td>
                        <td className="p-3 break-words">Não podem trabalhar 2 domingos seguidos (escala 1x1)</td>
                        <td className="p-3 font-mono text-slate-400 break-words">Art. 386 da CLT</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-white break-words">Homens (comércio)</td>
                        <td className="p-3 break-words">Não podem trabalhar 3 domingos seguidos</td>
                        <td className="p-3 font-mono text-slate-400 break-words">Lei 10.101/2000, art. 6º</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-white break-words">Homens (telemarketing e radialistas)</td>
                        <td className="p-3 break-words">Ao menos 1 domingo de repouso por mês</td>
                        <td className="p-3 font-mono text-slate-400 break-words">NR 17, Anexo II / Lei 6.615/78</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-white break-words">Homens (demais atividades)</td>
                        <td className="p-3 break-words">Não podem trabalhar 7 domingos seguidos</td>
                        <td className="p-3 font-mono text-slate-400 break-words">Portaria 671/2021, art. 58</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {operationalTab === 'excecoes' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Dimensionamento por setor */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-white">
                    Dimensionamento de Equipes por Setor (Cobertura da Lacuna de 8h/sem)
                  </h4>
                  <ResetTableColumnsButton visible={setoresCols.hasCustomWidths} onReset={setoresCols.resetAll} />
                </div>
                <div className="overflow-x-auto border border-slate-800 rounded-xl">
                  <table
                    className="w-full text-left text-xs border-collapse"
                    style={{ tableLayout: 'fixed', minWidth: `${setoresCols.totalWidth}px` }}
                  >
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase bg-[#070e1e]">
                        <ResizableTh
                          colId="setor"
                          widthPx={setoresCols.getColWidth('setor')}
                          isResizing={setoresCols.activeDragCol === 'setor'}
                          hasExplicitWidth={setoresCols.hasExplicitWidth('setor')}
                          onResizeStart={setoresCols.startResize}
                          onResetColumn={setoresCols.resetColumn}
                          onNudgeColumn={setoresCols.nudgeColumnWidth}
                          className="p-3"
                        >
                          Setor
                        </ResizableTh>
                        <ResizableTh
                          colId="estrategia"
                          widthPx={setoresCols.getColWidth('estrategia')}
                          isResizing={setoresCols.activeDragCol === 'estrategia'}
                          isLastColumn
                          hasExplicitWidth={setoresCols.hasExplicitWidth('estrategia')}
                          onResizeStart={setoresCols.startResize}
                          onResetColumn={setoresCols.resetColumn}
                          onNudgeColumn={setoresCols.nudgeColumnWidth}
                          className="p-3"
                        >
                          Estratégia Operacional Recomendada
                        </ResizableTh>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-slate-300">
                      <tr>
                        <td className="p-3 font-bold text-white break-words">Comércio (varejo/mercados)</td>
                        <td className="p-3 break-words">Turnos defasados (escalonados) e equipes part-time nos horários de pico (11h–15h e 18h–21h).</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-bold text-white break-words">Saúde (hospitais/clínicas)</td>
                        <td className="p-3 break-words">Escala rotativa 5x2 com equipes de cobertura de fim de semana ou ampliação da 12x36.</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-bold text-white break-words">Hotelaria e Alimentação</td>
                        <td className="p-3 break-words">Reorganização das folgas no meio da semana, banco de horas flexível e automação.</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-bold text-white break-words">Logística e Transportes</td>
                        <td className="p-3 break-words">Terceiro turno rotativo e otimização de rotas para reduzir tempo de pátio.</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-bold text-white break-words">Indústria Contínua</td>
                        <td className="p-3 break-words">Migração de 3 para 4 turnos (5x2 contínuos) para operação 24/7.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Exceções e Empregado Doméstico */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-white">
                  Exceções Legais, Regimes Especiais e Empregado Doméstico
                </h4>
                <div className="space-y-2.5 text-xs text-slate-300">
                  <div className="p-3.5 rounded-xl bg-[#070e1e] border border-slate-800">
                    <strong className="text-white block mb-1">Empregado Doméstico (Aplicação Direta em 16/12/2026)</strong>
                    O § 1º do art. 7º da CF estende os incisos XIII e XV aos domésticos: 2 DSRs, trabalho em 5 dias e 40h semanais. Como a maioria não possui CCT, o teto de 40h aplica-se diretamente sem passar pela fase de 42h.
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#070e1e] border border-slate-800">
                    <strong className="text-white block mb-1">Exceções &amp; Regimes Pré-Existentes</strong>
                    <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4">
                      <li>Nível superior + salário &gt; 2,5x teto RGPS (~R$ 21,1 mil): pode ficar fora do controle de horário.</li>
                      <li>ME e EPP: aguardam medidas transitórias em lei complementar.</li>
                      <li>Terceirizados da administração pública: adequação contratual por aditivo em até 12 meses.</li>
                      <li>Escala 12x36 (c/ lei ou CCT) e Prontidão/Sobreaviso mantidos c/ ajuste nos tetos semanais.</li>
                      <li>Cargos de confiança (Art. 62, II CLT, gratificação mín. 40%) e Teletrabalho por produção (Art. 62, III): isentos de controle estrito.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {operationalTab === 'banco_esocial' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Validade Banco de Horas + Portaria 2.041 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-white">
                    Validade do Banco de Horas (CLT Art. 59 · Lei 13.467/2017)
                  </h4>
                  <ResetTableColumnsButton visible={bancoCols.hasCustomWidths} onReset={bancoCols.resetAll} />
                </div>
                <div className="border border-slate-800 rounded-xl overflow-x-auto">
                  <table
                    className="w-full text-left text-xs border-collapse"
                    style={{ tableLayout: 'fixed', minWidth: `${bancoCols.totalWidth}px` }}
                  >
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase bg-[#070e1e]">
                        <ResizableTh
                          colId="modalidade"
                          widthPx={bancoCols.getColWidth('modalidade')}
                          isResizing={bancoCols.activeDragCol === 'modalidade'}
                          hasExplicitWidth={bancoCols.hasExplicitWidth('modalidade')}
                          onResizeStart={bancoCols.startResize}
                          onResetColumn={bancoCols.resetColumn}
                          onNudgeColumn={bancoCols.nudgeColumnWidth}
                          className="p-3"
                        >
                          Modalidade
                        </ResizableTh>
                        <ResizableTh
                          colId="prazo"
                          widthPx={bancoCols.getColWidth('prazo')}
                          isResizing={bancoCols.activeDragCol === 'prazo'}
                          hasExplicitWidth={bancoCols.hasExplicitWidth('prazo')}
                          onResizeStart={bancoCols.startResize}
                          onResetColumn={bancoCols.resetColumn}
                          onNudgeColumn={bancoCols.nudgeColumnWidth}
                          className="p-3"
                        >
                          Prazo Máximo
                        </ResizableTh>
                        <ResizableTh
                          colId="base_legal"
                          widthPx={bancoCols.getColWidth('base_legal')}
                          isResizing={bancoCols.activeDragCol === 'base_legal'}
                          isLastColumn
                          hasExplicitWidth={bancoCols.hasExplicitWidth('base_legal')}
                          onResizeStart={bancoCols.startResize}
                          onResetColumn={bancoCols.resetColumn}
                          onNudgeColumn={bancoCols.nudgeColumnWidth}
                          className="p-3"
                        >
                          Base Legal
                        </ResizableTh>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-slate-200">
                      <tr>
                        <td className="p-3 font-semibold text-white break-words">Acordo individual tácito ou escrito</td>
                        <td className="p-3 font-mono text-amber-400 font-bold break-words">Mesmo mês</td>
                        <td className="p-3 font-mono text-slate-400 break-words">Art. 59, § 6º</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-white break-words">Acordo individual escrito</td>
                        <td className="p-3 font-mono text-[#DFB76C] font-bold break-words">Até 6 meses</td>
                        <td className="p-3 font-mono text-slate-400 break-words">Art. 59, § 5º</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-white break-words">Acordo ou Convenção Coletiva</td>
                        <td className="p-3 font-mono text-emerald-400 font-bold break-words">Até 12 meses</td>
                        <td className="p-3 font-mono text-slate-400 break-words">Art. 59, § 2º</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-800/40 text-[11px] text-amber-100 leading-relaxed space-y-1">
                  <p><strong>Vigência vs. Compensação:</strong> A norma coletiva pode vigorar por até 2 anos (Art. 614, § 3º CLT), mas o fechamento do banco segue limitado a 12 meses. Saldo não compensado é pago com mínimo de 50%.</p>
                  <p><strong>Proibido no Banco de Horas:</strong> Pela Portaria MTE nº 2.041/2026 e Lei nº 605/1949, a empresa <strong>não pode</strong> lançar o 2º DSR no banco de horas para compensação em 6 meses ou 1 ano.</p>
                </div>
              </div>

              {/* Rubricas eSocial & Feriados 5x2 */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-white">
                  Rubricas eSocial (Tabela 03 · Eventos S-1010 e S-1200) &amp; Feriados 5x2
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {[
                    { code: '1003', desc: 'Horas extraordinárias' },
                    { code: '1004', desc: 'Pagamento de horas extras do banco de horas (correto, não 2035)' },
                    { code: '9950', desc: 'Horas creditadas no banco de horas' },
                    { code: '9951', desc: 'Horas debitadas do banco de horas' },
                  ].map((r) => (
                    <div key={r.code} className="p-3 rounded-xl bg-[#070e1e] border border-slate-800">
                      <span className="font-mono font-bold text-[#DFB76C] block">Código {r.code}</span>
                      <span className="text-[11px] text-slate-300">{r.desc}</span>
                    </div>
                  ))}
                </div>

                <div className="p-3.5 rounded-xl bg-[#070e1e] border border-slate-800 text-xs space-y-1.5">
                  <strong className="text-white block">Feriado na Escala 5x2 (Não substitui o DSR)</strong>
                  <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4">
                    <li>Feriado em folga fixa (ex: sábado): não gera nova folga.</li>
                    <li>Feriado em dia normal (ex: Natal 25/12/26 na sexta): semana terá 4 dias trabalhados + 1 feriado + 2 repousos.</li>
                    <li>Trabalho no feriado: pagamento em dobro ou folga compensatória.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {operationalTab === 'colaboradores' && (
            <div className="space-y-4">
              {/* Filtro e Busca */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={collabSearch}
                    onChange={(e) => setCollabSearch(e.target.value)}
                    placeholder="Buscar colaborador ou setor..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#070e1e] border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:border-[#DFB76C] outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <ResetTableColumnsButton visible={collabCols.hasCustomWidths} onReset={collabCols.resetAll} />
                  {[
                    { id: 'all', label: `Todos (${activeCollaborators.length})` },
                    { id: 'pending', label: 'Pendentes de Adequação' },
                    { id: 'completed', label: `Concluídos (${completedTransitionsCount})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setCollabFilter(f.id as any)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        collabFilter === f.id
                          ? 'bg-[#DFB76C] text-slate-950 font-bold'
                          : 'bg-[#070e1e] text-slate-300 border border-slate-800 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tabela de Transição dos Colaboradores */}
              <div className="overflow-x-auto border border-slate-800 rounded-xl">
                <table
                  className="w-full text-left text-xs border-collapse"
                  style={{ tableLayout: 'fixed', minWidth: `${collabCols.totalWidth}px` }}
                >
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase bg-[#070e1e]">
                      <ResizableTh
                        colId="colaborador"
                        widthPx={collabCols.getColWidth('colaborador')}
                        isResizing={collabCols.activeDragCol === 'colaborador'}
                        hasExplicitWidth={collabCols.hasExplicitWidth('colaborador')}
                        onResizeStart={collabCols.startResize}
                        onResetColumn={collabCols.resetColumn}
                        onNudgeColumn={collabCols.nudgeColumnWidth}
                        className="p-3"
                      >
                        Colaborador / Setor
                      </ResizableTh>
                      <ResizableTh
                        colId="regime"
                        widthPx={collabCols.getColWidth('regime')}
                        isResizing={collabCols.activeDragCol === 'regime'}
                        hasExplicitWidth={collabCols.hasExplicitWidth('regime')}
                        onResizeStart={collabCols.startResize}
                        onResetColumn={collabCols.resetColumn}
                        onNudgeColumn={collabCols.nudgeColumnWidth}
                        className="p-3"
                      >
                        Regime Atual
                      </ResizableTh>
                      <ResizableTh
                        colId="data_critica"
                        widthPx={collabCols.getColWidth('data_critica')}
                        isResizing={collabCols.activeDragCol === 'data_critica'}
                        hasExplicitWidth={collabCols.hasExplicitWidth('data_critica')}
                        onResizeStart={collabCols.startResize}
                        onResetColumn={collabCols.resetColumn}
                        onNudgeColumn={collabCols.nudgeColumnWidth}
                        className="p-3"
                      >
                        Data Crítica
                      </ResizableTh>
                      <ResizableTh
                        colId="cct_act"
                        widthPx={collabCols.getColWidth('cct_act')}
                        isResizing={collabCols.activeDragCol === 'cct_act'}
                        hasExplicitWidth={collabCols.hasExplicitWidth('cct_act')}
                        onResizeStart={collabCols.startResize}
                        onResetColumn={collabCols.resetColumn}
                        onNudgeColumn={collabCols.nudgeColumnWidth}
                        className="p-3 text-center"
                      >
                        CCT/ACT
                      </ResizableTh>
                      <ResizableTh
                        colId="aditivo"
                        widthPx={collabCols.getColWidth('aditivo')}
                        isResizing={collabCols.activeDragCol === 'aditivo'}
                        hasExplicitWidth={collabCols.hasExplicitWidth('aditivo')}
                        onResizeStart={collabCols.startResize}
                        onResetColumn={collabCols.resetColumn}
                        onNudgeColumn={collabCols.nudgeColumnWidth}
                        className="p-3 text-center"
                      >
                        Aditivo
                      </ResizableTh>
                      <ResizableTh
                        colId="esocial"
                        widthPx={collabCols.getColWidth('esocial')}
                        isResizing={collabCols.activeDragCol === 'esocial'}
                        hasExplicitWidth={collabCols.hasExplicitWidth('esocial')}
                        onResizeStart={collabCols.startResize}
                        onResetColumn={collabCols.resetColumn}
                        onNudgeColumn={collabCols.nudgeColumnWidth}
                        className="p-3 text-center"
                      >
                        eSocial S-2206
                      </ResizableTh>
                      <ResizableTh
                        colId="ponto_rep"
                        widthPx={collabCols.getColWidth('ponto_rep')}
                        isResizing={collabCols.activeDragCol === 'ponto_rep'}
                        hasExplicitWidth={collabCols.hasExplicitWidth('ponto_rep')}
                        onResizeStart={collabCols.startResize}
                        onResetColumn={collabCols.resetColumn}
                        onNudgeColumn={collabCols.nudgeColumnWidth}
                        className="p-3 text-center"
                      >
                        Ponto REP
                      </ResizableTh>
                      <ResizableTh
                        colId="alerta"
                        widthPx={collabCols.getColWidth('alerta')}
                        isResizing={collabCols.activeDragCol === 'alerta'}
                        isLastColumn
                        hasExplicitWidth={collabCols.hasExplicitWidth('alerta')}
                        onResizeStart={collabCols.startResize}
                        onResetColumn={collabCols.resetColumn}
                        onNudgeColumn={collabCols.nudgeColumnWidth}
                        className="p-3 text-right"
                      >
                        Alerta
                      </ResizableTh>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-200">
                    {filteredCollaborators.map((profile) => {
                      const rec = transitions[profile.id] || {
                        profileId: profile.id,
                        currentRegime: '6x1_44h' as EscalaRegime,
                        targetRegime: '5x2_40h' as const,
                        transitionDate: '2026-12-16',
                        hasCctAct: false,
                        aditivoAssinado: false,
                        esocialS2206Enviado: false,
                        pontoAjustado: false,
                        updatedAt: new Date().toISOString(),
                      };
                      const days = getDaysRemainingUntil(rec.transitionDate);
                      const isAllChecked =
                        rec.currentRegime !== '6x1_44h' &&
                        rec.aditivoAssinado &&
                        rec.esocialS2206Enviado &&
                        rec.pontoAjustado;

                      return (
                        <tr key={profile.id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="p-3 overflow-hidden">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-slate-700 bg-slate-800">
                                <UserAvatar
                                  src={profile.avatar_url}
                                  name={profile.full_name}
                                  fallbackClassName="w-full h-full flex items-center justify-center text-xs font-bold text-white"
                                />
                              </div>
                              <div className="min-w-0">
                                <span className="font-bold text-white block truncate" title={profile.full_name}>
                                  {profile.full_name}
                                </span>
                                <span className="text-[11px] text-slate-400 truncate block">{profile.sector}</span>
                              </div>
                            </div>
                          </td>

                          <td className="p-3 overflow-hidden">
                            <select
                              value={rec.currentRegime}
                              onChange={(e) =>
                                updateCollaboratorRecord(profile.id, {
                                  currentRegime: e.target.value as EscalaRegime,
                                })
                              }
                              className="w-full max-w-full px-2.5 py-1.5 rounded-lg bg-[#070e1e] border border-slate-700 text-xs text-slate-100 outline-none focus:border-[#DFB76C] cursor-pointer truncate"
                            >
                              {Object.entries(REGIME_LABELS).map(([k, lbl]) => (
                                <option key={k} value={k}>
                                  {lbl}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="p-3 overflow-hidden">
                            <input
                              type="date"
                              value={rec.transitionDate}
                              onChange={(e) =>
                                updateCollaboratorRecord(profile.id, { transitionDate: e.target.value })
                              }
                              className="w-full max-w-full px-2 py-1 rounded-lg bg-[#070e1e] border border-slate-700 text-xs font-mono tabular-nums text-slate-100 outline-none focus:border-[#DFB76C]"
                            />
                            <span
                              className={`block text-[10px] font-mono tabular-nums mt-0.5 ${
                                isAllChecked
                                  ? 'text-emerald-400'
                                  : days <= 25
                                  ? 'text-rose-400 font-bold'
                                  : 'text-amber-400'
                              }`}
                            >
                              {isAllChecked ? 'Adequado ao 5x2' : formatCountdownLabel(days)}
                            </span>
                          </td>

                          <td className="p-3 text-center">
                            <input
                              type="checkbox"
                              checked={rec.hasCctAct}
                              onChange={(e) =>
                                updateCollaboratorRecord(profile.id, {
                                  hasCctAct: e.target.checked,
                                  targetRegime: e.target.checked ? '5x2_42h_cct' : '5x2_40h',
                                  transitionDate: e.target.checked ? '2027-12-16' : '2026-12-16',
                                })
                              }
                              className="accent-[#DFB76C] w-4 h-4 cursor-pointer"
                              title="Possui CCT ou ACT para fase de 42h?"
                            />
                          </td>

                          <td className="p-3 text-center">
                            <input
                              type="checkbox"
                              checked={rec.aditivoAssinado}
                              onChange={(e) =>
                                updateCollaboratorRecord(profile.id, { aditivoAssinado: e.target.checked })
                              }
                              className="accent-emerald-500 w-4 h-4 cursor-pointer"
                              title="Aditivo contratual assinado sem redução salarial"
                            />
                          </td>

                          <td className="p-3 text-center">
                            <input
                              type="checkbox"
                              checked={rec.esocialS2206Enviado}
                              onChange={(e) =>
                                updateCollaboratorRecord(profile.id, { esocialS2206Enviado: e.target.checked })
                              }
                              className="accent-emerald-500 w-4 h-4 cursor-pointer"
                              title="Evento S-2206 enviado ao eSocial"
                            />
                          </td>

                          <td className="p-3 text-center">
                            <input
                              type="checkbox"
                              checked={rec.pontoAjustado}
                              onChange={(e) =>
                                updateCollaboratorRecord(profile.id, { pontoAjustado: e.target.checked })
                              }
                              className="accent-emerald-500 w-4 h-4 cursor-pointer"
                              title="REP-C / REP-A / REP-P parametrizado"
                            />
                          </td>

                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                showToast(
                                  `${profile.full_name} (${profile.sector}) · Data crítica: ${rec.transitionDate.split('-').reverse().join('/')} (${formatCountdownLabel(days)}).`,
                                  isAllChecked ? 'success' : 'warning',
                                  { title: 'Lembrete Individual 5x2' }
                                );
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#0B1736] hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
                            >
                              Notificar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
