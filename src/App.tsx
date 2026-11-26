import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { PortalsDrawer } from './components/PortalsDrawer';
import { AuthModal } from './components/AuthModal';
import { AdminPanel } from './components/AdminPanel';
import { FileManager } from './components/FileManager';
import { FileUploadModal } from './components/FileUploadModal';
import { PdfViewerModal } from './components/PdfViewerModal';
import { SqlSchemaViewerModal } from './components/SqlSchemaViewerModal';
import { ProfileModal } from './components/ProfileModal';
import { FirstAccessModal } from './components/FirstAccessModal';
import { LgpdTermsModal } from './components/LgpdTermsModal';
import { BackgroundModal } from './components/BackgroundModal';
import { PasswordConfirmModal } from './components/PasswordConfirmModal';
import { CompanyConsultModal } from './components/CompanyConsultModal';
import { CompanyManagerModal } from './components/CompanyManagerModal';
import { InvoiceEmissionView } from './components/InvoiceEmissionView';
import { SefazWebServiceModule } from './components/SefazWebServiceModule';
import { UserManualModal } from './components/UserManualModal';
import { SalaryCalculatorModal } from './components/SalaryCalculatorModal';
import { SpedImporterModal } from './components/SpedImporterModal';
import { RecycleBinModal } from './components/RecycleBinModal';
import { EscalaEC141Modal } from './components/EscalaEC141Modal';
import { MvrjAssistantWidget } from './components/MvrjAssistantWidget';
import { UserAvatar, normalizeAvatarUrl } from './components/UserAvatar';
import { ToastContainer } from './components/ToastContainer';
import { showToast } from './lib/toast';
import { ShieldCheck, Menu } from 'lucide-react';
import { 
  UserProfile, 
  UserRole, 
  UserStatus, 
  Folder, 
  DocumentFile, 
  FolderPermission, 
  PermissionLevel, 
  AuditLog, 
  Sector,
  StorageMetrics,
  SiteBackgroundConfig,
  AuthHeaderConfig
} from './types';
import { 
  INITIAL_PROFILES, 
  INITIAL_FOLDERS, 
  INITIAL_FILES, 
  INITIAL_FOLDER_PERMISSIONS, 
  INITIAL_AUDIT_LOGS 
} from './lib/mock-data';
import { 
  getSiteBackgroundConfig, 
  getAuthHeaderConfig, 
  DEFAULT_AUTH_HEADER_CONFIG,
  fetchFoldersFromApi,
  fetchFilesFromApi,
  fetchTrashItemsFromApi,
  fetchAuditLogsFromApi,
  fetchFolderPermissionsFromApi,
  createFolderInApi,
  updateFolderInApi,
  deleteFolderInApi,
  deleteFileInApi,
  updateFileInApi,
  saveAuditLogInApi,
  saveFolderPermissionToApi,
  fetchSystemStatusFromApi,
  fetchProfilesFromApi
} from './lib/storage-service';
import { fetchInadimplenciaData, subscribeInadimplenciaSync } from './lib/inadimplencia-service';
import {
  getEscalaAlertSettings,
  getUpcomingCriticalMilestones,
  loadCollaboratorTransitions,
  getPendingCriticalCollaborators,
  formatCountdownLabel,
} from './lib/escala5x2-service';
import { getAuthHeaders, getStoredSessionToken, issueServerSessionToken, saveSessionCredentials } from './lib/auth-session';
import { getSupabase } from './lib/supabase';

