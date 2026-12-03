import * as React from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  List,
  Target,
  Mail,
  FileText,
  Zap,
  BarChart3,
  Settings,
  HelpCircle,
  User,
  ChevronRight,
  ChevronDown,
  Tag,
  TrendingUp,
  Globe,
  Menu,
  ShieldCheck,
  Smartphone,
  Leaf
} from "lucide-react";
import { cn } from "@/lib/utils";
import logoAsset from "@/assets/digitale-logo-white.png.asset.json";
import { useAuthStore } from "@/hooks/use-auth";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";

interface NavItem {
  label: string;
  icon: React.ElementType;
  href?: string;
  items?: { label: string; icon: React.ElementType; href: string }[];
}

const sidebarStructure: { group: string; items: NavItem[] }[] = [
  {
    group: "Principal",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
    ],
  },
  {
    group: "Marketing",
    items: [
      {
        label: "Campanhas",
        icon: Mail,
        items: [
          { label: "Todas as campanhas", icon: Mail, href: "/campaigns" },
          { label: "SMS", icon: Smartphone, href: "/campaigns" },
          { label: "WhatsApp", icon: Zap, href: "/campaigns" },
        ],
      },
      { label: "Templates", icon: FileText, href: "/templates" },
      { label: "E-mails", icon: Mail, href: "/email-templates" },
      { label: "Automações", icon: Zap, href: "/automations" },
      { label: "RANKING", icon: TrendingUp, href: "/ranking" },
    ],
  },
  {
    group: "Prospecção",
    items: [
      {
        label: "LEADS APROVADOS",
        icon: Target,
        href: "/leads-aprovados",
      },
    ],
  },
  {
    group: "Contatos",
    items: [
      {
        label: "Contatos",
        icon: Users,
        items: [
          { label: "Todos os contatos", icon: Users, href: "/contacts" },
          { label: "Listas", icon: List, href: "/lists" },
          { label: "Segmentos", icon: Target, href: "/segments" },
          { label: "Tags", icon: Tag, href: "/tags" },
        ],
      },
    ],
  },
  {
    group: "Analytics",
    items: [
      {
        label: "Desempenho",
        icon: BarChart3,
        items: [
          { label: "Relatórios", icon: BarChart3, href: "/reports" },
          { label: "Métricas", icon: TrendingUp, href: "/metrics" },
        ],
      },
    ],
  },
  {
    group: "Administração",
    items: [
      {
        label: "Usuários e Permissões",
        icon: ShieldCheck,
        href: "/usuarios",
      },
    ],
  },
  {
    group: "Configurações",
    items: [
      {
        label: "Ajustes",
        icon: Settings,
        items: [
          { label: "Geral", icon: Settings, href: "/settings" },
          { label: "Domínio", icon: Globe, href: "/settings/domain" as any },
          { label: "Equipe", icon: ShieldCheck, href: "/settings/team" as any },
          { label: "Gerenciar Tutoriais", icon: HelpCircle, href: "/settings/help" as any },
        ],
      },
    ],
  },
];

