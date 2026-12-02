import React, { useState } from 'react';
import { 
  Home, 
  FileText, 
  List,
  PlusCircle, 
  Users, 
  User,
  Briefcase,
  Building2,
  ShieldCheck,
  ChevronDown, 
  ChevronRight,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  currentPath, 
  onNavigate, 
  mobileOpen = false, 
  onCloseMobile 
}) => {
  const { userRole, canCreatePOP, isSuperAdmin, isSectorAdmin, allUsersList } = useAuth();

  const [openPOPs, setOpenPOPs] = useState(true);
  const [openPessoas, setOpenPessoas] = useState(true);

  const isLinkActive = (path: string) => currentPath === path;

  const handleNav = (path: string) => {
    onNavigate(path);
    onCloseMobile?.();
  };

  const navItemClass = (active: boolean) =>
    `w-full group flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-colors text-left ${
      active
        ? 'bg-slate-100 text-slate-900 font-semibold'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium'
    }`;

  const iconClass = (active: boolean) =>
    `w-4 h-4 shrink-0 transition-colors ${
      active ? 'text-slate-900' : 'text-slate-400 group-hover:text-slate-600'
    }`;

  const subNavItemClass = (active: boolean) =>
    `w-full group flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors text-left ${
      active
        ? 'text-slate-900 font-semibold bg-slate-100/80'
        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50 font-medium'
    }`;

  const subIconClass = (active: boolean) =>
    `w-3.5 h-3.5 shrink-0 transition-colors ${
      active ? 'text-slate-800' : 'text-slate-400 group-hover:text-slate-600'
    }`;

  const pendingUsersCount = isSuperAdmin() 
    ? (allUsersList || []).filter(u => u.account_status === 'PENDENTE').length 
    : 0;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white text-slate-800 w-64 border-r border-slate-200/80 select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 border-b border-slate-200/80 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="h-8 flex items-center justify-center">
            <img src="/logo-rufato.png" alt="Rufato" className="h-7 w-auto object-contain" />
          </div>
          <div>
            <div className="font-bold text-slate-900 text-sm tracking-tight leading-none">
              POP CONTROL
            </div>
            <div className="text-[10px] text-slate-500 font-medium mt-1">
              Rufato &bull; Enterprise
            </div>
          </div>
        </div>

        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="lg:hidden text-slate-400 hover:text-slate-700 p-1 rounded-md"
            title="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4 text-xs">
        {/* Section: Principal */}
        <div className="space-y-0.5">
          <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-3 pb-1">
            Geral
          </div>

          <button
            onClick={() => handleNav('/')}
            className={navItemClass(isLinkActive('/'))}
          >
            <Home className={iconClass(isLinkActive('/'))} />
            <span>Dashboard</span>
          </button>

          {/* POPs Accordion */}
          <div>
            <button
              onClick={() => setOpenPOPs(!openPOPs)}
              className="w-full group flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-slate-400 group-hover:text-slate-600 transition-colors" />
                <span>POPs</span>
              </div>
              {openPOPs ? (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>

            {openPOPs && (
              <div className="mt-1 ml-4 pl-2.5 border-l border-slate-200/80 space-y-0.5">
                <button
                  onClick={() => handleNav('/pops')}
                  className={subNavItemClass(isLinkActive('/pops'))}
                >
                  <List className={subIconClass(isLinkActive('/pops'))} />
                  <span>Todos os POPs</span>
                </button>

                {canCreatePOP() && (
                  <button
                    onClick={() => handleNav('/pops/criar')}
                    className={subNavItemClass(isLinkActive('/pops/criar'))}
                  >
                    <PlusCircle className={subIconClass(isLinkActive('/pops/criar'))} />
                    <span>Criar Novo POP</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Section: Organização & RH */}
        {(isSuperAdmin() || isSectorAdmin() || userRole === 'ADMINISTRADOR' || userRole === 'RH' || userRole === 'GESTOR') && (
          <div className="space-y-0.5">
            <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-3 pt-2 pb-1">
              Organização
            </div>

            {/* Colaboradores & Cargos */}
            <div>
              <button
                onClick={() => setOpenPessoas(!openPessoas)}
                className="w-full group flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-slate-400 group-hover:text-slate-600 transition-colors" />
                  <span>Colaboradores & Cargos</span>
                </div>
                {openPessoas ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

              {openPessoas && (
                <div className="mt-1 ml-4 pl-2.5 border-l border-slate-200/80 space-y-0.5">
                  <button
                    onClick={() => handleNav('/pessoas/funcionarios')}
                    className={subNavItemClass(isLinkActive('/pessoas/funcionarios'))}
                  >
                    <User className={subIconClass(isLinkActive('/pessoas/funcionarios'))} />
                    <span>Funcionários</span>
                  </button>

                  <button
                    onClick={() => handleNav('/pessoas/cargos')}
                    className={subNavItemClass(isLinkActive('/pessoas/cargos'))}
                  >
                    <Briefcase className={subIconClass(isLinkActive('/pessoas/cargos'))} />
                    <span>Cargos</span>
                  </button>

                  <button
                    onClick={() => handleNav('/setores')}
                    className={subNavItemClass(isLinkActive('/setores') || isLinkActive('/pessoas/setores'))}
                  >
                    <Building2 className={subIconClass(isLinkActive('/setores') || isLinkActive('/pessoas/setores'))} />
                    <span>Setores</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Section: Sistema */}
        <div className="space-y-0.5">
          <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-3 pt-2 pb-1">
            Sistema
          </div>

          {/* Controle de Acesso (RBAC) */}
          <button
            onClick={() => handleNav('/controle-acesso')}
            className={navItemClass(isLinkActive('/controle-acesso'))}
          >
            <ShieldCheck className={iconClass(isLinkActive('/controle-acesso'))} />
            <span className="flex-1 text-left">Controle de Acesso</span>
            {pendingUsersCount > 0 && (
              <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 font-bold rounded-full text-[10px]">
                {pendingUsersCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Footer System Status */}
      <div className="p-3.5 border-t border-slate-200/80 text-[11px] text-slate-500 flex items-center justify-between shrink-0">
        <span className="truncate">Rufato Indústria</span>
        <span className="inline-flex items-center gap-1.5 text-slate-500 font-medium shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          v3.0
        </span>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block h-screen sticky top-0 z-20 shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-2xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
