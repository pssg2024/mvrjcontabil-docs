import { AvisoItem, UserProfile } from '../types';
import { fetchAvisos, insertAviso } from './avisos-service';

export type EscalaRegime = '6x1_44h' | '5x2_42h_cct' | '5x2_40h';

export interface CollaboratorTransitionRecord {
  profileId: string;
  currentRegime: EscalaRegime;
  targetRegime: '5x2_42h_cct' | '5x2_40h';
  transitionDate: string; // YYYY-MM-DD
  hasCctAct: boolean;
  aditivoAssinado: boolean;
  esocialS2206Enviado: boolean;
  pontoAjustado: boolean;
  updatedAt: string;
}

export interface EscalaAlertSettings {
  autoToastEnabled: boolean;
  muralHighlightEnabled: boolean;
  alertThresholdDays: number;
}

export interface CriticalTransitionMilestone {
  id: string;
  date: string; // YYYY-MM-DD
  dateLabel: string;
  title: string;
  shortTitle: string;
  description: string;
  scope: string;
  legalBasis: string;
  severity: 'critico' | 'alerta' | 'programado';
}

export const CRITICAL_TRANSITION_MILESTONES: CriticalTransitionMilestone[] = [
  {
    id: 'comp-dez-2026',
    date: '2026-12-01',
    dateLabel: '01/12/2026',
    title: 'Competência Dezembro/2026 — Folha 200h & eSocial S-2206',
    shortTitle: 'Competência Dez/2026 (200h & S-2206)',
    description:
      'Na competência de dezembro, o controle de jornada já deve considerar 200 horas mensais (e não 220). Formalizar aditivos contratuais sem redução salarial e transmitir o evento S-2206 no eSocial.',
    scope: 'DP & Folha de Pagamento (Todos os regimes em transição)',
    legalBasis: 'EC 141/2026 · Evento S-2206 eSocial',
    severity: 'critico',
  },
  {
    id: 'marco-inicial-2026',
    date: '2026-12-16',
    dateLabel: '16/12/2026',
    title: 'Marco Inicial EC 141/2026 — Fim da Escala 6x1 (2 meses após Emenda)',
    shortTitle: '16/12/2026 — Início Obrigatório 5x2',
    description:
      'Sem CCT/ACT e empregados domésticos passam imediatamente para 40h semanais (divisor 200). Empresas com CCT/ACT iniciam fase de transição de 42h (até 8h24/dia, divisor 210). Fim do acordo dos 48 min/dia para compensar sábado; 2 DSRs obrigatórios.',
    scope: 'Geral (40h direto s/ CCT e Domésticos | 42h c/ CCT ou ACT)',
    legalBasis: 'EC 141/2026, art. 7º, XIII e XV, § 1º CF/88',
    severity: 'critico',
  },
  {
    id: 'natal-5x2-2026',
    date: '2026-12-25',
    dateLabel: '25/12/2026',
    title: 'Regra de Feriados na Escala 5x2 — Semana de Natal 2026',
    shortTitle: '25/12/2026 — Feriado 5x2 (4 trab. + 1 fer. + 2 DSR)',
    description:
      'O feriado não substitui o DSR. Semana de 21 a 27/12: 4 dias trabalhados + 1 feriado + 2 repousos. Proibido lançar o 2º repouso no banco de horas para compensação futura.',
    scope: 'Controle de Ponto (REP-C / REP-A / REP-P) & Banco de Horas',
    legalBasis: 'Portaria MTE nº 2.041/2026 · Lei nº 605/1949',
    severity: 'alerta',
  },
  {
    id: 'marco-final-2027',
    date: '2027-12-16',
    dateLabel: '16/12/2027',
    title: 'Encerramento da Fase 42h — 40 Horas Obrigatórias para Todos',
    shortTitle: '16/12/2027 — Teto Universal 40h (Divisor 200)',
    description:
      'Término definitivo da transição de 42 horas (14 meses após a Emenda). Mesmo empresas amparadas por CCT/ACT passam obrigatoriamente para 40h semanais e divisor 200.',
    scope: 'Todas as empresas com CCT ou ACT vigentes',
    legalBasis: 'EC 141/2026 · Súmula 431/TST · Precedente Vinculante nº 260',
    severity: 'programado',
  },
];

const TRANSITIONS_STORAGE_KEY = 'mvrj_escala5x2_transitions_v1';
const ALERT_SETTINGS_KEY = 'mvrj_escala5x2_alert_settings_v1';
const SYNC_EVENT_NAME = 'mvrj-escala5x2-sync';
const BROADCAST_NAME = 'mvrj-escala5x2-channel';

const DEFAULT_ALERT_SETTINGS: EscalaAlertSettings = {
  autoToastEnabled: false,
  muralHighlightEnabled: true,
  alertThresholdDays: 30,
};

export function broadcastEscala5x2Sync() {
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(SYNC_EVENT_NAME));
    }
  } catch {}
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(BROADCAST_NAME);
      bc.postMessage({ type: 'ESCALA_SYNC' });
      bc.close();
    }
  } catch {}
}

export function subscribeEscala5x2Sync(callback: () => void): () => void {
  let bc: BroadcastChannel | null = null;
  const handler = () => callback();
  if (typeof window !== 'undefined') {
    window.addEventListener(SYNC_EVENT_NAME, handler);
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(BROADCAST_NAME);
      bc.onmessage = () => callback();
    }
  } catch {}
  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener(SYNC_EVENT_NAME, handler);
    }
    if (bc) {
      try {
        bc.close();
      } catch {}
    }
  };
}