export function AppSidebar() {
  const [open, setOpen] = React.useState(false);
  const { user } = useAuthStore();

  const SidebarContent = () => {

    const isMaster = user?.role === "Desenvolvedor";
    const isSdk = String(user?.role) === "SDK";

    const filteredStructure = isSdk
      ? [{
          group: "Marketing",
          items: sidebarStructure
            .find((g) => g.group === "Marketing")!
            .items.filter((item) => item.href === "/templates"),
        }]
      : sidebarStructure.filter((group) => {
          if (group.group === "Analytics") return false;
          if (group.group === "Principal") return false; // Dashboard temporariamente fora do menu.
          if (group.group === "Administração" ||
              group.group === "Configurações") {
            return isMaster;
          }
          return true;
        });

    return (
      <div className="flex h-full flex-col bg-[#1e2d4d] relative overflow-hidden">
        {/* Pattern background */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.05] pattern-grid" />
        
        {/* Logo */}
        <div className="flex h-20 items-center border-b border-white/10 px-4 relative z-10 bg-[#1e2d4d]/80 backdrop-blur-sm">
          <div className="flex w-full items-center justify-between gap-2">
            <img
              src={logoAsset.url}
              alt="Digitale Têxtil — Tecidos de Alta Tecnologia"
              className="h-[50px] w-[80px] shrink-0 object-contain"
            />
            <HoverCard openDelay={80} closeDelay={80}>
              <HoverCardTrigger asChild>
                <button
                  type="button"
                  aria-label="Compromisso ambiental Digitale Têxtil"
                  className="flex shrink-0 items-center gap-1 px-2 py-1 rounded-full bg-[#163a3d] border border-[#1d4d50] text-[8px] font-bold text-[#20b88d] uppercase tracking-normal whitespace-nowrap transition-colors hover:bg-[#1b4a4d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20b88d]/60"
                >
                  <div className="h-1 w-1 rounded-sm bg-[#20b88d]" />
                  #Sustentabilidade
                </button>
              </HoverCardTrigger>
              <HoverCardContent
                side="bottom"
                align="start"
                sideOffset={10}
                className="w-72 rounded-xl border border-[#1d4d50] bg-[#0f2b2e] p-4 text-white shadow-2xl"
              >
                <div className="mb-2 flex items-center gap-2">
                  <Leaf className="h-4 w-4 text-[#20b88d]" />
                  <span className="text-sm font-bold text-[#20b88d]">
                    Compromisso Ambiental
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-white/80">
                  Estamos comprometidos com práticas sustentáveis, reduzindo
                  nosso impacto ambiental e promovendo um futuro mais verde para
                  as próximas gerações.
                </p>
              </HoverCardContent>
            </HoverCard>
          </div>
        </div>

        {/* Navigation */}
        <ScrollArea className="flex-1 px-4 py-6 scrollbar-white">
          {filteredStructure.map((group, idx) => (
            <div key={group.group} className={cn("mb-8", idx === 0 && "mt-0")}>
              <h2 className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.1em] text-white/40">
                {group.group}
              </h2>
              <nav className="space-y-1">
                {group.items.filter(item =>
                  item.href !== "/ranking" ||
                  ["Desenvolvedor", "Diretoria", "Gerência"].includes(
                    String(user?.role)
                  )
                ).map((item) => (
                  <SidebarItem key={item.label} item={item} />
                ))}
              </nav>
            </div>
          ))}
        </ScrollArea>

        {/* Footer */}
        <div className="border-t border-white/10 p-4 space-y-1">
          <Link
            to={"/ajuda" as any}
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-white/70 transition-all hover:bg-white/10 hover:text-white cursor-pointer group"
          >
            <HelpCircle className="h-4 w-4 transition-transform group-hover:scale-110" />
            <span>Central de Ajuda</span>
          </Link>
          <div className="flex items-center gap-3 rounded-xl px-3 py-3 bg-white/5 mt-2 border border-white/10">
            <div className="h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center text-xs text-white font-bold shadow-inner border border-white/10">
              {user?.initials || '??'}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="truncate text-xs text-white font-bold">{user?.name || 'Usuário'}</p>
              <p className="truncate text-[10px] text-white/50 font-medium">{user?.role || 'Acessando...'}</p>
            </div>
          </div>
        </div>
      </div>
    );
  };


  const currentPath = useLocation().pathname;

  React.useEffect(() => {
    setOpen(false);
  }, [currentPath]);

  return (
    <>
      <div className="lg:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Abrir menu de navegacao"
              className="fixed left-4 top-4 z-50 flex h-10 w-10
                         items-center justify-center rounded-lg
                         border bg-white shadow-md"
            >
              <Menu className="h-5 w-5 text-primary" />
            </button>
          </SheetTrigger>

          <SheetContent
            side="left"
            className="h-[100dvh] w-[280px] max-w-[85vw] p-0"
          >
            <SheetHeader className="sr-only">
              <SheetTitle>Menu de navegação</SheetTitle>
            </SheetHeader>
            <SidebarContent />
          </SheetContent>
        </Sheet>
      </div>

      <aside
        className="fixed left-0 top-0 z-40 hidden
                   h-screen w-[240px] border-r border-white/10
                   bg-[#1e2d4d] shadow-2xl lg:block"
      >
        <SidebarContent />
      </aside>
    </>
  );
}

function SidebarItem({ item }: { item: NavItem }) {
  const location = useLocation();
  const [isOpen, setIsOpen] = React.useState(false);
  
  const isActive = item.href ? location.pathname === item.href : false;
  const hasSubItems = item.items && item.items.length > 0;
  const isChildActive = item.items?.some(child => location.pathname === child.href);

  React.useEffect(() => {
    if (isChildActive) setIsOpen(true);
  }, [isChildActive]);

  if (hasSubItems) {
    return (
      <div className="space-y-1">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            "flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
            (isOpen || isChildActive) ? "text-white bg-white/15 shadow-sm" : "text-white/70",
            "hover:bg-white/10 hover:text-white active:scale-[0.98]"
          )}
        >
          <div className="flex items-center gap-3">
            <item.icon className={cn("h-4 w-4", (isOpen || isChildActive) && "text-white")} />
            <span>{item.label}</span>
          </div>
          <ChevronRight className={cn(
            "h-3.5 w-3.5 transition-transform duration-200",
            isOpen && "rotate-90"
          )} />
        </button>
        {isOpen && (
          <div className="ml-4 space-y-1 border-l border-white/10 pl-4 py-1">
            {item.items!.map((sub) => (
              <Link
                key={sub.href}
                to={sub.href as any}
                className={cn(
                  "block rounded-md px-3 py-1.5 text-xs font-medium transition-all",
                  location.pathname === sub.href
                    ? "text-white font-bold bg-white/10"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                )}
              >
                {sub.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <Link
      to={item.href as any}
      className={cn(
        "group flex items-center justify-between rounded-lg px-3 py-2 text-sm font-bold transition-all duration-200",
        isActive 
          ? "bg-white text-primary shadow-xl scale-[1.02] translate-x-1" 
          : "text-white/80 hover:bg-white/10 hover:text-white active:scale-[0.98]"
      )}
    >
      <div className="flex items-center gap-3">
        <item.icon className="h-4 w-4 transition-transform group-hover:scale-110" />
        <span>{item.label}</span>
      </div>
    </Link>
  );
}