export default function App() {
  // Profiles & Auth State (Prioritizing Evandro as Master Administrator)
  const [profiles, setProfiles] = useState<UserProfile[]>(() => {
    const saved = localStorage.getItem('mvrj_profiles');
    let loaded: UserProfile[] = saved ? JSON.parse(saved) : [];
    
    // Merge with INITIAL_PROFILES if missing
    INITIAL_PROFILES.forEach(ip => {
      if (!loaded.find(p => p.id === ip.id || p.email.toLowerCase() === ip.email.toLowerCase())) {
        loaded.push(ip);
      }
    });
    
    // Assegura que evandro230655@gmail.com sempre existe como Administrador ativo
    const evandroExists1 = loaded.find(p => p.email.toLowerCase() === 'evandro230655@gmail.com');
    if (!evandroExists1) {
      loaded.push({
        id: '57e1d483-669b-4791-b09e-7496570e63ea',
        email: 'evandro230655@gmail.com',
        full_name: 'Evandro (Administrador Geral)',
        sector: 'Diretoria',
        role: 'admin',
        status: 'active',
        avatar_url: '/api/r2/avatar/57e1d483-669b-4791-b09e-7496570e63ea.webp',
        first_access_completed: false,
        created_at: '2026-01-01T08:00:00Z',
        updated_at: '2026-01-01T08:00:00Z',
      });
    }
    
    loaded = loaded.map(p => {
      const email = p.email.toLowerCase();
      if (email === 'evandro230655@gmail.com' || email === 'evandro132213@gmail.com') {
        return { ...p, role: 'admin', status: 'active' };
      }
      return p;
    });
    
    return loaded;
  });

  const [deletedEmails, setDeletedEmails] = useState<string[]>([]);

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      const sessionToken = sessionStorage.getItem('mvrj_session_token') || localStorage.getItem('mvrj_session_token');
      const savedUserStr = sessionStorage.getItem('mvrj_session_user') || localStorage.getItem('mvrj_session_user');
      if (sessionToken && savedUserStr) {
        const parsed = JSON.parse(savedUserStr) as UserProfile;
        const isMaster = parsed && (parsed.email.toLowerCase() === 'evandro230655@gmail.com' || parsed.email.toLowerCase() === 'evandro132213@gmail.com');

        // Check if user is active (not pending or blocked or rejected)
        if (parsed && (parsed.status === 'active' || parsed.status === 'approved' || isMaster)) {
          try {
            const savedProfiles = localStorage.getItem('mvrj_profiles');
            if (savedProfiles) {
              const plist = JSON.parse(savedProfiles) as UserProfile[];
              const match = plist.find(p => p.id === parsed.id || p.email.toLowerCase() === parsed.email.toLowerCase());
              // Se o perfil foi excluído da lista de perfis salvos, não restaurar sessão
              if (!match && !isMaster) {
                sessionStorage.removeItem('mvrj_session_user');
                sessionStorage.removeItem('mvrj_session_token');
                localStorage.removeItem('mvrj_session_user');
                localStorage.removeItem('mvrj_session_token');
                return null;
              }
              if (match && match.avatar_url) {
                parsed.avatar_url = normalizeAvatarUrl(match.avatar_url);
              } else if (parsed.avatar_url) {
                parsed.avatar_url = normalizeAvatarUrl(parsed.avatar_url);
              }
            }
          } catch {}
          parsed.avatar_url = normalizeAvatarUrl(parsed.avatar_url);
          return parsed;
        }
      }
    } catch {}
    // Mandatory: No automatic login or default mock user
    return null;
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(() => {
    const sessionToken = sessionStorage.getItem('mvrj_session_token') || localStorage.getItem('mvrj_session_token');
    const savedUserStr = sessionStorage.getItem('mvrj_session_user') || localStorage.getItem('mvrj_session_user');
    return !sessionToken || !savedUserStr;
  });

  const [uploadTargetFolderId, setUploadTargetFolderId] = useState<string | null>(null);

  // Data State
  const [folders, setFolders] = useState<Folder[]>([]);

  const [files, setFiles] = useState<DocumentFile[]>([]);

  const [folderPermissions, setFolderPermissions] = useState<FolderPermission[]>([]);

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isInitialDataLoading, setIsInitialDataLoading] = useState(true);

  // Track timestamp of recent folder operations to prevent sync race conditions
  const lastFolderActionRef = useRef<number>(0);

  // Navigation & Modals
  const [activeView, setActiveView] = useState<'drive' | 'admin'>('drive');
  const [adminInitialTab, setAdminInitialTab] = useState<'pending' | 'matrix' | 'users' | 'audit' | 'appearance' | 'inadimplencia' | 'escala5x2'>('pending');
  const [inadimplenciaCount, setInadimplenciaCount] = useState(0);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isSqlModalOpen, setIsSqlModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState<'profile' | 'security'>('profile');
  const [isFirstAccessModalOpen, setIsFirstAccessModalOpen] = useState(false);
  const [isLgpdModalOpen, setIsLgpdModalOpen] = useState(false);
  const [isBackgroundModalOpen, setIsBackgroundModalOpen] = useState(false);
  const [backgroundModalTab, setBackgroundModalTab] = useState<'site-background' | 'auth-header'>('site-background');
  const [viewingFile, setViewingFile] = useState<DocumentFile | null>(null);

  // Site Background Configuration State (Admin-customizable)
  const [siteBackgroundConfig, setSiteBackgroundConfig] = useState<SiteBackgroundConfig>(() => {
    const saved = localStorage.getItem('mvrj_background_config');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return {
      enabled: false,
      imageUrl: '',
      presetId: 'none',
      opacity: 25,
      blur: 0,
      overlayType: 'light',
      overlayOpacity: 40,
      position: 'cover',
    };
  });

  // Enforce Dark Corporate Theme across the dark-navy GED shell
  useEffect(() => {
    document.documentElement.classList.add('dark');
    try {
      localStorage.setItem('ged-theme-mode', 'dark');
    } catch {}
  }, [siteBackgroundConfig.overlayType]);

  // CNPJ & Company Consultation Modal State
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [isCompanyManagerOpen, setIsCompanyManagerOpen] = useState(false);
  const [isInvoiceEmissionOpen, setIsInvoiceEmissionOpen] = useState(false);
  const [isSefazModuleOpen, setIsSefazModuleOpen] = useState(false);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [isEscalaModalOpen, setIsEscalaModalOpen] = useState(false);
  const [isSalaryCalculatorOpen, setIsSalaryCalculatorOpen] = useState(false);
  const [isSpedImporterOpen, setIsSpedImporterOpen] = useState(false);
  const [isRecycleBinOpen, setIsRecycleBinOpen] = useState(false);
  const [trashCount, setTrashCount] = useState(0);
  const [isPortalsDrawerOpen, setIsPortalsDrawerOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [companySearchQuery, setCompanySearchQuery] = useState('');
  const [driveFilterSearch, setDriveFilterSearch] = useState('');

  const refreshTrashCount = useCallback(() => {
    fetchTrashItemsFromApi().then(items => {
      if (Array.isArray(items)) {
        setTrashCount(items.length);
      }
    }).catch(() => {});
  }, []);

  const refreshInadimplenciaCount = useCallback(() => {
    fetchInadimplenciaData()
      .then((data) => {
        if (data?.summary) {
          setInadimplenciaCount(data.summary.totalActiveCount || 0);
        }
      })
      .catch(() => {});
  }, []);

  // Lembrete automático via toast sobre datas críticas de transição para escala 5x2 (EC 141)
  useEffect(() => {
    if (!currentUser) return;
    const isAuthorized =
      currentUser.status === 'active' || currentUser.status === 'approved';
    const isAdminOrDp =
      currentUser.role === 'admin' ||
      (currentUser.role as string) === 'ADMIN' ||
      currentUser.sector === 'Diretoria' ||
      currentUser.sector === 'Departamento Pessoal';

    if (!isAuthorized || !isAdminOrDp) return;

    try {
      if (sessionStorage.getItem('mvrj_escala5x2_toast_sent') === '1') return;
      const settings = getEscalaAlertSettings();
      if (!settings.autoToastEnabled) return;

      const upcoming = getUpcomingCriticalMilestones(settings.alertThresholdDays);
      if (upcoming.length === 0) return;

      const transitions = loadCollaboratorTransitions(profiles);
      const pendingCollabs = getPendingCriticalCollaborators(profiles, transitions, settings.alertThresholdDays);
      const nearest = upcoming[0];

      const timer = setTimeout(() => {
        const collabPart =
          pendingCollabs.length > 0
            ? ` ${pendingCollabs.length} colaborador(es) com aditivo/S-2206 pendente.`
            : '';
        showToast(
          `Transição 5x2 (EC 141): ${nearest.dateLabel} (${formatCountdownLabel(nearest.daysRemaining)}) — ${nearest.shortTitle}.${collabPart}`,
          nearest.daysRemaining <= 7 ? 'warning' : 'info',
          { title: 'Lembrete Crítico · Escala 5x2', duration: 7500 }
        );
        try {
          sessionStorage.setItem('mvrj_escala5x2_toast_sent', '1');
        } catch {}
      }, 1200);

      return () => clearTimeout(timer);
    } catch {}
  }, [currentUser, profiles]);

  useEffect(() => {
    if (!currentUser || (currentUser.role !== 'admin' && currentUser.sector !== 'Diretoria')) return;
    let cancelled = false;
    const ensureSessionAndRefresh = async () => {
      const existingToken = getStoredSessionToken();
      if (!existingToken || !existingToken.includes('.')) {
        await issueServerSessionToken(currentUser);
      }
      if (!cancelled) {
        refreshInadimplenciaCount();
      }
    };
    ensureSessionAndRefresh();
    const unsub = subscribeInadimplenciaSync(() => {
      refreshInadimplenciaCount();
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [currentUser, refreshInadimplenciaCount]);

  const handleNavigateHome = () => {
    setActiveView('drive');
    setDriveFilterSearch('');
    setUploadTargetFolderId(null);
  };

  const handleUpdateFile = async (fileId: string, updates: Partial<DocumentFile>) => {
    // 1. Atualização otimista no estado local
    setFiles(prev => prev.map(f => f.id === fileId ? { ...f, ...updates, updated_at: new Date().toISOString() } : f));

    // 2. Persistência no backend e Supabase
    try {
      await updateFileInApi(fileId, updates);
    } catch (err: any) {
      console.warn('Erro ao atualizar metadados do arquivo:', err);
    }
  };

  const handleOpenCompanyModal = (initialQuery?: string) => {
    setCompanySearchQuery(initialQuery || '');
    setIsCompanyModalOpen(true);
  };

  const handleFilterGedByCompany = (searchTerm: string) => {
    setDriveFilterSearch(searchTerm);
    setActiveView('drive');
  };

  // Login Card Header Configuration State (Admin-customizable)
  const [authHeaderConfig, setAuthHeaderConfig] = useState<AuthHeaderConfig>(() => {
    const saved = localStorage.getItem('mvrj_auth_header_config');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.bgImageUrl?.includes('accounting_office')) {
          parsed.bgImageUrl = '';
          parsed.bgType = 'gradient';
          localStorage.setItem('mvrj_auth_header_config', JSON.stringify({ ...DEFAULT_AUTH_HEADER_CONFIG, ...parsed }));
        }
        return { ...DEFAULT_AUTH_HEADER_CONFIG, ...parsed };
      } catch {}
    }
    return DEFAULT_AUTH_HEADER_CONFIG;
  });

  const handleOpenProfileModal = (tab: 'profile' | 'security' = 'profile') => {
    setProfileModalTab(tab);
    setIsProfileModalOpen(true);
  };

  // Cloudflare R2 Status from Backend
  const [r2Status, setR2Status] = useState<{ isConfigured: boolean; bucketName: string; mode: string }>({
    isConfigured: false,
    bucketName: 'mvrjcontabil-ged',
    mode: 'SECURE_SANDBOX_SIMULATION',
  });

  // Real-time Storage Usage Metrics (Used vs. Free)
  const [storageMetrics, setStorageMetrics] = useState<StorageMetrics | null>(null);
  const [pendingDeleteAction, setPendingDeleteAction] = useState<{
    type: 'file' | 'folder' | 'user';
    id: string;
    name?: string;
    action: () => void;
  } | null>(null);

  const fetchStorageMetrics = useCallback(() => {
    fetch(`/api/storage/metrics?t=${Date.now()}`)
      .then(res => res.json())
      .then(data => {
        if (data && !data.error) {
          setStorageMetrics(data);
        }
      })
      .catch(err => console.log('Storage metrics fetch err:', err));
  }, []);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('mvrj_profiles', JSON.stringify(profiles));
  }, [profiles]);

  useEffect(() => {
    localStorage.setItem('mvrj_folders', JSON.stringify(folders));
  }, [folders]);

  useEffect(() => {
    localStorage.setItem('mvrj_files', JSON.stringify(files));
  }, [files]);

  useEffect(() => {
    localStorage.setItem('mvrj_folder_perms', JSON.stringify(folderPermissions));
  }, [folderPermissions]);

  useEffect(() => {
    localStorage.setItem('mvrj_audit_logs', JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem('mvrj_background_config', JSON.stringify(siteBackgroundConfig));
  }, [siteBackgroundConfig]);

  useEffect(() => {
    localStorage.setItem('mvrj_auth_header_config', JSON.stringify(authHeaderConfig));
  }, [authHeaderConfig]);

  // Global scroll lock when any modal, drawer, or dialog is open
  const isAnyModalOpen = 
    isUploadModalOpen || 
    isSqlModalOpen || 
    isProfileModalOpen || 
    isFirstAccessModalOpen || 
    isLgpdModalOpen || 
    isBackgroundModalOpen || 
    viewingFile !== null || 
    isCompanyModalOpen || 
    isCompanyManagerOpen || 
    isInvoiceEmissionOpen || 
    isManualModalOpen || 
    pendingDeleteAction !== null;

  useEffect(() => {
    if (isAnyModalOpen) {
      const scrollY = window.scrollY;
      const originalOverflow = document.body.style.overflow;
      const originalPosition = document.body.style.position;
      const originalTop = document.body.style.top;
      const originalWidth = document.body.style.width;
      const originalTouchAction = document.body.style.touchAction;
      const originalHtmlOverflow = document.documentElement.style.overflow;

      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.body.style.touchAction = 'none';

      return () => {
        document.documentElement.style.overflow = originalHtmlOverflow;
        document.body.style.overflow = originalOverflow;
        document.body.style.position = originalPosition;
        document.body.style.top = originalTop;
        document.body.style.width = originalWidth;
        document.body.style.touchAction = originalTouchAction;
        window.scrollTo(0, scrollY);
      };
    }
  }, [isAnyModalOpen]);

  // Fetch backend R2 status and real-time storage metrics on load
  useEffect(() => {
    fetch('/api/r2/status')
      .then(res => res.json())
      .then(data => {
        if (data) setR2Status(data);
      })
      .catch(err => console.log('Backend status check:', err));

    // Fetch site background customization from server (only update if actually changed)
    getSiteBackgroundConfig()
      .then(bgConfig => {
        if (bgConfig) {
          setSiteBackgroundConfig(prev => {
            if (
              prev.enabled === bgConfig.enabled &&
              prev.imageUrl === bgConfig.imageUrl &&
              prev.opacity === bgConfig.opacity &&
              prev.blur === bgConfig.blur &&
              prev.overlayType === bgConfig.overlayType &&
              prev.overlayOpacity === bgConfig.overlayOpacity &&
              prev.position === bgConfig.position
            ) {
              return prev;
            }
            return bgConfig;
          });
        }
      })
      .catch(err => console.log('Erro ao carregar fundo do site:', err));

    // Fetch auth modal header customization from server (only update if actually changed)
    getAuthHeaderConfig()
      .then(authConfig => {
        if (authConfig) {
          setAuthHeaderConfig(prev => {
            if (
              prev.gradientPreset === authConfig.gradientPreset &&
              prev.logoType === authConfig.logoType &&
              prev.logoImageUrl === authConfig.logoImageUrl &&
              prev.iconName === authConfig.iconName &&
              prev.showIcon === authConfig.showIcon &&
              prev.showTitle === authConfig.showTitle &&
              prev.showSubtitle === authConfig.showSubtitle
            ) {
              return prev;
            }
            return authConfig;
          });
        }
      })
      .catch(err => console.log('Erro ao carregar cabeçalho de login:', err));

    // Background sync to keep folders, files and profiles in sync in real time across all devices and tabs
    let isSyncing = false;
    const syncData = async () => {
      if (isSyncing) return;
      isSyncing = true;
      try {
        const [apiFolders, apiFiles] = await Promise.all([
          fetchFoldersFromApi().catch(() => null),
          fetchFilesFromApi().catch(() => null),
        ]);

        if (apiFolders && Array.isArray(apiFolders)) {
          setFolders(prev => {
            const prevIds = new Set(prev.map(p => p.id));
            const apiIds = new Set(apiFolders.map(p => p.id));
            const hasDifferences = prev.length !== apiFolders.length || 
              apiFolders.some(f => !prevIds.has(f.id)) || 
              prev.some(f => !apiIds.has(f.id)) ||
              prev.some((f, idx) => f.name !== apiFolders[idx]?.name || f.parent_id !== apiFolders[idx]?.parent_id);
            if (hasDifferences) {
              return apiFolders;
            }
            return prev;
          });
          try {
            localStorage.setItem('mvrj_folders', JSON.stringify(apiFolders));
          } catch {}
        }

        if (apiFiles && Array.isArray(apiFiles)) {
          setFiles(prev => {
            const prevIds = new Set(prev.map(p => p.id));
            const apiIds = new Set(apiFiles.map(p => p.id));
            const hasDifferences = prev.length !== apiFiles.length || 
              apiFiles.some(f => !prevIds.has(f.id)) || 
              prev.some(f => !apiIds.has(f.id)) ||
              prev.some((f, idx) => f.updated_at !== apiFiles[idx]?.updated_at || f.name !== apiFiles[idx]?.name || f.folder_id !== apiFiles[idx]?.folder_id);
            if (hasDifferences) {
              return apiFiles;
            }
            return prev;
          });
          try {
            localStorage.setItem('mvrj_files', JSON.stringify(apiFiles));
          } catch {}
        }

        // Sincronizar contador da lixeira (backup de recuperação)
        fetchTrashItemsFromApi().then(items => {
          if (Array.isArray(items)) setTrashCount(items.length);
        }).catch(() => {});
      } finally {
        isSyncing = false;
      }
    };

    // BroadcastChannel for instant cross-tab sync in the browser
    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('mvrj_realtime_sync');
        bc.onmessage = (event) => {
          if (event.data?.type === 'USER_DELETED') {
            const { userId, email } = event.data;
            setCurrentUser(prevUser => {
              if (prevUser && (prevUser.id === userId || (email && prevUser.email.toLowerCase() === email.toLowerCase()))) {
                const isMaster = prevUser.email.toLowerCase() === 'evandro230655@gmail.com' || prevUser.email.toLowerCase() === 'evandro132213@gmail.com';
                if (!isMaster) {
                  try {
                    sessionStorage.removeItem('mvrj_session_user');
                    sessionStorage.removeItem('mvrj_session_token');
                    localStorage.removeItem('mvrj_session_user');
                    localStorage.removeItem('mvrj_session_token');
                  } catch {}
                  setIsProfileModalOpen(false);
                  setIsFirstAccessModalOpen(false);
                  setIsUploadModalOpen(false);
                  setIsBackgroundModalOpen(false);
                  setIsCompanyModalOpen(false);
                  setIsCompanyManagerOpen(false);
                  setIsInvoiceEmissionOpen(false);
                  setIsManualModalOpen(false);
                  setIsAuthModalOpen(true);
                  return null;
                }
              }
              return prevUser;
            });
            syncProfiles();
          } else if (event.data?.type === 'SYNC_ALL' || event.data?.type === 'SYNC_FILES') {
            syncData();
            fetchStorageMetrics();
            syncProfiles();
          }
        };
      }
    } catch {}

    // Profiles sync from API with proper JSON and status validation
    const syncProfiles = async () => {
      try {
        const res = await fetch('/api/profiles');
        if (!res.ok) return;
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) return;

        const data = await res.json();
        if (data && Array.isArray(data.profiles)) {
          setProfiles(data.profiles);
          try {
            localStorage.setItem('mvrj_profiles', JSON.stringify(data.profiles));
          } catch {}

          if (Array.isArray(data.deletedEmails)) {
            setDeletedEmails(data.deletedEmails);
          }

          setCurrentUser(prevUser => {
            if (!prevUser) return prevUser;
            const isMaster = prevUser.email.toLowerCase() === 'evandro230655@gmail.com' || prevUser.email.toLowerCase() === 'evandro132213@gmail.com';

            const match = data.profiles.find((p: UserProfile) => 
              p.email.toLowerCase() === prevUser.email.toLowerCase() || p.id === prevUser.id
            );

            // 1. Se o usuário NÃO for encontrado na lista de perfis do servidor:
            // Isso indica que o usuário foi EXCLUÍDO pelo administrador!
            if (!match) {
              if (!isMaster) {
                console.warn(`[Acesso Revogado] Usuário ${prevUser.email} foi excluído pelo administrador. Revogando sessão e acesso ao perfil imediatamente.`);
                try {
                  sessionStorage.removeItem('mvrj_session_user');
                  sessionStorage.removeItem('mvrj_session_token');
                  localStorage.removeItem('mvrj_session_user');
                  localStorage.removeItem('mvrj_session_token');
                } catch {}
                setIsProfileModalOpen(false);
                setIsFirstAccessModalOpen(false);
                setIsUploadModalOpen(false);
                setIsBackgroundModalOpen(false);
                setIsCompanyModalOpen(false);
                setIsCompanyManagerOpen(false);
                setIsInvoiceEmissionOpen(false);
                setIsManualModalOpen(false);
                setIsAuthModalOpen(true);
                return null;
              }
              return prevUser;
            }

            // 2. Se o status do usuário não for 'active' ou 'approved', bloquear acesso imediatamente
            if (match.status !== 'active' && match.status !== 'approved') {
              if (!isMaster) {
                console.warn(`[Acesso Restrito] Usuário ${prevUser.email} com status '${match.status}'. Revogando sessão e acesso.`);
                try {
                  sessionStorage.removeItem('mvrj_session_user');
                  sessionStorage.removeItem('mvrj_session_token');
                  localStorage.removeItem('mvrj_session_user');
                  localStorage.removeItem('mvrj_session_token');
                } catch {}
                setIsProfileModalOpen(false);
                setIsFirstAccessModalOpen(false);
                setIsUploadModalOpen(false);
                setIsBackgroundModalOpen(false);
                setIsCompanyModalOpen(false);
                setIsCompanyManagerOpen(false);
                setIsInvoiceEmissionOpen(false);
                setIsManualModalOpen(false);
                setIsAuthModalOpen(true);
                return null;
              }
            }

            const resolvedAvatar = normalizeAvatarUrl(match.avatar_url) || normalizeAvatarUrl(prevUser.avatar_url);

            // Se nenhum atributo relevante mudou, manter a mesma referência para evitar re-renderizações desnecessárias
            if (
              match.id === prevUser.id &&
              match.full_name === prevUser.full_name &&
              match.role === prevUser.role &&
              match.status === prevUser.status &&
              match.sector === prevUser.sector &&
              resolvedAvatar === prevUser.avatar_url
            ) {
              return prevUser;
            }

            const updated: UserProfile = {
              ...prevUser,
              id: match.id || prevUser.id,
              full_name: match.full_name || prevUser.full_name,
              role: match.role || prevUser.role,
              status: match.status || prevUser.status,
              sector: match.sector || prevUser.sector,
              avatar_url: resolvedAvatar,
            };
            if (resolvedAvatar !== prevUser.avatar_url || match.full_name !== prevUser.full_name || match.role !== prevUser.role) {
              try {
                sessionStorage.setItem('mvrj_session_user', JSON.stringify(updated));
                localStorage.setItem('mvrj_session_user', JSON.stringify(updated));
              } catch {}
            }
            return updated;
          });
        }
      } catch (err) {
        // Silencioso para não poluir o console com erros de rede transitórios
      }
    };

    // Initial load
    Promise.allSettled([
      fetchFoldersFromApi().then(apiFolders => {
        if (apiFolders && Array.isArray(apiFolders)) {
          setFolders(apiFolders);
        }
      }),
      fetchFilesFromApi().then(apiFiles => {
        if (apiFiles && Array.isArray(apiFiles)) {
          setFiles(apiFiles);
        }
      }),
    ]).finally(() => {
      setIsInitialDataLoading(false);
    });

    fetchAuditLogsFromApi().then(apiLogs => {
      if (apiLogs && apiLogs.length > 0) setAuditLogs(apiLogs);
    }).catch(() => {});

    fetchFolderPermissionsFromApi().then(apiPerms => {
      if (apiPerms && apiPerms.length > 0) setFolderPermissions(apiPerms);
    }).catch(() => {});

    fetchStorageMetrics();
    syncProfiles();
    refreshTrashCount();

    // Intervals otimizados para Vercel/Serverless (30s pastas/arquivos, 45s perfis, 60s métricas)
    // Pausam automaticamente quando a aba está oculta e sincronizam instantaneamente ao retornar
    const runVisibleSyncData = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      syncData();
    };
    const runVisibleSyncProfiles = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      syncProfiles();
    };
    const runVisibleMetrics = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      fetchStorageMetrics();
    };

    const syncInterval = setInterval(runVisibleSyncData, 30000);
    const profilesInterval = setInterval(runVisibleSyncProfiles, 45000);
    const metricsInterval = setInterval(runVisibleMetrics, 60000);

    let lastVisibilityRefreshAt = Date.now();
    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastVisibilityRefreshAt < 5000) return;
      lastVisibilityRefreshAt = now;
      syncData();
      syncProfiles();
      fetchStorageMetrics();
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', handleVisibilityOrFocus);
      window.addEventListener('online', handleVisibilityOrFocus);
    }

    // Canal global de sincronização do GED
    const supabaseClient = getSupabase();
    const gedSyncChannel = supabaseClient
      ?.channel('ged-database-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        (payload: any) => {
          if (payload.eventType === 'DELETE') {
            const delId = payload.old?.id;
            const delEmail = payload.old?.email?.toLowerCase();
            setCurrentUser(prevUser => {
              if (prevUser && (prevUser.id === delId || (delEmail && prevUser.email.toLowerCase() === delEmail))) {
                const isMaster = prevUser.email.toLowerCase() === 'evandro230655@gmail.com' || prevUser.email.toLowerCase() === 'evandro132213@gmail.com';
                if (!isMaster) {
                  try {
                    sessionStorage.removeItem('mvrj_session_user');
                    sessionStorage.removeItem('mvrj_session_token');
                    localStorage.removeItem('mvrj_session_user');
                    localStorage.removeItem('mvrj_session_token');
                  } catch {}
                  setIsProfileModalOpen(false);
                  setIsFirstAccessModalOpen(false);
                  setIsUploadModalOpen(false);
                  setIsAuthModalOpen(true);
                  return null;
                }
              }
              return prevUser;
            });
          }
          syncProfiles();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'folders' },
        (payload: any) => {
          if (payload.eventType === 'INSERT') {
            setFolders((prev) => [payload.new, ...prev]);
          } else if (payload.eventType === 'UPDATE') {
            setFolders((prev) => prev.map((f) => f.id === payload.new.id ? payload.new : f));
          } else if (payload.eventType === 'DELETE') {
            // Some imediatamente da tela de todos os usuários
            setFolders((prev) => prev.filter((f) => f.id !== payload.old.id));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'documents' },
        (payload: any) => {
          if (payload.eventType === 'INSERT') {
            setFiles((prev) => [payload.new, ...prev]);
          } else if (payload.eventType === 'UPDATE') {
            setFiles((prev) => prev.map((d) => d.id === payload.new.id ? payload.new : d));
          } else if (payload.eventType === 'DELETE') {
            // Some imediatamente da tela de todos os usuários
            setFiles((prev) => prev.filter((d) => d.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      clearInterval(syncInterval);
      clearInterval(profilesInterval);
      clearInterval(metricsInterval);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleVisibilityOrFocus);
        window.removeEventListener('online', handleVisibilityOrFocus);
      }
      if (bc) {
        try { bc.close(); } catch {}
      }
      if (gedSyncChannel) {
        supabaseClient?.removeChannel(gedSyncChannel);
      }
    };
  }, []);

  // Permission Checker (Mirrors PostgreSQL RLS function public.has_folder_permission)
  const checkFolderPermission = (folderId: string, minLevel: PermissionLevel): boolean => {
    if (!currentUser) return false;
    // Usuários com status 'active' ou 'approved' possuem acesso liberado
    if (currentUser.status !== 'active' && currentUser.status !== 'approved') return false;
    
    // Perfil Administrador / Diretoria: Acesso TOTAL irrestrito a todas as pastas e documentos
    const isFullAdmin = 
      currentUser.role === 'admin' || 
      (currentUser.role as string) === 'ADMIN' || 
      (currentUser as any).role === 'Diretoria' ||
      currentUser.sector === 'Diretoria' || 
      (currentUser as any).setor === 'Diretoria';

    if (isFullAdmin) return true;

    const folder = folders.find(f => f.id === folderId);
    if (!folder) return false;

    // Usuários Comuns (Fiscal, DP, Operacional, etc.):
    // Só podem visualizar e acessar as pastas para as quais receberam autorização expressa do Administrador.
    // Pastas não autorizadas ficam completamente ocultas da listagem e da busca para esses usuários.
    const isAllowed = Boolean(folder.allowed_user_ids?.includes(currentUser.id));
    if (!isAllowed) {
      return false;
    }

    // Se estiver em allowed_user_ids, tem permissão de visualização (viewer) garantida
    if (minLevel === 'viewer') return true;

    // Permissão explícita na matriz de permissões para níveis superiores (editor/admin)
    const explicit = folderPermissions.find(p => p.folder_id === folderId && p.profile_id === currentUser.id);
    if (explicit) {
      if (explicit.permission_level === 'none') return false;
      if (minLevel === 'editor' && (explicit.permission_level === 'editor' || explicit.permission_level === 'admin')) return true;
      if (minLevel === 'admin' && explicit.permission_level === 'admin') return true;
    }

    if (minLevel === 'editor' && currentUser.role === 'editor') return true;

    return false;
  };

  // Helper to log audit actions
  const logAudit = (
    action: AuditLog['action'],
    target_type: AuditLog['target_type'],
    target_id: string,
    details: Record<string, any>
  ) => {
    const newLog: AuditLog = {
      id: `audit-${Date.now()}`,
      action,
      target_type,
      target_id,
      details,
      profile_id: currentUser ? currentUser.id : 'anonymous',
      user_name: currentUser ? currentUser.full_name : 'Sistema',
      sector: currentUser ? currentUser.sector : 'Geral',
      ip_address: '187.55.210.4',
      created_at: new Date().toISOString(),
    };
    setAuditLogs(prev => [newLog, ...prev]);
    saveAuditLogInApi(newLog);
  };

  // Handlers for User Management
  // 1. Aprovar: atualiza status para 'approved' na tabela profiles
  const handleApproveUser = (userId: string, role: UserRole, sector?: Sector) => {
    const target = profiles.find(p => p.id === userId);
    const finalSector = sector || target?.sector || 'Fiscal';
    const updatedProfiles = profiles.map(p => p.id === userId ? { ...p, status: 'approved' as const, role, sector: finalSector } : p);
    setProfiles(updatedProfiles);
    localStorage.setItem('mvrj_profiles', JSON.stringify(updatedProfiles));

    logAudit('USER_APPROVED', 'USER', userId, {
      approved_name: target?.full_name,
      approved_email: target?.email,
      email: target?.email,
      assigned_role: role,
      assigned_sector: finalSector,
    });
    fetch(`/api/profiles/${encodeURIComponent(userId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        status: 'approved', 
        role, 
        sector: finalSector, 
        email: target?.email,
        full_name: target?.full_name 
      }),
    }).catch(err => console.warn('Aviso ao sincronizar aprovação com Supabase:', err));
  };

  // 1. Recusar: deleta da tabela profiles
  const handleRejectUser = async (userId: string) => {
    const target = profiles.find(p => p.id === userId);
    const targetEmail = target?.email;

    setProfiles(prev => {
      const next = prev.filter(p => p.id !== userId && (!targetEmail || p.email.toLowerCase() !== targetEmail.toLowerCase()));
      try {
        localStorage.setItem('mvrj_profiles', JSON.stringify(next));
      } catch {}
      return next;
    });

    logAudit('USER_REJECTED', 'USER', userId, { rejected_name: target?.full_name, rejected_email: target?.email });

    // Revoga imediatamente a sessão se o usuário recusado for o usuário logado nesta janela
    if (currentUser && (currentUser.id === userId || (targetEmail && currentUser.email.toLowerCase() === targetEmail.toLowerCase()))) {
      try {
        sessionStorage.removeItem('mvrj_session_user');
        sessionStorage.removeItem('mvrj_session_token');
        localStorage.removeItem('mvrj_session_user');
        localStorage.removeItem('mvrj_session_token');
      } catch {}
      setCurrentUser(null);
      setIsProfileModalOpen(false);
      setIsAuthModalOpen(true);
    }

    // Transmissão instantânea via BroadcastChannel para todas as abas e janelas abertas
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel('mvrj_realtime_sync');
        bc.postMessage({
          type: 'USER_DELETED',
          userId,
          email: targetEmail,
        });
        bc.close();
      }
    } catch {}

    try {
      const deleteUrl = `/api/profiles/${encodeURIComponent(userId)}${targetEmail ? `?email=${encodeURIComponent(targetEmail)}` : ''}`;
      await fetch(deleteUrl, { method: 'DELETE', headers: getAuthHeaders() });
    } catch (err) {
      console.warn('Aviso ao excluir perfil recusado do Supabase:', err);
    }
  };

  // 2. Exclusão de Usuários da tabela profiles
  const handleDeleteUser = async (userId: string, userName?: string) => {
    const targetUser = profiles.find(p => p.id === userId);
    const targetEmail = targetUser?.email;
    const displayName = userName || targetUser?.full_name || targetEmail || userId;

    setPendingDeleteAction({
      type: 'user',
      id: userId,
      name: displayName,
      action: async () => {
        setProfiles(prev => {
          const next = prev.filter(p => p.id !== userId && (!targetEmail || p.email.toLowerCase() !== targetEmail.toLowerCase()));
          try {
            localStorage.setItem('mvrj_profiles', JSON.stringify(next));
          } catch {}
          return next;
        });

        if (targetEmail) {
          setDeletedEmails(prev => Array.from(new Set([...prev, targetEmail.toLowerCase().trim()])));
        }

        logAudit('USER_DELETED', 'USER', userId, { deleted_name: displayName, deleted_email: targetEmail });

        // Revoga imediatamente a sessão se o usuário excluído for o usuário logado nesta janela
        if (currentUser && (currentUser.id === userId || (targetEmail && currentUser.email.toLowerCase() === targetEmail.toLowerCase()))) {
          try {
            sessionStorage.removeItem('mvrj_session_user');
            sessionStorage.removeItem('mvrj_session_token');
            localStorage.removeItem('mvrj_session_user');
            localStorage.removeItem('mvrj_session_token');
          } catch {}
          setCurrentUser(null);
          setIsProfileModalOpen(false);
          setIsAuthModalOpen(true);
        }

        // Transmissão instantânea via BroadcastChannel para todas as abas e janelas abertas
        try {
          if (typeof BroadcastChannel !== 'undefined') {
            const bc = new BroadcastChannel('mvrj_realtime_sync');
            bc.postMessage({
              type: 'USER_DELETED',
              userId,
              email: targetEmail,
            });
            bc.close();
          }
        } catch {}

        try {
          const deleteUrl = `/api/profiles/${encodeURIComponent(userId)}${targetEmail ? `?email=${encodeURIComponent(targetEmail)}` : ''}`;
          const res = await fetch(deleteUrl, {
            method: 'DELETE',
            headers: getAuthHeaders(),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok && data.error) {
            showToast(`Erro ao excluir: ${data.error}`, 'error');
          }
          // Atualiza lista unificada de perfis do servidor
          const refreshRes = await fetch('/api/profiles');
          const refreshData = await refreshRes.json().catch(() => ({}));
          if (refreshData && Array.isArray(refreshData.profiles)) {
            setProfiles(refreshData.profiles);
            if (Array.isArray(refreshData.deletedEmails)) {
              setDeletedEmails(refreshData.deletedEmails);
            }
          }
        } catch (err: any) {
          console.warn('Erro ao excluir usuário no Supabase:', err);
        }
      }
    });
  };

  const handleUpdateUserStatus = (userId: string, status: UserStatus) => {
    const target = profiles.find(p => p.id === userId);
    setProfiles(prev => prev.map(p => p.id === userId ? { ...p, status } : p));
    logAudit('USER_BLOCKED', 'USER', userId, { user_name: target?.full_name, new_status: status });
    fetch(`/api/profiles/${encodeURIComponent(userId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, email: target?.email }),
    }).catch(err => console.warn('Aviso ao sincronizar status com Supabase:', err));
  };

  const handleUpdateUserRole = (userId: string, role: UserRole) => {
    const target = profiles.find(p => p.id === userId);
    setProfiles(prev => prev.map(p => p.id === userId ? { ...p, role } : p));
    logAudit('PERMISSION_CHANGE', 'USER', userId, { user_name: target?.full_name, new_role: role });
    fetch(`/api/profiles/${encodeURIComponent(userId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, email: target?.email }),
    }).catch(err => console.warn('Aviso ao sincronizar papel com Supabase:', err));
  };

  const handleUpdateFolderPermission = async (folderId: string, profileId: string, level: PermissionLevel | 'none') => {
    const targetUser = profiles.find(p => p.id === profileId);
    const targetFolder = folders.find(f => f.id === folderId);

    setFolderPermissions(prev => {
      const filtered = prev.filter(p => !(p.folder_id === folderId && p.profile_id === profileId));
      if (level === 'none') return filtered;
      return [
        ...filtered,
        {
          id: `perm-${Date.now()}-${Math.random()}`,
          folder_id: folderId,
          profile_id: profileId,
          permission_level: level,
          granted_by: currentUser?.id,
          created_at: new Date().toISOString(),
        },
      ];
    });

    // Sincronizar allowed_user_ids da pasta: se level for viewer, editor ou admin, usuário é autorizado. Se 'none', é removido.
    let updatedAllowedUserIds: string[] | undefined = undefined;
    if (targetFolder) {
      const currentAllowed = Array.isArray(targetFolder.allowed_user_ids) ? [...targetFolder.allowed_user_ids] : [];
      if (level === 'none') {
        updatedAllowedUserIds = currentAllowed.filter(id => id !== profileId);
      } else {
        if (!currentAllowed.includes(profileId)) {
          updatedAllowedUserIds = [...currentAllowed, profileId];
        } else {
          updatedAllowedUserIds = currentAllowed;
        }
      }

      setFolders(prev => prev.map(f => {
        if (f.id === folderId) {
          return { ...f, allowed_user_ids: updatedAllowedUserIds };
        }
        return f;
      }));

      // Atualiza também na API
      updateFolderInApi(folderId, { allowed_user_ids: updatedAllowedUserIds }).catch(err => {
        console.warn('Aviso ao sincronizar allowed_user_ids com a API:', err);
      });
    }

    if (level !== 'none') {
      try {
        await saveFolderPermissionToApi(folderId, profileId, level);
      } catch (e) {
        console.warn('Erro ao salvar permissão no Supabase:', e);
      }
    }

    logAudit('PERMISSION_CHANGE', 'PERMISSION', folderId, {
      folder: targetFolder?.name,
      user: targetUser?.full_name,
      level,
    });
    notifyBroadcastSync();
  };

  // Gerenciamento direto de usuários autorizados por pasta (allowed_user_ids)
  const handleUpdateFolderAllowedUsers = async (folderId: string, allowedUserIds: string[]) => {
    setFolders(prev => prev.map(f => {
      if (f.id === folderId) {
        return { ...f, allowed_user_ids: allowedUserIds };
      }
      return f;
    }));

    try {
      await updateFolderInApi(folderId, { allowed_user_ids: allowedUserIds });
    } catch (err) {
      console.warn('Erro ao atualizar allowed_user_ids na API:', err);
    }

    // Sincronizar permissões correspondentes em folderPermissions
    setFolderPermissions(prev => {
      const remaining = prev.filter(p => !(p.folder_id === folderId && !allowedUserIds.includes(p.profile_id)));
      const existingUserIds = new Set(remaining.filter(p => p.folder_id === folderId).map(p => p.profile_id));
      const newPerms: FolderPermission[] = allowedUserIds
        .filter(uid => !existingUserIds.has(uid))
        .map(uid => ({
          id: `perm-${Date.now()}-${Math.random()}`,
          folder_id: folderId,
          profile_id: uid,
          permission_level: 'viewer',
          granted_by: currentUser?.id,
          created_at: new Date().toISOString(),
        }));
      return [...remaining, ...newPerms];
    });

    const targetFolder = folders.find(f => f.id === folderId);
    logAudit('PERMISSION_CHANGE', 'FOLDER', folderId, {
      folder: targetFolder?.name,
      allowed_user_ids: allowedUserIds,
      authorized_count: allowedUserIds.length,
    });
    notifyBroadcastSync();
  };

  // Helper to notify other tabs immediately
  const notifyBroadcastSync = () => {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel('mvrj_realtime_sync');
        bc.postMessage({ type: 'SYNC_ALL' });
        bc.close();
      }
    } catch {}
  };

  // Handlers for File & Folder Operations
  const handleUploadSuccess = (newDoc: DocumentFile) => {
    setFiles(prev => {
      const filtered = prev.filter(f => f.id !== newDoc.id && f.storage_key !== newDoc.storage_key);
      return [newDoc, ...filtered];
    });
    fetchStorageMetrics();
    fetchFilesFromApi().then(apiFiles => {
      if (apiFiles && apiFiles.length > 0) {
        setFiles(apiFiles);
      }
    });
    fetchFoldersFromApi().then(apiFolders => {
      if (apiFolders && apiFolders.length > 0) {
        setFolders(apiFolders);
      }
    }).catch(() => {});
    notifyBroadcastSync();
    logAudit('FILE_UPLOAD', 'FILE', newDoc.id, {
      name: newDoc.name,
      original_size: newDoc.original_size,
      optimized_size: newDoc.optimized_size,
      compression_ratio: `${newDoc.compression_ratio}%`,
      storage_key: newDoc.storage_key,
    });
  };

  const handleCreateFolder = async (name: string, parentId: string | null, sector: Sector, allowedUserIds?: string[]) => {
    lastFolderActionRef.current = Date.now();
    const folderId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `fold-${Date.now()}`;

    try {
      const created = await createFolderInApi(name, parentId, sector, currentUser?.id, folderId, allowedUserIds);
      lastFolderActionRef.current = Date.now();
      
      const newFolderItem: Folder = created && created.id ? created : {
        id: folderId,
        parent_id: parentId,
        name: name.trim(),
        sector,
        created_by: currentUser?.id || '57e1d483-669b-4791-b09e-7496570e63ea',
        allowed_user_ids: allowedUserIds,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      setFolders(prev => {
        const updated = [...prev.filter(f => f.id !== newFolderItem.id && f.id !== folderId), newFolderItem];
        try {
          localStorage.setItem('mvrj_folders', JSON.stringify(updated));
        } catch {}
        return updated;
      });

      notifyBroadcastSync();
      logAudit('FOLDER_CREATE', 'FOLDER', newFolderItem.id, { name, sector, parentId, allowed_user_ids: allowedUserIds });
      return newFolderItem;
    } catch (err: any) {
      console.error('[ERRO CRIAR PASTA]', err);
      throw err;
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    const file = files.find(f => f.id === fileId);
    setPendingDeleteAction({
      type: 'file',
      id: fileId,
      name: file?.name || fileId,
      action: async () => {
        if (file) {
          logAudit('FILE_DELETE', 'FILE', fileId, { name: file.name, storage_key: file.storage_key });
        }
        
        // Optimistic update
        setFiles(prev => prev.filter(f => f.id !== fileId));
        
        try {
          await deleteFileInApi(fileId);
          fetchStorageMetrics();
          refreshTrashCount();
          notifyBroadcastSync();
        } catch (err) {
          console.warn('Erro ao excluir no Supabase/R2:', err);
          // Refresh to sync state if failed
          const updatedFiles = await fetchFilesFromApi();
          setFiles(updatedFiles);
        }
      }
    });
  };

  const handleRenameFile = async (fileId: string, newName: string) => {
    const file = files.find(f => f.id === fileId);
    if (!file) return;

    let finalName = newName.trim();
    if (!finalName) return;

    // Se o arquivo original tinha extensão e o novo nome não tem, mantém de forma inteligente
    const dotIndex = file.name.lastIndexOf('.');
    if (dotIndex >= 0) {
      const ext = file.name.substring(dotIndex);
      if (ext && !finalName.toLowerCase().endsWith(ext.toLowerCase())) {
        finalName += ext;
      }
    }

    logAudit('FILE_RENAME', 'FILE', fileId, { old_name: file.name, new_name: finalName });

    // Atualização otimista
    setFiles(prev => prev.map(f => f.id === fileId ? { ...f, name: finalName, updated_at: new Date().toISOString() } : f));

    try {
      await updateFileInApi(fileId, { name: finalName });
      fetchStorageMetrics();
      notifyBroadcastSync();
    } catch (err: any) {
      console.error('Erro ao renomear arquivo:', err);
      showToast('Erro ao renomear arquivo: ' + (err.message || 'Erro desconhecido'), 'error');
      const updatedFiles = await fetchFilesFromApi();
      setFiles(updatedFiles);
    }
  };

  const handleRenameFolder = async (folderId: string, newName: string) => {
    const folder = folders.find(f => f.id === folderId);
    if (!folder) return;

    const finalName = newName.trim();
    if (!finalName || finalName === folder.name) return;

    lastFolderActionRef.current = Date.now();
    logAudit('FOLDER_RENAME', 'FOLDER', folderId, { old_name: folder.name, new_name: finalName });

    // Atualização otimista imediata
    setFolders(prev => {
      const updated = prev.map(f => f.id === folderId ? { ...f, name: finalName, updated_at: new Date().toISOString() } : f);
      try {
        localStorage.setItem('mvrj_folders', JSON.stringify(updated));
      } catch {}
      return updated;
    });

    try {
      await updateFolderInApi(folderId, { name: finalName });
      notifyBroadcastSync();
    } catch (err: any) {
      console.error('Erro ao renomear pasta:', err);
      const updatedFolders = await fetchFoldersFromApi().catch(() => []);
      if (updatedFolders.length > 0) {
        setFolders(updatedFolders);
      }
      throw err;
    }
  };

  // 3. Exclusão de Pastas pelo Admin com deleção no Supabase (DELETE /api/folders/:id)
  const handleDeleteFolder = async (folderId: string) => {
    const folder = folders.find(f => f.id === folderId);
    setPendingDeleteAction({
      type: 'folder',
      id: folderId,
      name: folder?.name || folderId,
      action: async () => {
        lastFolderActionRef.current = Date.now();
        
        if (folder) {
          logAudit('FOLDER_DELETE', 'FOLDER', folderId, { name: folder.name });
        }

        // Optimistic update: remove folder and all associated files immediately
        setFolders(prev => prev.filter(f => f.id !== folderId && f.parent_id !== folderId));
        setFiles(prev => prev.filter(f => f.folder_id !== folderId));

        try {
          // 1. Excluir documentos da pasta no Supabase (se direto)
          const supabaseClient = getSupabase();
          if (supabaseClient) {
            try {
              await supabaseClient
                .from('files')
                .delete()
                .eq('folder_id', folderId);
            } catch {}
          }

          // 2. Excluir a pasta na API (que remove arquivos do R2, disco e Supabase em cascata)
          await deleteFolderInApi(folderId);
          
          fetchStorageMetrics();
          refreshTrashCount();
          notifyBroadcastSync();

          const [updatedFolders, updatedFiles] = await Promise.all([
            fetchFoldersFromApi().catch(() => []),
            fetchFilesFromApi().catch(() => [])
          ]);
          setFolders(updatedFolders);
          setFiles(updatedFiles);
        } catch (err: any) {
          console.error('[ERRO EXCLUIR PASTA]', err);
          showToast('Erro ao excluir pasta e seus documentos: ' + (err.message || 'Erro desconhecido'), 'error');
          
          // Refresh to sync state if failed
          const updatedFolders = await fetchFoldersFromApi().catch(() => []);
          setFolders(updatedFolders);
          const updatedFiles = await fetchFilesFromApi().catch(() => []);
          setFiles(updatedFiles);
        }
      }
    });
  };

  const handleSwitchUser = (user: UserProfile) => {
    setCurrentUser(user);
    if (user.status !== 'active') {
      setIsAuthModalOpen(true);
    } else {
      setIsAuthModalOpen(false);
    }
  };

  const handleLogout = () => {
    try {
      sessionStorage.clear();
      localStorage.removeItem('mvrj_session_token');
      localStorage.removeItem('mvrj_session_user');
      localStorage.removeItem('mvrj_current_user');
    } catch {}
    setCurrentUser(null);
    setActiveView('drive');
    setViewingFile(null);
    setIsUploadModalOpen(false);
    setUploadTargetFolderId(null);
    setIsProfileModalOpen(false);
    setIsFirstAccessModalOpen(false);
    setIsLgpdModalOpen(false);
    setIsBackgroundModalOpen(false);
    setIsAuthModalOpen(true);
  };

  const handleSaveProfile = (updatedData: { full_name: string; avatar_url?: string }) => {
    if (!currentUser) return;
    const isMaster = currentUser.email.toLowerCase() === 'evandro230655@gmail.com' || currentUser.email.toLowerCase() === 'evandro132213@gmail.com';
    const exists = profiles.some(p => (p.id === currentUser.id || p.email.toLowerCase() === currentUser.email.toLowerCase()) && (p.status === 'active' || p.status === 'approved'));

    if (!exists && !isMaster) {
      showToast('Seu perfil foi excluído pelo administrador. Você não possui mais acesso ao perfil ou ao sistema.', 'error');
      try {
        sessionStorage.removeItem('mvrj_session_user');
        sessionStorage.removeItem('mvrj_session_token');
        localStorage.removeItem('mvrj_session_user');
        localStorage.removeItem('mvrj_session_token');
      } catch {}
      setCurrentUser(null);
      setIsProfileModalOpen(false);
      setIsAuthModalOpen(true);
      return;
    }
    
    const updatedUser: UserProfile = {
      ...currentUser,
      full_name: updatedData.full_name,
      avatar_url: updatedData.avatar_url !== undefined ? updatedData.avatar_url : currentUser.avatar_url,
      updated_at: new Date().toISOString(),
    };

    setCurrentUser(updatedUser);
    try {
      sessionStorage.setItem('mvrj_session_user', JSON.stringify(updatedUser));
      localStorage.setItem('mvrj_session_user', JSON.stringify(updatedUser));
      localStorage.setItem('mvrj_current_user', JSON.stringify(updatedUser));
    } catch (e) {
      console.warn('Erro ao persistir sessão do usuário:', e);
    }

    setProfiles(prev => {
      const next = prev.map(p => (p.id === currentUser.id || p.email.toLowerCase() === currentUser.email.toLowerCase()) ? updatedUser : p);
      try {
        localStorage.setItem('mvrj_profiles', JSON.stringify(next));
      } catch {}
      return next;
    });
    
    logAudit('PROFILE_UPDATED', 'USER', currentUser.id, {
      full_name: updatedData.full_name,
      has_photo: !!updatedData.avatar_url,
    });
  };

  const handlePasswordChange = (newPassword: string) => {
    if (!currentUser || !currentUser.email) return;
    const isMaster = currentUser.email.toLowerCase() === 'evandro230655@gmail.com' || currentUser.email.toLowerCase() === 'evandro132213@gmail.com';
    const exists = profiles.some(p => (p.id === currentUser.id || p.email.toLowerCase() === currentUser.email.toLowerCase()) && (p.status === 'active' || p.status === 'approved'));

    if (!exists && !isMaster) {
      showToast('Seu perfil foi excluído pelo administrador. Você não possui mais acesso ao perfil.', 'error');
      try {
        sessionStorage.removeItem('mvrj_session_user');
        sessionStorage.removeItem('mvrj_session_token');
        localStorage.removeItem('mvrj_session_user');
        localStorage.removeItem('mvrj_session_token');
      } catch {}
      setCurrentUser(null);
      setIsProfileModalOpen(false);
      setIsAuthModalOpen(true);
      return;
    }

    try {
      const stored = JSON.parse(localStorage.getItem('mvrj_passwords') || '{}');
      stored[currentUser.email.toLowerCase()] = newPassword;
      localStorage.setItem('mvrj_passwords', JSON.stringify(stored));
    } catch (err) {
      console.error('Erro ao registrar nova senha no perfil:', err);
    }

    const updatedUser: UserProfile = {
      ...currentUser,
      password_changed_at: new Date().toISOString(),
      first_access_completed: true,
    };

    setCurrentUser(updatedUser);
    setProfiles(prev => prev.map(p => (p.id === updatedUser.id || p.email.toLowerCase() === updatedUser.email.toLowerCase()) ? updatedUser : p));

    logAudit('PASSWORD_CHANGED', 'SECURITY', updatedUser.id, {
      source: 'PROFILE_OPTIONAL_TAB',
      changed_at: updatedUser.password_changed_at,
      user_email: updatedUser.email,
    });
  };

  const handleCompleteFirstAccess = async (updatedUser: UserProfile, newPassword?: string) => {
    // 1. Persistir nova senha segura no repositório de credenciais
    if (newPassword && updatedUser.email) {
      try {
        const stored = JSON.parse(localStorage.getItem('mvrj_passwords') || '{}');
        stored[updatedUser.email.toLowerCase()] = newPassword;
        localStorage.setItem('mvrj_passwords', JSON.stringify(stored));
      } catch (err) {
        console.error('Erro ao registrar nova senha:', err);
      }
    }

    // 2. Atualizar perfil em memória e localStorage
    setCurrentUser(updatedUser);
    try {
      sessionStorage.setItem('mvrj_session_user', JSON.stringify(updatedUser));
      localStorage.setItem('mvrj_session_user', JSON.stringify(updatedUser));
      localStorage.setItem('mvrj_current_user', JSON.stringify(updatedUser));
    } catch {}
    setProfiles(prev => prev.map(p => (p.id === updatedUser.id || p.email.toLowerCase() === updatedUser.email.toLowerCase()) ? updatedUser : p));
    setIsFirstAccessModalOpen(false);

    // 3. Registrar trilha imutável na auditoria do GED
    logAudit('PASSWORD_CHANGED', 'SECURITY', updatedUser.id, {
      reason: 'PRIMEIRO_ACESSO_MANDATORIO',
      changed_at: updatedUser.password_changed_at,
    });
    logAudit('LGPD_TERMS_ACCEPTED', 'SECURITY', updatedUser.id, {
      version: updatedUser.lgpd_terms_version,
      accepted_at: updatedUser.lgpd_accepted_at,
      user_email: updatedUser.email,
    });

    // 4. Sincronizar com a tabela profiles no Supabase/Backend
    try {
      await fetch(`/api/profiles/${updatedUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedUser),
      });
    } catch (err) {
      console.log('Aviso ao sincronizar perfil homologado com backend:', err);
    }
  };

  const isDarkTheme = siteBackgroundConfig.overlayType !== 'light';

  return (
    <div
      className={`min-h-screen w-full overflow-x-hidden ${
        isDarkTheme ? 'bg-[#091224] text-slate-100' : 'bg-slate-100 text-slate-900'
      } flex flex-col font-sans relative transition-colors duration-300`}
    >
      {/* Dynamic Background Image Layer */}
      {siteBackgroundConfig.enabled && siteBackgroundConfig.imageUrl && (
        <div
          id="global-site-background"
          aria-hidden="true"
          className="fixed top-0 left-0 w-screen h-screen pointer-events-none z-0 bg-cover bg-center transition-opacity duration-300"
          style={{
            backgroundImage: `url(${siteBackgroundConfig.imageUrl})`,
            opacity: (siteBackgroundConfig.opacity ?? 25) / 100,
            backgroundSize: siteBackgroundConfig.position === 'repeat' ? 'auto' : siteBackgroundConfig.position === 'contain' ? 'contain' : 'cover',
            backgroundRepeat: siteBackgroundConfig.position === 'repeat' ? 'repeat' : 'no-repeat',
            backgroundPosition: 'center center',
            filter: siteBackgroundConfig.blur > 0 ? `blur(${siteBackgroundConfig.blur}px)` : undefined,
            transform: 'translateZ(0)',
            WebkitTransform: 'translateZ(0)',
          }}
        />
      )}

      {/* Dynamic Contrast Overlay Layer */}
      {siteBackgroundConfig.enabled && siteBackgroundConfig.imageUrl && siteBackgroundConfig.overlayType !== 'none' && (
        <div
          id="global-site-background-overlay"
          aria-hidden="true"
          className={`fixed top-0 left-0 w-screen h-screen pointer-events-none z-0 transition-all duration-300 ${
            isDarkTheme ? 'bg-slate-950' : 'bg-slate-50'
          }`}
          style={{
            opacity: (siteBackgroundConfig.overlayOpacity ?? 40) / 100,
            transform: 'translateZ(0)',
            WebkitTransform: 'translateZ(0)',
          }}
        />
      )}

      {/* SaaS Corporate Dashboard Layout with Fixed Sidebar */}
      {currentUser && (currentUser.status === 'active' || currentUser.status === 'approved') ? (
        <div className="relative z-10 flex h-screen w-screen overflow-hidden bg-slate-950 font-sans">
          {/* 1. Sidebar Fixa à Esquerda */}
          <Sidebar
            currentUser={currentUser}
            activeView={activeView}
            activeAdminTab={adminInitialTab}
            onNavigate={(view, tab) => {
              setActiveView(view);
              if (tab === 'users' || tab === 'audit' || tab === 'inadimplencia' || tab === 'pending' || tab === 'escala5x2') {
                setAdminInitialTab(tab);
              } else if (tab === 'mural') {
                setAdminInitialTab('pending');
              }
              if (tab) {
                setTimeout(() => {
                  const targetTab = document.getElementById(`tab-admin-${tab}`);
                  if (targetTab) targetTab.click();
                }, 100);
              }
            }}
            onNavigateHome={handleNavigateHome}
            onOpenCompanyManager={() => setIsCompanyManagerOpen(true)}
            onOpenCompanyModal={() => handleOpenCompanyModal()}
            onOpenSalaryCalculator={() => setIsSalaryCalculatorOpen(true)}
            onOpenInvoiceEmission={() => setIsInvoiceEmissionOpen(true)}
            onOpenSefazModule={() => setIsSefazModuleOpen(true)}
            onOpenPortalsDrawer={() => setIsPortalsDrawerOpen(true)}
            onOpenSpedImporter={() => setIsSpedImporterOpen(true)}
            onOpenManualModal={() => setIsManualModalOpen(true)}
            onOpenEscalaModal={() => setIsEscalaModalOpen(true)}
            onOpenBackgroundModal={() => {
              setIsBackgroundModalOpen(true);
            }}
            onOpenSqlModal={() => setIsSqlModalOpen(true)}
            onOpenProfileModal={handleOpenProfileModal}
            onLogout={handleLogout}
            pendingUsersCount={profiles.filter(p => p.status === 'pending').length}
            storageMetrics={storageMetrics}
            authHeaderConfig={authHeaderConfig}
            isOpenMobile={isMobileSidebarOpen}
            onCloseMobile={() => setIsMobileSidebarOpen(false)}
            onOpenRecycleBin={() => setIsRecycleBinOpen(true)}
            trashCount={trashCount}
            inadimplenciaCount={inadimplenciaCount}
          />

          {/* 2. Área de Conteúdo Principal à Direita */}
          <div className="flex-1 flex flex-col h-screen overflow-y-auto bg-slate-950/95 dark:bg-slate-950 text-slate-100 min-w-0">
            {/* Header Mobile com botão Hambúrguer */}
            <div className="lg:hidden flex items-center justify-between px-4 h-16 bg-[#091124] border-b border-slate-800 shrink-0 sticky top-0 z-30">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  id="mobile-sidebar-toggle-btn"
                  onClick={() => setIsMobileSidebarOpen(true)}
                  className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Abrir menu de navegação"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-2">
                  <span className="text-[#E5C378] font-black text-sm tracking-wide">MVRJ CONTÁBIL</span>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">GED</span>
                </div>
              </div>

              {/* Foto de perfil no cabeçalho mobile */}
              <div 
                onClick={() => handleOpenProfileModal('profile')}
                className="w-8 h-8 rounded-lg overflow-hidden ring-1 ring-slate-700 cursor-pointer shadow-xs shrink-0"
                title="Meu Perfil"
              >
                <UserAvatar src={currentUser.avatar_url} name={currentUser.full_name} />
              </div>
            </div>

            {/* Header Desktop - Exibido apenas no modo Computador (hidden lg:flex) */}
            <header className="hidden lg:flex items-center justify-between px-6 lg:px-8 h-16 bg-[#091124] border-b border-slate-800/80 shrink-0 sticky top-0 z-20">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-sm font-normal text-slate-300 truncate">
                  Seja bem-vindo(a), <strong className="text-white font-semibold">{currentUser.full_name}</strong>
                </span>
                <span className="hidden xl:inline text-xs font-medium text-[#DFB76C] shrink-0">
                  · {currentUser.role === 'admin' ? 'Administrador Geral' : currentUser.sector || 'Colaborador'}
                </span>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div 
                  onClick={() => handleOpenProfileModal('profile')}
                  className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-all cursor-pointer group shadow-xs"
                  title="Meu Perfil & Configurações"
                >
                  <div className="w-7 h-7 rounded-lg overflow-hidden ring-1 ring-slate-700 shrink-0">
                    <UserAvatar src={currentUser.avatar_url} name={currentUser.full_name} />
                  </div>
                  <span className="text-xs font-semibold text-slate-200 group-hover:text-white transition-colors truncate max-w-[140px]">
                    {currentUser.full_name}
                  </span>
                </div>
              </div>
            </header>

            {/* Conteúdo Principal (FileManager ou AdminPanel) */}
            <main className="flex-1 w-full max-w-none p-4 sm:p-6 lg:p-7 min-w-0 flex flex-col gap-6">
              {activeView === 'drive' ? (
                <FileManager
                  currentUser={currentUser}
                  folders={folders}
                  files={files}
                  isInitialLoading={isInitialDataLoading}
                  allProfiles={profiles}
                  storageMetrics={storageMetrics}
                  onRefreshStorage={fetchStorageMetrics}
                  viewedFileIds={new Set(auditLogs.filter(l => l.action === 'FILE_VIEW' || l.action === 'FILE_DOWNLOAD').map(l => l.target_id))}
                  onLogFileDownload={(file) => {
                    logAudit('FILE_DOWNLOAD', 'FILE', file.id, { file_name: file.name, sector: file.sector });
                  }}
                  onOpenFileViewer={(file) => {
                    logAudit('FILE_VIEW', 'FILE', file.id, { file_name: file.name, sector: file.sector });
                    setViewingFile(file);
                  }}
                  onOpenUploadModal={(folderId) => {
                    setUploadTargetFolderId(folderId || null);
                    setIsUploadModalOpen(true);
                  }}
                  onOpenSpedImporter={() => setIsSpedImporterOpen(true)}
                  onOpenInvoiceEmission={() => setIsInvoiceEmissionOpen(true)}
                  onOpenSefazModule={() => setIsSefazModuleOpen(true)}
                  onOpenRecycleBin={() => setIsRecycleBinOpen(true)}
                  trashCount={trashCount}
                  onCreateFolder={handleCreateFolder}
                  onDeleteFolder={handleDeleteFolder}
                  onRenameFolder={handleRenameFolder}
                  onDeleteFile={handleDeleteFile}
                  onRenameFile={handleRenameFile}
                  onUpdateFolderAllowedUsers={handleUpdateFolderAllowedUsers}
                  hasFolderPermission={checkFolderPermission}
                  onOpenCompanyModal={handleOpenCompanyModal}
                  externalSearchQuery={driveFilterSearch}
                  onClearExternalSearch={() => setDriveFilterSearch('')}
                />
              ) : (
                <AdminPanel
                  currentUser={currentUser}
                  profiles={profiles}
                  folders={folders}
                  folderPermissions={folderPermissions}
                  auditLogs={auditLogs}
                  siteBackgroundConfig={siteBackgroundConfig}
                  authHeaderConfig={authHeaderConfig}
                  initialTab={adminInitialTab}
                  onTabChange={setAdminInitialTab}
                  inadimplenciaCount={inadimplenciaCount}
                  onInadimplenciaCountChange={setInadimplenciaCount}
                  onInadimplenciaAuditLog={(action, targetId, details) => {
                    logAudit(action, 'SETTINGS', targetId, details);
                  }}
                  onUpdateSiteBackgroundConfig={(newConf) => {
                    setSiteBackgroundConfig(newConf);
                  }}
                  onUpdateAuthHeaderConfig={(newConf) => {
                    setAuthHeaderConfig(newConf);
                  }}
                  onAuditLog={(details) => {
                    logAudit('BACKGROUND_IMAGE_CHANGED', 'SETTINGS', 'site-background', details);
                  }}
                  onApproveUser={handleApproveUser}
                  onRejectUser={handleRejectUser}
                  onDeleteUser={handleDeleteUser}
                  onUpdateUserStatus={handleUpdateUserStatus}
                  onUpdateUserRole={handleUpdateUserRole}
                  onUpdateFolderPermission={handleUpdateFolderPermission}
                  onRenameFolder={handleRenameFolder}
                />
              )}
            </main>

            {/* Footer Corporativo Minimalista */}
            <footer className="w-full border-t border-slate-800/80 bg-[#070e1e]/80 py-3.5 px-4 sm:px-6 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
              <span>&copy; 2026 MVRJ Contábil • Gestão Eletrônica de Documentos. Todos os direitos reservados.</span>
              <div className="flex items-center space-x-3 text-[11px] text-slate-500">
                <button
                  onClick={() => setIsLgpdModalOpen(true)}
                  className="hover:text-amber-400 underline font-medium transition-colors cursor-pointer"
                >
                  Termos de Acesso & Privacidade (LGPD)
                </button>
                <span>•</span>
                <span>Ambiente Seguro e Monitorado</span>
              </div>
            </footer>
          </div>
        </div>
      ) : null}

      {/* Modals */}
      <AuthModal
        isOpen={isAuthModalOpen || (!currentUser || (currentUser.status !== 'active' && currentUser.status !== 'approved'))}
        authHeaderConfig={authHeaderConfig}
        isAdmin={currentUser?.role === 'admin'}
        onOpenHeaderCustomizer={() => {
          setBackgroundModalTab('auth-header');
          setIsBackgroundModalOpen(true);
        }}
        onOpenLgpdModal={() => setIsLgpdModalOpen(true)}
        onLoginSuccess={async (user) => {
          const fallbackToken = `mvrj_session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
          saveSessionCredentials(fallbackToken, user);
          await issueServerSessionToken(user);
          setCurrentUser(user);
          setIsAuthModalOpen(false);
          logAudit('LOGIN', 'USER', user.id, { email: user.email, name: user.full_name });
        }}
        onRequestAccessSuccess={(newUser) => {
          setProfiles(prev => [newUser, ...prev]);
          logAudit('ACCESS_REQUEST', 'USER', newUser.id, {
            email: newUser.email,
            name: newUser.full_name,
            sector: newUser.sector,
          });
          fetch('/api/profiles', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newUser),
          }).catch(err => console.warn('Aviso ao sincronizar novo perfil no backend:', err));
        }}
        allProfiles={profiles}
        deletedEmails={deletedEmails}
      />

      <FileUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => {
          setIsUploadModalOpen(false);
          setUploadTargetFolderId(null);
        }}
        currentFolder={uploadTargetFolderId ? (folders.find(f => f.id === uploadTargetFolderId) || null) : null}
        allFolders={folders}
        currentUser={currentUser || profiles[0]}
        onUploadSuccess={handleUploadSuccess}
        onFolderCreated={(newFolder) => {
          setFolders(prev => {
            const exists = prev.some(f => f.id === newFolder.id);
            if (exists) return prev;
            const updated = [...prev, newFolder];
            try {
              localStorage.setItem('mvrj_folders', JSON.stringify(updated));
            } catch {}
            return updated;
          });
        }}
        storageMetrics={storageMetrics}
      />

      <SpedImporterModal
        isOpen={isSpedImporterOpen}
        onClose={() => setIsSpedImporterOpen(false)}
        allFolders={folders}
        currentUser={currentUser || profiles[0]}
        onUploadSuccess={(newDoc) => {
          handleUploadSuccess(newDoc);
        }}
        onOpenFileViewer={(file) => setViewingFile(file)}
        onNavigateToFolder={(folderId) => {
          setActiveView('drive');
          setUploadTargetFolderId(folderId);
        }}
      />

      <PdfViewerModal
        isOpen={Boolean(viewingFile)}
        onClose={() => setViewingFile(null)}
        file={viewingFile}
        canDownload={Boolean(
          currentUser && (
            currentUser.role === 'admin' ||
            (currentUser.role as string) === 'ADMIN' ||
            (currentUser as any).role === 'Diretoria' ||
            currentUser.sector === 'Diretoria' ||
            (currentUser as any).setor === 'Diretoria' ||
            currentUser.role === 'editor'
          )
        )}
      />

      <SqlSchemaViewerModal
        isOpen={isSqlModalOpen}
        onClose={() => setIsSqlModalOpen(false)}
      />

      {currentUser && (currentUser.status === 'active' || currentUser.status === 'approved' || currentUser.email.toLowerCase() === 'evandro230655@gmail.com' || currentUser.email.toLowerCase() === 'evandro132213@gmail.com') && (
        <ProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          currentUser={currentUser}
          onSaveProfile={handleSaveProfile}
          onPasswordChange={handlePasswordChange}
          onOpenLgpdModal={() => setIsLgpdModalOpen(true)}
          initialTab={profileModalTab}
        />
      )}

      {currentUser && (
        <FirstAccessModal
          isOpen={isFirstAccessModalOpen}
          currentUser={currentUser}
          onCompleteFirstAccess={handleCompleteFirstAccess}
          onLogout={handleLogout}
        />
      )}

      <LgpdTermsModal
        isOpen={isLgpdModalOpen}
        onClose={() => setIsLgpdModalOpen(false)}
        currentUser={currentUser}
      />

      <ToastContainer />

      {currentUser && currentUser.role === 'admin' && (
        <BackgroundModal
          isOpen={isBackgroundModalOpen}
          onClose={() => setIsBackgroundModalOpen(false)}
          currentUser={currentUser}
          currentConfig={siteBackgroundConfig}
          onConfigChange={(newConf) => {
            setSiteBackgroundConfig(newConf);
          }}
          authHeaderConfig={authHeaderConfig}
          onAuthHeaderConfigChange={(newConf) => {
            setAuthHeaderConfig(newConf);
          }}
          initialTab={backgroundModalTab}
          onAuditLog={(details) => {
            logAudit('BACKGROUND_IMAGE_CHANGED', 'SETTINGS', 'site-background', details);
          }}
        />
      )}

      <PasswordConfirmModal
        isOpen={pendingDeleteAction !== null}
        onClose={() => setPendingDeleteAction(null)}
        onConfirm={() => {
          if (pendingDeleteAction) {
            pendingDeleteAction.action();
            setPendingDeleteAction(null);
          }
        }}
        currentUser={currentUser}
        actionTitle={
          pendingDeleteAction?.type === 'file'
            ? 'Mover Arquivo para Lixeira'
            : pendingDeleteAction?.type === 'folder'
            ? 'Mover Pasta para Lixeira'
            : 'Confirmar Exclusão de Usuário'
        }
        itemDescription={
          pendingDeleteAction?.type === 'file'
            ? `Deseja mover o arquivo "${pendingDeleteAction?.name || ''}" para a Lixeira? Ele ficará seguro no Backup de Recuperação e poderá ser restaurado por Administradores a qualquer momento.`
            : pendingDeleteAction?.type === 'folder'
            ? `Deseja mover a pasta "${pendingDeleteAction?.name || ''}" e seus documentos para a Lixeira? Eles ficarão seguros no Backup de Recuperação e poderão ser restaurados por Administradores a qualquer momento.`
            : `Deseja realmente excluir permanentemente o usuário "${pendingDeleteAction?.name || ''}"?`
        }
      />

      {/* Consulta Rápida de Empresa / CNPJ Modal */}
      <CompanyConsultModal
        isOpen={isCompanyModalOpen}
        onClose={() => setIsCompanyModalOpen(false)}
        onFilterGed={handleFilterGedByCompany}
        existingFiles={files}
        existingFolders={folders}
        initialSearchQuery={companySearchQuery}
      />

      {/* Gestão de Empresas Clientes Modal */}
      <CompanyManagerModal
        isOpen={isCompanyManagerOpen}
        onClose={() => setIsCompanyManagerOpen(false)}
      />

      {/* Central de Notas Fiscais (Entradas, Saídas e SEFAZ) View/Modal */}
      <InvoiceEmissionView
        isOpen={isInvoiceEmissionOpen}
        onClose={() => setIsInvoiceEmissionOpen(false)}
        folders={folders}
        onOpenCompanyManager={() => {
          setIsInvoiceEmissionOpen(false);
          setIsCompanyManagerOpen(true);
        }}
        onOpenSefazModule={() => {
          setIsInvoiceEmissionOpen(false);
          setIsSefazModuleOpen(true);
        }}
        onInvoiceCreated={() => {
          fetchFilesFromApi().then(apiFiles => {
            if (apiFiles && Array.isArray(apiFiles)) {
              setFiles(apiFiles);
            }
          }).catch(() => {});
        }}
      />

      {/* Módulo Especialista de Integração Web Services SEFAZ (DF-e, Certificados A1 & GED) */}
      <SefazWebServiceModule
        isOpen={isSefazModuleOpen}
        onClose={() => setIsSefazModuleOpen(false)}
        folders={folders}
        onDocumentImported={() => {
          fetchFilesFromApi().then(apiFiles => {
            if (apiFiles && Array.isArray(apiFiles)) {
              setFiles(apiFiles);
            }
          }).catch(() => {});
        }}
      />

      {/* Lixeira & Backup de Recuperação (Restauração e Exclusão Permanente exclusivas por Administradores) */}
      <RecycleBinModal
        isOpen={isRecycleBinOpen}
        onClose={() => {
          setIsRecycleBinOpen(false);
          refreshTrashCount();
        }}
        currentUser={currentUser}
        onItemRestored={() => {
          fetchFilesFromApi().then(apiFiles => {
            if (apiFiles && Array.isArray(apiFiles)) setFiles(apiFiles);
          }).catch(() => {});
          fetchFoldersFromApi().then(apiFolders => {
            if (apiFolders && Array.isArray(apiFolders)) setFolders(apiFolders);
          }).catch(() => {});
          fetchStorageMetrics();
          refreshTrashCount();
          notifyBroadcastSync();
        }}
        onPreviewFile={(file) => setViewingFile(file)}
      />

      {/* Guia Escala 6x1 & EC 141 Modal */}
      <EscalaEC141Modal
        isOpen={isEscalaModalOpen}
        onClose={() => setIsEscalaModalOpen(false)}
      />

      {/* Manual do Usuário e Guia Operacional Modal */}
      <UserManualModal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
      />

      {/* Simulador de Salário Líquido & Calculadora Trabalhista */}
      <SalaryCalculatorModal
        isOpen={isSalaryCalculatorOpen}
        onClose={() => setIsSalaryCalculatorOpen(false)}
      />

      {/* Portais Fiscais Externos Drawer */}
      <PortalsDrawer
        isOpen={isPortalsDrawerOpen}
        onClose={() => setIsPortalsDrawerOpen(false)}
      />

      {/* Assistente Virtual Contábil com Inteligência Artificial */}
      {currentUser && <MvrjAssistantWidget />}

    </div>
  );
}