export function getEscalaAlertSettings(): EscalaAlertSettings {
  try {
    const raw = localStorage.getItem(ALERT_SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_ALERT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {}
  return DEFAULT_ALERT_SETTINGS;
}

export function saveEscalaAlertSettings(settings: EscalaAlertSettings): void {
  try {
    localStorage.setItem(ALERT_SETTINGS_KEY, JSON.stringify(settings));
    broadcastEscala5x2Sync();
  } catch {}
}

export function getDaysRemainingUntil(dateIso: string, referenceDate = new Date()): number {
  const ref = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const [y, m, d] = dateIso.split('-').map(Number);
  if (!y || !m || !d) return 999;
  const target = new Date(y, m - 1, d);
  const diffMs = target.getTime() - ref.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatCountdownLabel(days: number): string {
  if (days < 0) return `${Math.abs(days)}d decorrido(s)`;
  if (days === 0) return 'Hoje (Prazo Final)';
  if (days === 1) return 'Amanhã (1 dia)';
  return `Em ${days} dias`;
}

export function getUpcomingCriticalMilestones(
  thresholdDays = 45,
  referenceDate = new Date()
): Array<CriticalTransitionMilestone & { daysRemaining: number }> {
  return CRITICAL_TRANSITION_MILESTONES.map((m) => ({
    ...m,
    daysRemaining: getDaysRemainingUntil(m.date, referenceDate),
  }))
    .filter((m) => m.daysRemaining >= -7 && m.daysRemaining <= thresholdDays)
    .sort((a, b) => a.daysRemaining - b.daysRemaining);
}

export function loadCollaboratorTransitions(profiles: UserProfile[]): Record<string, CollaboratorTransitionRecord> {
  let savedMap: Record<string, CollaboratorTransitionRecord> = {};
  try {
    const raw = localStorage.getItem(TRANSITIONS_STORAGE_KEY);
    if (raw) savedMap = JSON.parse(raw);
  } catch {}

  const merged: Record<string, CollaboratorTransitionRecord> = { ...savedMap };
  for (const p of profiles) {
    if (!p?.id) continue;
    if (!merged[p.id]) {
      const isOperationalOrDp = p.sector === 'Departamento Pessoal' || p.sector === 'Fiscal' || p.sector === 'Contábil';
      merged[p.id] = {
        profileId: p.id,
        currentRegime: isOperationalOrDp ? '6x1_44h' : '5x2_40h',
        targetRegime: '5x2_40h',
        transitionDate: '2026-12-16',
        hasCctAct: false,
        aditivoAssinado: !isOperationalOrDp,
        esocialS2206Enviado: !isOperationalOrDp,
        pontoAjustado: !isOperationalOrDp,
        updatedAt: new Date().toISOString(),
      };
    }
  }
  return merged;
}

export function saveCollaboratorTransitions(records: Record<string, CollaboratorTransitionRecord>): void {
  try {
    localStorage.setItem(TRANSITIONS_STORAGE_KEY, JSON.stringify(records));
    broadcastEscala5x2Sync();
  } catch {}
}

export function getPendingCriticalCollaborators(
  profiles: UserProfile[],
  records: Record<string, CollaboratorTransitionRecord>,
  thresholdDays = 30
): Array<{ profile: UserProfile; record: CollaboratorTransitionRecord; daysRemaining: number }> {
  const result: Array<{ profile: UserProfile; record: CollaboratorTransitionRecord; daysRemaining: number }> = [];
  for (const profile of profiles) {
    if (profile.status !== 'active' && profile.status !== 'approved') continue;
    const record = records[profile.id];
    if (!record) continue;
    const isPendingSteps = !record.aditivoAssinado || !record.esocialS2206Enviado || !record.pontoAjustado || record.currentRegime === '6x1_44h';
    if (!isPendingSteps) continue;
    const daysRemaining = getDaysRemainingUntil(record.transitionDate);
    if (daysRemaining <= thresholdDays) {
      result.push({ profile, record, daysRemaining });
    }
  }
  return result.sort((a, b) => a.daysRemaining - b.daysRemaining);
}

export async function publishTransitionNoticeToMural(params: {
  authorName: string;
  milestone?: CriticalTransitionMilestone;
  pendingCount?: number;
}): Promise<AvisoItem> {
  const target = params.milestone || CRITICAL_TRANSITION_MILESTONES[1];
  const days = getDaysRemainingUntil(target.date);
  const countdownText = formatCountdownLabel(days);
  const pendingSuffix =
    typeof params.pendingCount === 'number' && params.pendingCount > 0
      ? ` Atenção DP: ${params.pendingCount} colaborador(es) com aditivo, S-2206 ou ponto pendente para a virada.`
      : '';

  return insertAviso({
    titulo: `Transição Escala 5x2 (EC 141): ${target.shortTitle} (${countdownText})`,
    mensagem: `${target.description} Base legal: ${target.legalBasis}.${pendingSuffix}`,
    tipo: days <= 25 ? 'urgente' : 'alerta',
    autor_nome: params.authorName || 'Administração / DP MVRJ',
    ativo: true,
  });
}

export async function checkHasActiveTransitionNoticeInMural(): Promise<boolean> {
  try {
    const list = await fetchAvisos();
    return list.some(
      (a) =>
        a.ativo !== false &&
        (/5x2|ec\s*141|6x1|16\/12\/2026|01\/12\/2026/i.test(a.titulo) ||
          /5x2|ec\s*141|6x1/i.test(a.mensagem || ''))
    );
  } catch {
    return false;
  }
}
