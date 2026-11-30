import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  User, 
  Trash2, 
  Edit2, 
  BellRing,
  ChevronDown,
  Layers,
  ShieldCheck,
  X
} from 'lucide-react';
import { AvisoItem, UserProfile } from '../types';
import { fetchAvisos, deleteAviso, subscribeAvisosRealtime } from '../lib/avisos-service';
import { ModalNovoAviso } from './ModalNovoAviso';
import { ModalConfirmarSenhaExclusao } from './ModalConfirmarSenhaExclusao';

interface WidgetAvisosProps {
  currentUser: UserProfile;
  isAdmin?: boolean;
  variant?: 'card' | 'slim-bar' | 'responsive';
}

export const WidgetAvisos: React.FC<WidgetAvisosProps> = ({
  currentUser,
  isAdmin = false,
  variant = 'responsive',
}) => {
  const [avisos, setAvisos] = useState<AvisoItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  
  // Estado dos modais e abas
  const [isNovoModalOpen, setIsNovoModalOpen] = useState(false);
  const [modalInitialTab, setModalInitialTab] = useState<'novo' | 'gerenciar'>('novo');
  const [editingAviso, setEditingAviso] = useState<AvisoItem | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Menu suspenso de ações agrupadas no botão "Novo"
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Modal de senha para exclusão direta
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

  // Verificação rigorosa de permissão administrativa
  const userIsAdmin = 
    Boolean(isAdmin) || 
    currentUser?.role === 'admin' || 
    (currentUser?.role as string) === 'ADMIN' || 
    (currentUser as any)?.role === 'Diretoria' || 
    currentUser?.sector === 'Diretoria' ||
    (currentUser as any)?.setor === 'Diretoria' ||
    (currentUser?.email || '').toLowerCase().includes('evandro');

  // Fechar menu de opções ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMenuOpen]);

  // Carregamento inicial e assinatura em Tempo Real
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      const items = await fetchAvisos();
      if (isMounted && Array.isArray(items)) {
        setAvisos(items);
        setCurrentIndex(0);
      }
      if (isMounted) setIsLoading(false);
    }

    loadData();

    const unsubscribe = subscribeAvisosRealtime(
      (newOrUpdated) => {
        setAvisos((prev) => {
          const index = prev.findIndex((a) => a.id === newOrUpdated.id);
          if (index >= 0) {
            const updated = [...prev];
            updated[index] = newOrUpdated;
            return updated;
          }
          setCurrentIndex(0);
          return [newOrUpdated, ...prev];
        });
      },
      (deletedId) => {
        setAvisos((prev) => {
          const next = prev.filter((a) => a.id !== deletedId);
          setCurrentIndex((idx) => Math.min(idx, Math.max(0, next.length - 1)));
          return next;
        });
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const handleNext = () => {
    if (avisos.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % avisos.length);
  };

  const handlePrev = () => {
    if (avisos.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + avisos.length) % avisos.length);
  };

  const currentAviso = avisos[currentIndex] || avisos[0];

  // Ações a partir do botão/menu "Novo"
  const handleOpenNewModal = () => {
    setEditingAviso(null);
    setModalInitialTab('novo');
    setIsNovoModalOpen(true);
    setIsMenuOpen(false);
  };

  const handleOpenEditCurrent = () => {
    if (!currentAviso) return;
    setEditingAviso(currentAviso);
    setModalInitialTab('novo');
    setIsNovoModalOpen(true);
    setIsMenuOpen(false);
  };

  const handleOpenManageList = () => {
    setEditingAviso(null);
    setModalInitialTab('gerenciar');
    setIsNovoModalOpen(true);
    setIsMenuOpen(false);
  };

  const handleOpenDeleteCurrent = () => {
    setIsMenuOpen(false);
    setIsPasswordModalOpen(true);
  };

  const handleExecuteDelete = async () => {
    if (!currentAviso) return;
    await deleteAviso(currentAviso.id);
    setAvisos((prev) => prev.filter((a) => a.id !== currentAviso.id));
    setCurrentIndex(0);
    setIsPasswordModalOpen(false);
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      const isToday = new Date().toDateString() === date.toDateString();
      if (isToday) {
        return `Hoje às ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
      }
      return date.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  // Paleta semântica limpa sem caixas/pílulas decorativas
  const getBadgeStyle = (tipo: string) => {
    switch (tipo) {
      case 'urgente':
        return {
          text: 'text-rose-300',
          label: 'Urgente',
        };
      case 'alerta':
        return {
          text: 'text-amber-300',
          label: 'Alerta',
        };
      case 'info':
      default:
        return {
          text: 'text-sky-300',
          label: 'Comunicado',
        };
    }
  };

  // Faixa fina de uma linha para Mobile
  const renderSlimBar = () => {
    return (
      <div className="w-full">
        <div 
          onClick={() => setIsDetailModalOpen(true)}
          className="w-full h-11 min-h-[44px] px-3.5 bg-[#091124] border border-slate-800 rounded-xl flex items-center justify-between gap-2.5 text-white cursor-pointer active:bg-slate-900 transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="text-[11px] font-bold uppercase tracking-wider shrink-0 text-sky-300">
              Comunicado
            </span>
            <span className="text-slate-600 shrink-0" aria-hidden="true">·</span>
            <span className="text-xs text-slate-200 font-medium truncate min-w-0 flex-1">
              {currentAviso?.titulo || 'Nenhum comunicado no momento'}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsDetailModalOpen(true);
            }}
            className="text-[#DFB76C] hover:text-[#f3cd85] font-semibold text-xs shrink-0 cursor-pointer min-h-[44px] flex items-center px-1 whitespace-nowrap"
          >
            Ver mais
          </button>
        </div>
      </div>
    );
  };

  // Card Executivo Limpo para Desktop
  const renderCard = () => (
    <div 
      id="widget-mural-avisos"
      className="bg-[#0B1736]/85 rounded-xl p-3.5 sm:p-4 w-full flex flex-col justify-between gap-2.5 text-white transition-colors select-none min-h-[144px] relative overflow-visible border border-slate-800 hover:border-slate-700"
      role="region"
      aria-label="Mural de Avisos Internos em Tempo Real"
    >
      {currentAviso ? (
        <>
          <div className="flex items-center justify-between gap-2 w-full">
            <div className="flex items-center gap-1.5 min-w-0 text-[11px] font-semibold">
              {(() => {
                const b = getBadgeStyle(currentAviso.tipo);
                return (
                  <span className={`uppercase tracking-wider shrink-0 ${b.text}`}>
                    {b.label}
                  </span>
                );
              })()}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {avisos.length > 1 && (
                <div className="inline-flex items-center bg-[#091124] rounded-lg p-0.5 border border-slate-800 text-[11px] tabular-nums">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Aviso anterior"
                    aria-label="Anterior"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-1.5 text-slate-200 font-semibold select-none">
                    {currentIndex + 1}/{avisos.length}
                  </span>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Próximo aviso"
                    aria-label="Próximo"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div 
            onClick={() => setIsDetailModalOpen(true)}
            className="space-y-1 my-auto cursor-pointer group/title"
            title="Clique para ler o comunicado completo"
          >
            <h4 className="text-sm font-bold text-white leading-snug line-clamp-2 tracking-tight group-hover/title:text-[#DFB76C] transition-colors">
              {currentAviso.titulo}
            </h4>
            <p className="text-slate-300/80 text-xs line-clamp-2 leading-relaxed">
              {currentAviso.mensagem || (currentAviso as any).conteudo || ''}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 w-full">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="flex items-center gap-1 tabular-nums shrink-0 text-slate-300">
                <Clock className="w-3 h-3 text-[#DFB76C]" />
                <span>{formatDate(currentAviso.created_at)}</span>
              </div>

              <div className="hidden sm:flex items-center gap-1 truncate max-w-[120px]" title={currentAviso.autor_nome}>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="truncate">{currentAviso.autor_nome}</span>
              </div>
            </div>

            {userIsAdmin && (
              <div className="relative shrink-0" ref={menuRef}>
                <div className="inline-flex items-stretch rounded-lg overflow-hidden bg-[#DFB76C] hover:bg-[#e5c47f] text-slate-950 transition-colors">
                  <button
                    type="button"
                    onClick={handleOpenNewModal}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold hover:bg-black/5 transition-colors cursor-pointer whitespace-nowrap"
                    title="Publicar ou gerenciar comunicados"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Novo</span>
                  </button>

                  <div className="w-[1px] bg-slate-950/20" />

                  <button
                    type="button"
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="px-1.5 py-1 hover:bg-black/5 transition-colors cursor-pointer flex items-center justify-center text-slate-950"
                    title="Opções do comunicado (Editar, Excluir, Novo)"
                    aria-label="Opções de comunicado"
                  >
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isMenuOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>

                {isMenuOpen && (
                  <div 
                    className="absolute right-0 bottom-full mb-2 w-64 rounded-xl bg-slate-900/95 border border-slate-700/80 shadow-2xl py-1.5 text-white z-50 animate-in fade-in zoom-in-95 duration-150 text-xs font-medium backdrop-blur-xl ring-1 ring-black/40"
                    role="menu"
                  >
                    <button
                      type="button"
                      onClick={handleOpenNewModal}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-slate-800/80 flex items-center space-x-2.5 transition-colors cursor-pointer text-white font-bold"
                      role="menuitem"
                    >
                      <Plus className="w-4 h-4 text-[#DFB76C] stroke-[2.5]" />
                      <span>+ Publicar Novo Comunicado</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenEditCurrent}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-slate-800/80 flex items-center space-x-2.5 transition-colors cursor-pointer text-slate-200"
                      role="menuitem"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-blue-400" />
                      <span>Editar Comunicado Atual</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenDeleteCurrent}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-rose-950/40 text-rose-300 flex items-center space-x-2.5 transition-colors cursor-pointer border-t border-slate-800/80"
                      role="menuitem"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                      <span>Excluir Publicação (com senha)</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenManageList}
                      className="w-full px-3.5 py-2 text-left hover:bg-slate-800/80 flex items-center space-x-2.5 transition-colors cursor-pointer text-slate-400 border-t border-slate-800/80 text-[11px]"
                      role="menuitem"
                    >
                      <Layers className="w-3.5 h-3.5 text-slate-400" />
                      <span>Ver Todas as Publicações ({avisos.length})</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      ) : isLoading ? (
        <div className="flex flex-col items-center justify-center text-center p-3 my-auto space-y-2 relative z-10 animate-pulse">
          <div className="w-24 h-4 rounded-md bg-white/10" />
          <div className="w-48 h-4 rounded-md bg-white/15" />
          <div className="w-64 h-3 rounded-md bg-white/10" />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-center p-3 my-auto space-y-2 relative z-10">
          <BellRing className="w-6 h-6 text-blue-200/50" />
          <p className="text-xs text-blue-100/70">Nenhum comunicado ativo no momento.</p>
          {userIsAdmin && (
            <button
              type="button"
              onClick={handleOpenNewModal}
              className="mt-1 px-3.5 py-1.5 bg-gradient-to-r from-[#DFB76C] to-[#CE9E3C] hover:brightness-105 text-slate-950 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-md"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>Publicar Comunicado</span>
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      {variant === 'slim-bar' && renderSlimBar()}
      {variant === 'card' && renderCard()}
      {variant === 'responsive' && (
        <>
          <div className="block lg:hidden w-full">{renderSlimBar()}</div>
          <div className="hidden lg:block w-full">{renderCard()}</div>
        </>
      )}

      {/* Modal Completo do Comunicado com Navegação (1/2) (Item 3) */}
      {isDetailModalOpen && currentAviso && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#091124] border border-slate-800 rounded-2xl p-5 sm:p-6 text-slate-100 shadow-2xl relative flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
          >
            {/* Header com Badge, Contador (1/2) e Botão Fechar (44px) */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 min-w-0 text-xs font-semibold">
                {(() => {
                  const b = getBadgeStyle(currentAviso.tipo);
                  return (
                    <span className={`uppercase tracking-wider ${b.text}`}>
                      {b.label}
                    </span>
                  );
                })()}

                {avisos.length > 1 && (
                  <>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="tabular-nums text-[#DFB76C]">
                      {currentIndex + 1}/{avisos.length}
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer flex items-center justify-center -mr-2"
                title="Fechar comunicado"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Título em Negrito */}
            <h3 className="text-lg font-bold text-white tracking-tight leading-snug">
              {currentAviso.titulo}
            </h3>

            {/* Data e Autor */}
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <div className="flex items-center gap-1 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-[#DFB76C]" />
                <span>{formatDate(currentAviso.created_at)}</span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1 truncate">
                <User className="w-3.5 h-3.5 text-blue-400" />
                <span className="truncate">{currentAviso.autor_nome}</span>
              </div>
            </div>

            {/* Conteúdo Completo */}
            <div className="bg-[#0B1736]/70 border border-slate-800/80 rounded-xl p-4 text-sm text-slate-200 leading-relaxed whitespace-pre-wrap font-sans">
              {currentAviso.mensagem || (currentAviso as any).conteudo || ''}
            </div>

            {/* Navegação entre comunicados (1/2) dentro da tela aberta */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <div className="flex items-center gap-2">
                {avisos.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={handlePrev}
                      className="h-11 min-h-[44px] px-3.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 hover:text-white hover:bg-slate-800 transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Anterior</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="h-11 min-h-[44px] px-3.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 hover:text-white hover:bg-slate-800 transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <span>Próximo</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                {userIsAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsDetailModalOpen(false);
                      handleOpenNewModal();
                    }}
                    className="h-11 min-h-[44px] px-3.5 rounded-xl bg-[#DFB76C] text-slate-950 text-xs font-extrabold hover:brightness-105 transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Publicar Novo</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsDetailModalOpen(false)}
                  className="h-11 min-h-[44px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-colors cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Unificado: Contém Todas as Opções (Criar, Editar e Excluir com Senha) */}
      {isNovoModalOpen && (
        <ModalNovoAviso
          isOpen={isNovoModalOpen}
          onClose={() => {
            setIsNovoModalOpen(false);
            setEditingAviso(null);
          }}
          currentUser={currentUser}
          editingAviso={editingAviso}
          avisos={avisos}
          initialTab={modalInitialTab}
          onAvisoCreated={(newAviso) => {
            setAvisos((prev) => [newAviso, ...prev.filter((a) => a.id !== newAviso.id)]);
            setCurrentIndex(0);
          }}
          onAvisoUpdated={(updated) => {
            setAvisos((prev) => {
              const index = prev.findIndex((a) => a.id === updated.id);
              if (index >= 0) {
                const next = [...prev];
                next[index] = updated;
                return next;
              }
              return [updated, ...prev];
            });
          }}
          onAvisoDeleted={(id) => {
            setAvisos((prev) => {
              const next = prev.filter((a) => a.id !== id);
              setCurrentIndex((idx) => Math.min(idx, Math.max(0, next.length - 1)));
              return next;
            });
          }}
        />
      )}

      {/* Modal de Senha para Exclusão Direta a partir do Menu do Card */}
      {isPasswordModalOpen && currentAviso && (
        <ModalConfirmarSenhaExclusao
          isOpen={isPasswordModalOpen}
          onClose={() => setIsPasswordModalOpen(false)}
          onConfirm={handleExecuteDelete}
          aviso={currentAviso}
          currentUser={currentUser}
        />
      )}
    </>
  );
};
