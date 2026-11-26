import React, { useState } from 'react';
import { 
  Home,
  HardDrive,
  Briefcase,
  Building2,
  FileText,
  Calculator,
  FileDigit,
  Globe,
  ShieldCheck,
  Users,
  Bell,
  ScrollText,
  Palette,
  BookOpen,
  LogOut,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FolderLock,
  X,
  CloudDownload,
  Trash2,
  BadgeDollarSign,
  Calendar
} from 'lucide-react';
import { UserProfile, StorageMetrics, AuthHeaderConfig } from '../types';
import { UserAvatar } from './UserAvatar';

export interface SidebarProps {
  currentUser: UserProfile;
  activeView: 'drive' | 'admin';
  activeAdminTab?: 'pending' | 'matrix' | 'users' | 'audit' | 'appearance' | 'inadimplencia' | 'escala5x2';
  onNavigate: (view: 'drive' | 'admin', adminTab?: 'pending' | 'users' | 'mural' | 'audit' | 'inadimplencia' | 'escala5x2') => void;
  onNavigateHome: () => void;
  onOpenCompanyManager: () => void;
  onOpenCompanyModal: () => void;
  onOpenSalaryCalculator: () => void;
  onOpenInvoiceEmission: () => void;
  onOpenSefazModule?: () => void;
  onOpenPortalsDrawer: () => void;
  onOpenSpedImporter?: () => void;
  onOpenManualModal: () => void;
  onOpenEscalaModal: () => void;
  onOpenBackgroundModal: () => void;
  onOpenRecycleBin?: () => void;
  trashCount?: number;
  inadimplenciaCount?: number;
  onOpenSqlModal?: () => void;
  onOpenProfileModal: (tab?: 'profile' | 'security') => void;
  onLogout: () => void;
  pendingUsersCount?: number;
  storageMetrics?: StorageMetrics | null;
  authHeaderConfig?: AuthHeaderConfig;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentUser,
  activeView,
  activeAdminTab = 'pending',
  onNavigate,
  onNavigateHome,
  onOpenCompanyManager,
  onOpenCompanyModal,
  onOpenSalaryCalculator,
  onOpenInvoiceEmission,
  onOpenSefazModule,
  onOpenPortalsDrawer,
  onOpenSpedImporter,
  onOpenManualModal,
  onOpenEscalaModal,
  onOpenBackgroundModal,
  onOpenRecycleBin,
  trashCount = 0,
  inadimplenciaCount = 0,
  onOpenSqlModal: _onOpenSqlModal,
  onOpenProfileModal,
  onLogout,
  pendingUsersCount = 0,
  storageMetrics: _storageMetrics,
  authHeaderConfig,
  isOpenMobile = false,
  onCloseMobile,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isFiscalOpen, setIsFiscalOpen] = useState(true);
  const [isAdminOpen, setIsAdminOpen] = useState(true);

  const isFullAdmin = 
    currentUser.role === 'admin' || 
    (currentUser.role as string) === 'ADMIN' || 
    (currentUser as any).role === 'Diretoria' ||
    currentUser.sector === 'Diretoria' || 
    (currentUser as any).setor === 'Diretoria';

  const handleLinkClick = (action: () => void) => {
    action();
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpenMobile && (
        <div 
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden transition-opacity"
        />
      )}

      {/* Main Sidebar Container */}
      <aside
        id="app-sidebar"
        className={`fixed lg:static top-0 left-0 z-50 h-screen h-[100dvh] max-h-[100dvh] overscroll-contain flex flex-col justify-between bg-[#091124] border-r border-slate-800/80 transition-all duration-300 ease-in-out text-slate-300 select-none ${
          isCollapsed ? 'lg:w-20' : 'lg:w-64'
        } ${
          isOpenMobile ? 'translate-x-0 w-72' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top Header: Logo + Brand + Collapse Toggle / Mobile Close */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80 shrink-0 bg-[#091124]">
          <div 
            onClick={() => handleLinkClick(onNavigateHome)}
            className="flex items-center gap-3 cursor-pointer group min-w-0"
            title="MVRJ Contábil • Início"
          >
            {/* Logo Icon */}
            <div className="w-8 h-8 rounded-lg bg-white/95 p-1 flex items-center justify-center shadow-xs border border-slate-700/50 overflow-hidden shrink-0 group-hover:border-slate-500 transition-colors">
              {authHeaderConfig?.logoImageUrl ? (
                <img
                  src={authHeaderConfig.logoImageUrl}
                  alt="Logo MVRJ"
                  className="w-full h-full object-contain"
                />
              ) : (
                <FolderLock className="w-4.5 h-4.5 text-slate-800" strokeWidth={1.75} />
              )}
            </div>

            {/* Brand Text (Hidden when collapsed) */}
            {!isCollapsed && (
              <div className="flex flex-col justify-center min-w-0">
                <span className="text-slate-100 font-bold text-xs tracking-wider uppercase leading-tight group-hover:text-white transition-colors truncate">
                  MVRJ CONTÁBIL
                </span>
                <span className="text-[9px] font-semibold text-slate-500 uppercase tracking-widest mt-0.5 leading-none truncate">
                  GESTÃO ELETRÔNICA
                </span>
              </div>
            )}
          </div>

          {/* Desktop Collapse Toggle */}
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex w-7 h-7 rounded-lg items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800/50 transition-colors cursor-pointer"
            title={isCollapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white" strokeWidth={1.75} />
            ) : (
              <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-white" strokeWidth={1.75} />
            )}
          </button>

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden flex w-8 h-8 rounded-lg items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800/60 active:bg-slate-800 transition-colors cursor-pointer"
            title="Fechar menu"
            aria-label="Fechar menu de navegação"
          >
            <X className="w-5 h-5 text-slate-400" strokeWidth={1.75} />
          </button>
        </div>

        {/* Navigation Items (Scrollable Body) */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-4 scrollbar-thin scrollbar-thumb-slate-800">
          
          {/* Section: Navegação Principal */}
          <div className="space-y-1">
            {/* 1. Home / Dashboard */}
            <button
              type="button"
              id="sidebar-nav-home"
              onClick={() => handleLinkClick(onNavigateHome)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors cursor-pointer group"
              title="Home / Dashboard"
            >
              <Home 
                className="w-4 h-4 text-slate-400 group-hover:text-white transition-colors shrink-0" 
                strokeWidth={1.75} 
              />
              {!isCollapsed && <span className="truncate">Home / Dashboard</span>}
            </button>

            {/* 2. Drive Corporativo (GED) */}
            <button
              type="button"
              id="sidebar-nav-drive"
              onClick={() => handleLinkClick(() => onNavigate('drive'))}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer group ${
                activeView === 'drive'
                  ? 'bg-blue-600/20 text-white font-medium border border-blue-500/25'
                  : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
              }`}
              title="Drive Corporativo (GED)"
            >
              <HardDrive 
                className={`w-4 h-4 shrink-0 transition-colors ${
                  activeView === 'drive' 
                    ? 'text-blue-400' 
                    : 'text-slate-400 group-hover:text-white'
                }`} 
                strokeWidth={1.75} 
              />
              {!isCollapsed && <span className="truncate">Drive Corporativo (GED)</span>}
            </button>
          </div>

          {/* Section: FISCAL & EMPRESAS */}
          <div>
            {!isCollapsed ? (
              <div>
                <button
                  type="button"
                  onClick={() => setIsFiscalOpen(!isFiscalOpen)}
                  className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 hover:text-slate-300 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5">
                    <Briefcase 
                      className="w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-colors shrink-0" 
                      strokeWidth={1.75} 
                    />
                    <span>Fiscal & Empresas</span>
                  </div>
                  <ChevronDown 
                    className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${isFiscalOpen ? 'rotate-180' : ''}`} 
                    strokeWidth={1.75} 
                  />
                </button>

                {isFiscalOpen && (
                  <div className="mt-1 border-l border-slate-800 ml-4 pl-3 space-y-1">
                    {/* Gestão de Empresas */}
                    <button
                      type="button"
                      id="sidebar-btn-company-manager"
                      onClick={() => handleLinkClick(onOpenCompanyManager)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors cursor-pointer group text-left"
                    >
                      <Building2 
                        className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors shrink-0" 
                        strokeWidth={1.75} 
                      />
                      <span className="truncate">Gestão de Empresas</span>
                    </button>

                    {/* Consultar CNPJ */}
                    <button
                      type="button"
                      id="sidebar-btn-company-lookup"
                      onClick={() => handleLinkClick(onOpenCompanyModal)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors cursor-pointer group text-left"
                    >
                      <FileText 
                        className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors shrink-0" 
                        strokeWidth={1.75} 
                      />
                      <span className="truncate">Consultar CNPJ</span>
                    </button>

                    {/* Simulador de Salário */}
                    <button
                      type="button"
                      id="sidebar-btn-salary-calc"
                      onClick={() => handleLinkClick(onOpenSalaryCalculator)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors cursor-pointer group text-left"
                    >
                      <Calculator 
                        className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors shrink-0" 
                        strokeWidth={1.75} 
                      />
                      <span className="truncate">Simulador de Salário</span>
                    </button>

                    {/* Notas Fiscais (Chave 44 Dígitos, Entradas, Saídas e SEFAZ) */}
                    <button
                      type="button"
                      id="sidebar-btn-invoice-emission"
                      onClick={() => handleLinkClick(onOpenInvoiceEmission)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors cursor-pointer group text-left"
                      title="Puxar Notas Fiscais Verdadeiras por Chave de Acesso (44 Dígitos) ou SEFAZ com Certificado A1"
                    >
                      <FileDigit 
                        className="w-4 h-4 text-teal-400/90 group-hover:text-teal-300 transition-colors shrink-0" 
                        strokeWidth={1.75} 
                      />
                      <span className="truncate">Puxar NF-e (Chave 44)</span>
                    </button>

                    {/* Web Services SEFAZ (DF-e Lote: NF-e, CT-e, NFS-e com Certificado A1) */}
                    {onOpenSefazModule && (
                      <button
                        type="button"
                        id="sidebar-btn-sefaz-module"
                        onClick={() => handleLinkClick(onOpenSefazModule)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors cursor-pointer group text-left"
                        title="Web Services da SEFAZ: Consulta Automática por NSU, Certificados Digitais (.pfx) e Download Direto para o GED"
                      >
                        <CloudDownload 
                          className="w-4 h-4 text-emerald-400/90 group-hover:text-emerald-300 transition-colors shrink-0" 
                          strokeWidth={1.75} 
                        />
                        <span className="truncate">Web Services SEFAZ</span>
                      </button>
                    )}

                    {/* Importador SPED Fiscal (Domínio) */}
                    <button
                      type="button"
                      id="sidebar-btn-sped-importer"
                      onClick={() => handleLinkClick(onOpenSpedImporter || (() => {}))}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors cursor-pointer group text-left"
                      title="Importador SPED Fiscal (Domínio)"
                    >
                      <FileText 
                        className="w-4 h-4 text-[#DFB76C] transition-colors shrink-0" 
                        strokeWidth={1.75} 
                      />
                      <span className="truncate">Importador SPED (.txt)</span>
                    </button>

                    {/* Portais Fiscais Externos */}
                    <button
                      type="button"
                      id="sidebar-btn-portals"
                      onClick={() => handleLinkClick(onOpenPortalsDrawer)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors cursor-pointer group text-left"
                    >
                      <Globe 
                        className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors shrink-0" 
                        strokeWidth={1.75} 
                      />
                      <span className="truncate">Portais Fiscais (RFB/e-CAC)</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => handleLinkClick(onOpenCompanyManager)}
                  className="w-full flex items-center justify-center p-2.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/50 transition-colors cursor-pointer group"
                  title="Gestão de Empresas Clientes"
                >
                  <Building2 className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => handleLinkClick(onOpenSalaryCalculator)}
                  className="w-full flex items-center justify-center p-2.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/50 transition-colors cursor-pointer group"
                  title="Simulador de Salário"
                >
                  <Calculator className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors" strokeWidth={1.75} />
                </button>
                {onOpenSefazModule && (
                  <button
                    type="button"
                    onClick={() => handleLinkClick(onOpenSefazModule)}
                    className="w-full flex items-center justify-center p-2.5 rounded-lg text-emerald-400 hover:text-white hover:bg-slate-800/50 transition-colors cursor-pointer group"
                    title="Web Services SEFAZ (DF-e Lote & Certificado A1)"
                  >
                    <CloudDownload className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" strokeWidth={1.75} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleLinkClick(onOpenSpedImporter || (() => {}))}
                  className="w-full flex items-center justify-center p-2.5 rounded-lg text-[#DFB76C] hover:text-white hover:bg-slate-800/50 transition-colors cursor-pointer group"
                  title="Importador SPED Fiscal (Domínio)"
                >
                  <FileText className="w-4 h-4 text-[#DFB76C] group-hover:scale-110 transition-transform" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => handleLinkClick(onOpenPortalsDrawer)}
                  className="w-full flex items-center justify-center p-2.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/50 transition-colors cursor-pointer group"
                  title="Portais Fiscais"
                >
                  <Globe className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors" strokeWidth={1.75} />
                </button>
              </div>
            )}
          </div>

          {/* Section: ADMINISTRAÇÃO (Only for Admins) */}
          {isFullAdmin && (
            <div>
              {!isCollapsed ? (
                <div>
                  <button
                    type="button"
                    onClick={() => setIsAdminOpen(!isAdminOpen)}
                    className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 hover:text-slate-300 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck 
                        className="w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-colors shrink-0" 
                        strokeWidth={1.75} 
                      />
                      <span>Administração</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {pendingUsersCount > 0 && (
                        <span className="text-[10px] font-mono tabular-nums font-bold text-[#DFB76C]">
                          {pendingUsersCount}
                        </span>
                      )}
                      <ChevronDown 
                        className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${isAdminOpen ? 'rotate-180' : ''}`} 
                        strokeWidth={1.75} 
                      />
                    </div>
                  </button>

                  {isAdminOpen && (
                    <div className="mt-1 border-l border-slate-800 ml-4 pl-3 space-y-1">
                      {/* Usuários & Acessos */}
                      <button
                        type="button"
                        id="sidebar-btn-admin-users"
                        onClick={() => handleLinkClick(() => onNavigate('admin', 'users'))}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer group text-left ${
                          activeView === 'admin' && (activeAdminTab === 'users' || activeAdminTab === 'pending' || activeAdminTab === 'matrix')
                            ? 'bg-blue-600/20 text-white border border-blue-500/25'
                            : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Users 
                            className={`w-4 h-4 shrink-0 transition-colors ${
                              activeView === 'admin' && (activeAdminTab === 'users' || activeAdminTab === 'pending' || activeAdminTab === 'matrix')
                                ? 'text-blue-400' 
                                : 'text-slate-400 group-hover:text-blue-400'
                            }`} 
                            strokeWidth={1.75} 
                          />
                          <span className="truncate">Usuários & Acessos</span>
                        </div>
                        {pendingUsersCount > 0 && (
                          <span className="text-[10px] font-mono tabular-nums font-bold text-[#DFB76C]">
                            {pendingUsersCount}
                          </span>
                        )}
                      </button>

                      {/* Mural de Avisos */}
                      <button
                        type="button"
                        id="sidebar-btn-admin-mural"
                        onClick={() => handleLinkClick(() => onNavigate('admin', 'mural'))}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors cursor-pointer group text-left"
                      >
                        <Bell 
                          className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors shrink-0" 
                          strokeWidth={1.75} 
                        />
                        <span className="truncate">Mural de Avisos</span>
                      </button>

                      {/* Controle de Inadimplência */}
                      <button
                        type="button"
                        id="sidebar-btn-admin-inadimplencia"
                        onClick={() => handleLinkClick(() => onNavigate('admin', 'inadimplencia'))}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer group text-left ${
                          activeView === 'admin' && activeAdminTab === 'inadimplencia'
                            ? 'bg-rose-500/15 text-rose-100 border border-rose-500/30'
                            : 'text-slate-300 hover:bg-rose-500/10 hover:text-rose-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <BadgeDollarSign 
                            className={`w-4 h-4 transition-colors shrink-0 ${
                              activeView === 'admin' && activeAdminTab === 'inadimplencia'
                                ? 'text-rose-300'
                                : 'text-rose-400 group-hover:text-rose-300'
                            }`} 
                            strokeWidth={1.75} 
                          />
                          <span className="truncate">Inadimplência</span>
                        </div>
                        {inadimplenciaCount > 0 && (
                          <span className="text-[10px] font-mono tabular-nums font-bold text-rose-300">
                            {inadimplenciaCount}
                          </span>
                        )}
                      </button>

                      {/* Gestão Escala 5x2 (EC 141) */}
                      <button
                        type="button"
                        id="sidebar-btn-admin-escala5x2"
                        onClick={() => handleLinkClick(() => onNavigate('admin', 'escala5x2'))}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer group text-left ${
                          activeView === 'admin' && activeAdminTab === 'escala5x2'
                            ? 'bg-[#DFB76C]/20 text-white border border-[#DFB76C]/40'
                            : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                        }`}
                        title="Painel Administrativo da Transição Escala 5x2 & EC 141"
                      >
                        <Calendar 
                          className={`w-4 h-4 transition-colors shrink-0 ${
                            activeView === 'admin' && activeAdminTab === 'escala5x2'
                              ? 'text-[#DFB76C]'
                              : 'text-[#DFB76C]/85 group-hover:text-[#DFB76C]'
                          }`} 
                          strokeWidth={1.75} 
                        />
                        <span className="truncate">Transição 5x2 (Admin)</span>
                      </button>

                      {/* Relatórios & Auditoria */}
                      <button
                        type="button"
                        id="sidebar-btn-admin-audit"
                        onClick={() => handleLinkClick(() => onNavigate('admin', 'audit'))}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer group text-left ${
                          activeView === 'admin' && activeAdminTab === 'audit'
                            ? 'bg-blue-600/20 text-white border border-blue-500/25'
                            : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                        }`}
                      >
                        <ScrollText 
                          className={`w-4 h-4 transition-colors shrink-0 ${
                            activeView === 'admin' && activeAdminTab === 'audit'
                              ? 'text-blue-400'
                              : 'text-slate-400 group-hover:text-blue-400'
                          }`} 
                          strokeWidth={1.75} 
                        />
                        <span className="truncate">Relatórios & Auditoria</span>
                      </button>

                      {/* Identidade Visual */}
                      <button
                        type="button"
                        id="sidebar-btn-admin-background"
                        onClick={() => handleLinkClick(onOpenBackgroundModal)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer group text-left ${
                          activeView === 'admin' && activeAdminTab === 'appearance'
                            ? 'bg-blue-600/20 text-white border border-blue-500/25'
                            : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                        }`}
                      >
                        <Palette 
                          className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors shrink-0" 
                          strokeWidth={1.75} 
                        />
                        <span className="truncate">Identidade Visual (Login)</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => handleLinkClick(() => onNavigate('admin'))}
                    className={`w-full flex items-center justify-center p-2.5 rounded-lg transition-colors cursor-pointer relative group ${
                      activeView === 'admin'
                        ? 'bg-blue-600/20 text-blue-400 border border-blue-500/25'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                    }`}
                    title="Administração & RBAC"
                  >
                    <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Section: DOCUMENTAÇÃO */}
          <div className="space-y-1">
            <button
              type="button"
              id="sidebar-btn-manual"
              onClick={() => handleLinkClick(onOpenManualModal)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors cursor-pointer group text-left"
              title="Manual de Operações e Documentação"
            >
              <BookOpen 
                className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors shrink-0" 
                strokeWidth={1.75} 
              />
              {!isCollapsed && <span className="truncate">Manual / Documentação</span>}
            </button>

            <button
              type="button"
              id="sidebar-btn-escala-ec141"
              onClick={() => handleLinkClick(onOpenEscalaModal)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors cursor-pointer group text-left"
              title="Guia Fim da Escala 6x1 & EC 141"
            >
              <Calendar 
                className="w-4 h-4 text-[#DFB76C] group-hover:scale-110 transition-transform shrink-0" 
                strokeWidth={1.75} 
              />
              {!isCollapsed && <span className="truncate">Escala 6x1 & EC 141</span>}
            </button>
          </div>

          {/* Section: LIXEIRA & BACKUP (RECYCLE BIN) */}
          {onOpenRecycleBin && (
            <div>
              <button
                type="button"
                id="sidebar-btn-recycle-bin"
                onClick={() => handleLinkClick(onOpenRecycleBin)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-rose-500/10 hover:text-rose-300 transition-colors cursor-pointer group text-left"
                title="Lixeira do GED • Backup e Recuperação Segura"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Trash2 
                    className="w-4 h-4 text-rose-400 group-hover:text-rose-300 transition-colors shrink-0" 
                    strokeWidth={1.75} 
                  />
                  {!isCollapsed && <span className="truncate">Lixeira (Backup)</span>}
                </div>
                {!isCollapsed && trashCount > 0 && (
                  <span className="text-[10px] font-mono tabular-nums font-bold text-rose-300">
                    {trashCount}
                  </span>
                )}
              </button>
            </div>
          )}

        </div>

        {/* Bottom Footer: User Profile Card & Logout */}
        <div className="p-3 pb-6 sm:pb-3 border-t border-slate-800/80 bg-[#070e1e] shrink-0 sticky bottom-0 z-20">
          {!isCollapsed ? (
            <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-xs">
              {/* User Avatar + Name + Role */}
              <div 
                onClick={() => handleLinkClick(() => onOpenProfileModal('profile'))}
                className="flex items-center gap-2.5 min-w-0 cursor-pointer group flex-1"
                title="Meu Perfil & Segurança"
              >
                <div className="relative w-8 h-8 rounded-lg overflow-hidden shrink-0 ring-1 ring-slate-700 shadow-xs bg-slate-800 text-white flex items-center justify-center font-bold text-xs">
                  <UserAvatar
                    src={currentUser.avatar_url}
                    name={currentUser.full_name}
                    fallbackClassName="w-full h-full bg-slate-800 text-white font-bold text-xs flex items-center justify-center"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-200 group-hover:text-white transition-colors truncate leading-tight">
                    {currentUser.full_name}
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mt-0.5 truncate leading-none">
                    {currentUser.role === 'admin' ? 'Admin' : currentUser.sector || 'Leitor'}
                  </p>
                </div>
              </div>

              {/* Action: Logout Button */}
              <button
                type="button"
                id="sidebar-logout-btn"
                onClick={onLogout}
                className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-rose-400 hover:bg-rose-950/40 active:bg-rose-950/60 border border-slate-700/60 hover:border-rose-900/60 transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 text-xs font-medium"
                title="Encerrar Sessão"
                aria-label="Sair da conta"
              >
                <LogOut className="w-4 h-4 text-rose-400 shrink-0" strokeWidth={1.75} />
                <span>Sair</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => handleLinkClick(() => onOpenProfileModal('profile'))}
                className="relative w-8 h-8 rounded-lg overflow-hidden shrink-0 ring-1 ring-slate-700 shadow-xs bg-slate-800 text-white flex items-center justify-center font-bold text-xs cursor-pointer"
                title={currentUser.full_name}
              >
                <UserAvatar
                  src={currentUser.avatar_url}
                  name={currentUser.full_name}
                  fallbackClassName="w-full h-full bg-slate-800 text-white font-bold text-xs flex items-center justify-center"
                />
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="p-2 rounded-lg text-slate-300 hover:text-rose-400 hover:bg-rose-950/40 active:bg-rose-950/60 border border-slate-700/60 hover:border-rose-900/60 transition-colors cursor-pointer"
                title="Encerrar Sessão"
                aria-label="Sair da conta"
              >
                <LogOut className="w-4 h-4 text-rose-400" strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
