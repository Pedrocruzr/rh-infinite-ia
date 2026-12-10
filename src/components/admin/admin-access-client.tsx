"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  X,
} from "lucide-react";

type AgentUsageItem = {
  slug: string;
  name: string;
  count: number;
};

type AdminUserRow = {
  id: string;
  email: string;
  fullName: string;
  companyName: string;
  emailConfirmed: boolean;
  createdAt: string | null;
  lastSignInAt: string | null;
  lastActivityAt: string | null;
  hasLoggedIn: boolean;
  usageStage: "usando" | "logou" | "nao_logou";
  isAdmin: boolean;
  isInternalAdmin: boolean;
  subscriptionId: string | null;
  subscriptionStatus: string;
  isActive: boolean;
  planCode: string | null;
  planName: string;
  currentPeriodEnd: string | null;
  credits: number;
  creditsRemaining: number;
  creditsUsed: number;
  creditsTotal: number;
  assessmentsGenerated: number;
  assessmentsPending: number;
  agentRunsCount: number;
  invitationsCount: number;
  unlocksCount: number;
  totalUsageCount: number;
  agentsUsed: AgentUsageItem[];
};

type ActivityItem = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  isInternalAdmin: boolean;
  type: "assessment" | "unlock" | "agent_run" | "invite";
  label: string;
  agentName: string;
  detail: string;
  creditsDelta: number;
  createdAt: string;
};

type PlanOption = {
  id: string;
  code: string;
  name: string;
  monthlyCredits: number;
};

type Stats = {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  totalCredits: number;
  clientTotal?: number;
  clientLoggedIn?: number;
  clientNeverLoggedIn?: number;
  clientActivelyUsing?: number;
  clientCreditsUsed?: number;
  clientCreditsRemaining?: number;
  clientAssessmentsGenerated?: number;
};

type GrantResult = {
  email: string;
  createdNewUser: boolean;
  generatedPassword: string | null;
  planName: string;
  credits: number;
  expiresAt: string;
  emailSent: boolean;
  emailWarning: string | null;
};

const DURATION_OPTIONS = [
  { label: "7 dias (Teste)", value: 7 },
  { label: "30 dias (1 mês)", value: 30 },
  { label: "90 dias (Trimestral)", value: 90 },
  { label: "180 dias (Semestral)", value: 180 },
  { label: "365 dias (Anual)", value: 365 },
  { label: "Vitalício (10 anos)", value: 3650 },
];

function formatDateBr(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const yearsDiff = (d.getTime() - Date.now()) / (1000 * 60 * 60 * 24 * 365);
  if (yearsDiff >= 5) return "Vitalício";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

function formatDateTimeBr(iso?: string | null) {
  if (!iso) return "Nunca";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function AdminAccessClient({ adminEmail }: { adminEmail: string }) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [plans, setPlans] = useState<PlanOption[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    totalCredits: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Grant form state
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [planCode, setPlanCode] = useState("start");
  const [credits, setCredits] = useState<number>(29);
  const [durationDays, setDurationDays] = useState<number>(30);
  const [password, setPassword] = useState("");
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [grantResult, setGrantResult] = useState<GrantResult | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Table filter state
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [planFilter, setPlanFilter] = useState<string>("all");

  // Row action modal state
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [creditsModalUser, setCreditsModalUser] = useState<AdminUserRow | null>(null);
  const [extraCredits, setExtraCredits] = useState<number>(10);
  const [extraCreditsDays, setExtraCreditsDays] = useState<number>(30);

  const [editModalUser, setEditModalUser] = useState<AdminUserRow | null>(null);
  const [editPlanCode, setEditPlanCode] = useState<string>("start");
  const [editDurationDays, setEditDurationDays] = useState<number>(30);

  // Active Admin Tab
  const [activeTab, setActiveTab] = useState<"manage" | "usage" | "delete">("manage");
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
  const [usageSearch, setUsageSearch] = useState("");
  const [usageStageFilter, setUsageStageFilter] = useState<"all" | "usando" | "logou" | "nao_logou">("all");
  const [hideInternalAdmins, setHideInternalAdmins] = useState(true);

  const [deleteSearch, setDeleteSearch] = useState("");
  const [deleteModalUser, setDeleteModalUser] = useState<AdminUserRow | null>(null);
  const [deleteSuccessMessage, setDeleteSuccessMessage] = useState<string | null>(null);

  const [passwordBanner, setPasswordBanner] = useState<{
    email: string;
    password: string;
  } | null>(null);

  const fetchData = useCallback(async (isSilent = false) => {
    try {
      if (isSilent) setRefreshing(true);
      else setLoading(true);
      setErrorMessage(null);

      const res = await fetch("/api/admin/access", { cache: "no-store" });
      const data = await res.json();

      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Não foi possível carregar os acessos.");
      }

      setUsers(data.users ?? []);
      setPlans(data.plans ?? []);
      setRecentActivity(data.recentActivity ?? []);
      setStats(
        data.stats ?? {
          totalUsers: 0,
          activeUsers: 0,
          inactiveUsers: 0,
          totalCredits: 0,
        }
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Erro ao carregar dados.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  function handlePlanSelectChange(nextCode: string) {
    setPlanCode(nextCode);
    const matched = plans.find((p) => p.code === nextCode);
    if (matched && matched.monthlyCredits > 0) {
      setCredits(matched.monthlyCredits);
    }
  }

  async function handleGrantSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || submitting) return;

    setSubmitting(true);
    setErrorMessage(null);
    setGrantResult(null);

    try {
      const res = await fetch("/api/admin/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim(),
          password: password.trim(),
          planCode,
          credits: Number(credits),
          durationDays: Number(durationDays),
          sendWelcomeEmail,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Falha ao liberar acesso.");
      }

      setGrantResult({
        email: data.email,
        createdNewUser: Boolean(data.createdNewUser),
        generatedPassword: data.generatedPassword || null,
        planName: data.planName,
        credits: Number(data.credits ?? 0),
        expiresAt: data.expiresAt,
        emailSent: Boolean(data.emailSent),
        emailWarning: data.emailWarning || null,
      });

      setEmail("");
      setName("");
      setPassword("");
      await fetchData(true);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Erro ao liberar acesso.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyText(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } catch {}
  }

  async function handleToggleAccess(row: AdminUserRow) {
    if (busyUserId) return;
    setBusyUserId(row.id);
    setErrorMessage(null);

    try {
      const payload = row.isActive
        ? { action: "revoke_access", userId: row.id }
        : {
            action: "activate_access",
            userId: row.id,
            planCode: row.planCode || "start",
            durationDays: 30,
          };

      const res = await fetch("/api/admin/access", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Não foi possível alterar o status.");
      }
      await fetchData(true);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Erro ao atualizar status.");
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleAddCreditsConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!creditsModalUser || busyUserId) return;
    setBusyUserId(creditsModalUser.id);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/admin/access", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_credits",
          userId: creditsModalUser.id,
          credits: Number(extraCredits),
          durationDays: Number(extraCreditsDays),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Erro ao adicionar créditos.");
      }
      setCreditsModalUser(null);
      await fetchData(true);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Erro ao adicionar créditos.");
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleEditPlanConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!editModalUser || busyUserId) return;
    setBusyUserId(editModalUser.id);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/admin/access", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "activate_access",
          userId: editModalUser.id,
          planCode: editPlanCode,
          durationDays: Number(editDurationDays),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Erro ao atualizar plano.");
      }
      setEditModalUser(null);
      await fetchData(true);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Erro ao atualizar plano.");
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleResetPassword(row: AdminUserRow) {
    if (busyUserId) return;
    setBusyUserId(row.id);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/admin/access", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset_password",
          userId: row.id,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Erro ao redefinir senha.");
      }
      setPasswordBanner({
        email: row.email,
        password: data.generatedPassword,
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Erro ao redefinir senha.");
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleDeleteUserConfirm() {
    if (!deleteModalUser || busyUserId) return;
    setBusyUserId(deleteModalUser.id);
    setErrorMessage(null);
    setDeleteSuccessMessage(null);

    try {
      const res = await fetch("/api/admin/access", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: deleteModalUser.id,
          email: deleteModalUser.email,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Erro ao excluir acesso.");
      }
      setDeleteSuccessMessage(
        data.message || `Acesso de ${deleteModalUser.email} excluído com sucesso.`
      );
      setDeleteModalUser(null);
      await fetchData(true);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Erro ao excluir acesso.");
    } finally {
      setBusyUserId(null);
    }
  }

  const monitoredUsers = useMemo(() => {
    const q = usageSearch.trim().toLowerCase();
    return users
      .filter((u) => {
        if (hideInternalAdmins && u.isInternalAdmin) return false;
        if (usageStageFilter !== "all" && u.usageStage !== usageStageFilter) return false;
        if (!q) return true;
        return (
          u.email.toLowerCase().includes(q) ||
          u.fullName.toLowerCase().includes(q) ||
          u.companyName.toLowerCase().includes(q) ||
          u.planName.toLowerCase().includes(q) ||
          (u.agentsUsed ?? []).some((ag) => ag.name.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        // Order: using -> logged in -> never logged in, then most recent activity
        const rank = { usando: 3, logou: 2, nao_logou: 1 } as const;
        if (rank[b.usageStage] !== rank[a.usageStage]) {
          return rank[b.usageStage] - rank[a.usageStage];
        }
        const actA = a.lastActivityAt ? new Date(a.lastActivityAt).getTime() : 0;
        const actB = b.lastActivityAt ? new Date(b.lastActivityAt).getTime() : 0;
        return actB - actA;
      });
  }, [users, usageSearch, usageStageFilter, hideInternalAdmins]);

  const visibleActivity = useMemo(() => {
    return recentActivity.filter((item) => !(hideInternalAdmins && item.isInternalAdmin));
  }, [recentActivity, hideInternalAdmins]);

  const deletableUsers = useMemo(() => {
    const q = deleteSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (u.isAdmin) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        u.companyName.toLowerCase().includes(q)
      );
    });
  }, [users, deleteSearch]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === "active" && !u.isActive) return false;
      if (statusFilter === "inactive" && u.isActive) return false;
      if (planFilter !== "all" && (u.planCode || "none") !== planFilter) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        u.companyName.toLowerCase().includes(q) ||
        u.planName.toLowerCase().includes(q)
      );
    });
  }, [users, search, statusFilter, planFilter]);

  const selectablePlans: PlanOption[] =
    plans.length > 0
      ? plans
      : [
          { id: "start", code: "start", name: "Completo (Stacker RH)", monthlyCredits: 29 },
          {
            id: "recrutamento_selecao",
            code: "recrutamento_selecao",
            name: "Recrutamento & Seleção",
            monthlyCredits: 15,
          },
          {
            id: "perfil_comportamental",
            code: "perfil_comportamental",
            name: "Teste de Perfil Comportamental",
            monthlyCredits: 9,
          },
        ];

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.08),transparent_22%),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.08),transparent_24%),linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.14),transparent_26%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.10),transparent_24%),linear-gradient(180deg,#07111f_0%,#0b1728_100%)] dark:text-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 md:py-8">
        {/* Header */}
        <section className="overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white/85 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-white/10 dark:bg-[#102033]/75 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/20 bg-sky-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-sky-700 dark:border-sky-400/25 dark:bg-sky-400/10 dark:text-sky-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin exclusivo • {adminEmail}
              </div>
              <h1 className="mt-4 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                Tabela de Acessos (Admin)
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
                Libere novos e-mails com plano, créditos e validade, gerencie assinaturas ativas e controle acessos da plataforma em tempo real.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void fetchData(true)}
              disabled={refreshing || loading}
              className="inline-flex items-center justify-center gap-2 self-start rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-white/12 dark:bg-[#0c1828] dark:text-slate-200 dark:hover:bg-[#13253c]"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              Atualizar lista
            </button>
          </div>

          {/* KPIs */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-[#0a1524]/70">
              <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <span>Total de contas</span>
                <Users className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-950 dark:text-white">
                {stats.totalUsers}
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/10">
              <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <span>Acessos ativos</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-emerald-900 dark:text-emerald-200">
                {stats.activeUsers}
              </p>
            </div>

            <div className="rounded-2xl border border-rose-200/80 bg-rose-50/60 p-4 dark:border-rose-500/20 dark:bg-rose-500/10">
              <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-rose-700 dark:text-rose-300">
                <span>Inativos / Bloq.</span>
                <Lock className="h-4 w-4 text-rose-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-rose-900 dark:text-rose-200">
                {stats.inactiveUsers}
              </p>
            </div>

            <div className="rounded-2xl border border-sky-200/80 bg-sky-50/60 p-4 dark:border-sky-500/20 dark:bg-sky-500/10">
              <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-sky-700 dark:text-sky-300">
                <span>Créditos ativos</span>
                <Coins className="h-4 w-4 text-sky-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-sky-900 dark:text-sky-200">
                {new Intl.NumberFormat("pt-BR").format(stats.totalCredits)}
              </p>
            </div>
          </div>
          {/* Tabs: Gerenciar Acessos | Monitoramento & Uso | Excluir Acesso */}
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-5 dark:border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab("manage")}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${
                activeTab === "manage"
                  ? "bg-sky-600 text-white shadow-md shadow-sky-600/20"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-[#0a1524] dark:text-slate-300 dark:hover:bg-[#13253c]"
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Liberar &amp; Gerenciar Acessos
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("usage")}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${
                activeTab === "usage"
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                  : "border border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100/80 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
              }`}
            >
              <Activity className="h-4 w-4" />
              Monitoramento &amp; Uso
              {(stats.clientActivelyUsing ?? 0) > 0 ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    activeTab === "usage"
                      ? "bg-white/20 text-white"
                      : "bg-emerald-600 text-white"
                  }`}
                >
                  {stats.clientActivelyUsing} usando
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("delete");
                setDeleteSuccessMessage(null);
              }}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${
                activeTab === "delete"
                  ? "bg-rose-600 text-white shadow-md shadow-rose-600/20"
                  : "border border-rose-200 bg-rose-50/60 text-rose-700 hover:bg-rose-100/70 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
              }`}
            >
              <Trash2 className="h-4 w-4" />
              Excluir Acesso
            </button>
          </div>
        </section>

        {activeTab === "usage" ? (
          <div className="flex flex-col gap-6">
            {/* Client Adoption KPIs */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-[1.75rem] border border-emerald-200/80 bg-white/90 p-5 shadow-sm dark:border-emerald-500/20 dark:bg-[#102033]/80">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  <span>Já Logaram</span>
                  <LogIn className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="mt-2.5 text-3xl font-bold text-slate-950 dark:text-white">
                  {stats.clientLoggedIn ?? 0}
                  <span className="ml-1.5 text-sm font-medium text-slate-500 dark:text-slate-400">
                    / {stats.clientTotal ?? 0} clientes
                  </span>
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {(stats.clientTotal ?? 0) > 0
                    ? `${Math.round(((stats.clientLoggedIn ?? 0) / (stats.clientTotal ?? 1)) * 100)}% conseguiram entrar na plataforma`
                    : "Nenhum cliente cadastrado ainda"}
                </p>
              </div>

              <div className="rounded-[1.75rem] border border-sky-200/80 bg-white/90 p-5 shadow-sm dark:border-sky-500/20 dark:bg-[#102033]/80">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                  <span>Usando os Agentes</span>
                  <Bot className="h-4 w-4 text-sky-500" />
                </div>
                <p className="mt-2.5 text-3xl font-bold text-slate-950 dark:text-white">
                  {stats.clientActivelyUsing ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {stats.clientAssessmentsGenerated ?? 0} relatórios concluídos por clientes
                </p>
              </div>

              <div className="rounded-[1.75rem] border border-amber-200/80 bg-white/90 p-5 shadow-sm dark:border-amber-500/20 dark:bg-[#102033]/80">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  <span>Nunca Logaram</span>
                  <Clock className="h-4 w-4 text-amber-500" />
                </div>
                <p className="mt-2.5 text-3xl font-bold text-slate-950 dark:text-white">
                  {stats.clientNeverLoggedIn ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Contas liberadas aguardando 1º acesso
                </p>
              </div>

              <div className="rounded-[1.75rem] border border-violet-200/80 bg-white/90 p-5 shadow-sm dark:border-violet-500/20 dark:bg-[#102033]/80">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                  <span>Créditos (Clientes)</span>
                  <Coins className="h-4 w-4 text-violet-500" />
                </div>
                <p className="mt-2.5 text-3xl font-bold text-slate-950 dark:text-white">
                  {new Intl.NumberFormat("pt-BR").format(stats.clientCreditsUsed ?? 0)}
                  <span className="ml-1.5 text-sm font-medium text-slate-500 dark:text-slate-400">
                    usados
                  </span>
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {new Intl.NumberFormat("pt-BR").format(stats.clientCreditsRemaining ?? 0)} créditos ainda disponíveis
                </p>
              </div>
            </section>

            {/* Detailed Monitoring Table */}
            <section className="overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white/95 shadow-[0_18px_50px_rgba(15,23,42,0.05)] backdrop-blur-xl dark:border-white/10 dark:bg-[#102033]/80">
              <div className="flex flex-col gap-3 border-b border-slate-200/80 p-5 dark:border-white/10 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={usageSearch}
                    onChange={(e) => setUsageSearch(e.target.value)}
                    placeholder="Buscar cliente, e-mail ou agente usado..."
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-white/15 dark:bg-[#0a1524] dark:text-white dark:placeholder:text-slate-500"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1 text-xs font-semibold dark:border-white/10 dark:bg-[#0a1524]">
                    {(
                      [
                        { key: "all", label: "Todos" },
                        { key: "usando", label: "Usando" },
                        { key: "logou", label: "Só logou" },
                        { key: "nao_logou", label: "Nunca logou" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setUsageStageFilter(tab.key)}
                        className={`rounded-lg px-3 py-1.5 transition ${
                          usageStageFilter === tab.key
                            ? "bg-white text-slate-950 shadow-sm dark:bg-emerald-600 dark:text-white"
                            : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 dark:border-white/10 dark:bg-[#0a1524] dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={hideInternalAdmins}
                      onChange={(e) => setHideInternalAdmins(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
                    />
                    Ocultar contas Admin
                  </label>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-[#0a1524]/70 dark:text-slate-400">
                      <th className="px-5 py-3.5">Cliente / Plano</th>
                      <th className="px-4 py-3.5">Engajamento</th>
                      <th className="px-4 py-3.5">Último Login / Atividade</th>
                      <th className="px-4 py-3.5">Créditos (Usados / Faltando)</th>
                      <th className="px-4 py-3.5">Agentes &amp; Testes Usados</th>
                      <th className="px-5 py-3.5 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-white/8">
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                          Carregando monitoramento de uso...
                        </td>
                      </tr>
                    ) : monitoredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                          Nenhum usuário encontrado com os filtros selecionados.
                        </td>
                      </tr>
                    ) : (
                      monitoredUsers.map((row) => {
                        const totalCreditsBase = Math.max(row.creditsTotal || 0, row.creditsUsed + row.creditsRemaining);
                        const usedPct =
                          totalCreditsBase > 0
                            ? Math.min(100, Math.round((row.creditsUsed / totalCreditsBase) * 100))
                            : 0;
                        const lowCredits = row.creditsRemaining <= 2 && totalCreditsBase > 0;

                        return (
                          <tr
                            key={row.id}
                            className="transition hover:bg-slate-50/80 dark:hover:bg-white/[0.03]"
                          >
                            <td className="px-5 py-4">
                              <div className="flex flex-col">
                                <span className="font-semibold text-slate-900 dark:text-white">
                                  {row.fullName}
                                </span>
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  {row.email}
                                </span>
                                <span className="mt-1 inline-flex w-fit rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-white/8 dark:text-slate-300">
                                  {row.planName}
                                </span>
                              </div>
                            </td>

                            <td className="px-4 py-4">
                              {row.usageStage === "usando" ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                  Usando agentes
                                </span>
                              ) : row.usageStage === "logou" ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-700 dark:text-sky-300">
                                  <span className="h-2 w-2 rounded-full bg-sky-500" />
                                  Já logou (sem uso)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                                  Nunca logou
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-4 text-xs">
                              <div className="flex flex-col gap-0.5">
                                <span className="font-medium text-slate-700 dark:text-slate-200">
                                  Login: {formatDateTimeBr(row.lastSignInAt)}
                                </span>
                                {row.lastActivityAt && row.lastActivityAt !== row.lastSignInAt ? (
                                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                                    Último uso: {formatDateTimeBr(row.lastActivityAt)}
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                                    Criado em {formatDateBr(row.createdAt)}
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-4 py-4">
                              <div className="min-w-[180px] space-y-1.5">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                                    Usados: <strong>{row.creditsUsed}</strong>
                                  </span>
                                  <span
                                    className={`font-bold ${
                                      lowCredits
                                        ? "text-rose-600 dark:text-rose-400"
                                        : "text-emerald-700 dark:text-emerald-300"
                                    }`}
                                  >
                                    Faltam: {row.creditsRemaining}
                                  </span>
                                </div>
                                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                                  <div
                                    className={`h-full rounded-full transition-all ${
                                      usedPct >= 85
                                        ? "bg-rose-500"
                                        : usedPct >= 50
                                          ? "bg-amber-500"
                                          : "bg-emerald-500"
                                    }`}
                                    style={{ width: `${usedPct}%` }}
                                  />
                                </div>
                                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                                  Total liberado: {totalCreditsBase} créditos ({usedPct}% usado)
                                </p>
                              </div>
                            </td>

                            <td className="px-4 py-4">
                              <div className="flex flex-col gap-1.5">
                                {(row.agentsUsed ?? []).length > 0 ? (
                                  <div className="flex flex-wrap gap-1">
                                    {row.agentsUsed.slice(0, 4).map((ag) => (
                                      <span
                                        key={ag.slug}
                                        className="inline-flex items-center gap-1 rounded-lg border border-sky-500/20 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-800 dark:text-sky-200"
                                      >
                                        {ag.name} ({ag.count})
                                      </span>
                                    ))}
                                    {row.agentsUsed.length > 4 ? (
                                      <span className="text-[11px] text-slate-400">
                                        +{row.agentsUsed.length - 4}
                                      </span>
                                    ) : null}
                                  </div>
                                ) : (
                                  <span className="text-xs text-slate-400 dark:text-slate-500">
                                    Nenhum agente usado ainda
                                  </span>
                                )}
                                {(row.assessmentsGenerated > 0 ||
                                  row.assessmentsPending > 0 ||
                                  row.invitationsCount > 0) && (
                                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {row.assessmentsGenerated} relatório(s) pronto(s)
                                    {row.assessmentsPending > 0
                                      ? ` • ${row.assessmentsPending} em andamento`
                                      : ""}
                                    {row.invitationsCount > 0
                                      ? ` • ${row.invitationsCount} link(s) enviado(s)`
                                      : ""}
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-5 py-4 text-right">
                              <button
                                type="button"
                                disabled={busyUserId === row.id}
                                onClick={() => {
                                  setExtraCredits(10);
                                  setExtraCreditsDays(30);
                                  setCreditsModalUser(row);
                                }}
                                className="inline-flex items-center gap-1 rounded-xl border border-sky-500/25 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/20 disabled:opacity-50 dark:text-sky-300"
                              >
                                + Créditos
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Recent Activity Timeline */}
            <section className="overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white/95 shadow-[0_18px_50px_rgba(15,23,42,0.05)] backdrop-blur-xl dark:border-white/10 dark:bg-[#102033]/80">
              <div className="border-b border-slate-200/80 px-6 py-4 dark:border-white/10">
                <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                  Atividade Recente nos Agentes
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Últimos testes iniciados, relatórios concluídos, desbloqueios e créditos consumidos em ordem cronológica.
                </p>
              </div>

              <div className="divide-y divide-slate-200/70 dark:divide-white/8">
                {visibleActivity.length === 0 ? (
                  <p className="px-6 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    Nenhuma atividade registrada ainda para o filtro selecionado.
                  </p>
                ) : (
                  visibleActivity.slice(0, 20).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-2 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex flex-col">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {item.userName}
                          </span>
                          <span className="text-xs text-slate-400">({item.userEmail})</span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-white/10 dark:text-slate-200">
                            {item.label}
                          </span>
                          <span className="font-medium text-sky-700 dark:text-sky-300">
                            {item.agentName}
                          </span>
                        </div>
                        {item.detail ? (
                          <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {item.detail}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        {item.creditsDelta < 0 ? (
                          <span className="rounded-lg bg-rose-500/10 px-2 py-1 font-bold text-rose-700 dark:text-rose-300">
                            {item.creditsDelta} créditos
                          </span>
                        ) : null}
                        <span className="text-slate-500 dark:text-slate-400">
                          {formatDateTimeBr(item.createdAt)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        ) : activeTab === "delete" ? (
          <section className="overflow-hidden rounded-[2rem] border border-rose-200/80 bg-white/95 shadow-[0_18px_50px_rgba(15,23,42,0.05)] backdrop-blur-xl dark:border-rose-500/20 dark:bg-[#102033]/80">
            <div className="border-b border-rose-200/70 bg-rose-50/70 p-6 dark:border-rose-500/20 dark:bg-rose-500/10 sm:p-8">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-sm">
                  <Trash2 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-rose-950 dark:text-rose-100">
                    Excluir Acesso Permanentemente
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-rose-800/90 dark:text-rose-200/85">
                    Esta ação remove definitivamente o usuário do login, assinatura, créditos e dados vinculados. Se quiser apenas pausar o acesso sem apagar o histórico, use o botão <strong>Bloquear</strong> na aba <em>Liberar &amp; Gerenciar Acessos</em>.
                  </p>
                </div>
              </div>

              {errorMessage ? (
                <div className="mt-4 flex items-center justify-between rounded-2xl border border-rose-300 bg-white px-4 py-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-[#0b1728] dark:text-rose-200">
                  <span>{errorMessage}</span>
                  <button type="button" onClick={() => setErrorMessage(null)}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : null}

              {deleteSuccessMessage ? (
                <div className="mt-4 flex items-center justify-between rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200">
                  <span>{deleteSuccessMessage}</span>
                  <button type="button" onClick={() => setDeleteSuccessMessage(null)}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : null}
            </div>

            <div className="flex flex-col gap-3 border-b border-slate-200/80 p-5 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={deleteSearch}
                  onChange={(e) => setDeleteSearch(e.target.value)}
                  placeholder="Buscar e-mail ou nome para excluir..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-rose-500 dark:border-white/15 dark:bg-[#0a1524] dark:text-white dark:placeholder:text-slate-500"
                />
              </div>

              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {deletableUsers.length} {deletableUsers.length === 1 ? "conta disponível" : "contas disponíveis"} para exclusão
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-[#0a1524]/70 dark:text-slate-400">
                    <th className="px-5 py-3.5">Usuário / E-mail</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Plano</th>
                    <th className="px-4 py-3.5">Créditos</th>
                    <th className="px-5 py-3.5 text-right">Excluir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-white/8">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                        Carregando contas...
                      </td>
                    </tr>
                  ) : deletableUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                        Nenhuma conta encontrada para exclusão.
                      </td>
                    </tr>
                  ) : (
                    deletableUsers.map((row) => (
                      <tr
                        key={row.id}
                        className="transition hover:bg-rose-50/40 dark:hover:bg-rose-500/[0.04]"
                      >
                        <td className="px-5 py-4">
                          <div className="flex flex-col">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {row.fullName}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {row.email}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          {row.isActive ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                              Ativo
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300">
                              Inativo
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-4 text-xs font-medium text-slate-700 dark:text-slate-200">
                          {row.planName}
                        </td>
                        <td className="px-4 py-4 text-xs font-bold text-slate-800 dark:text-slate-100">
                          {new Intl.NumberFormat("pt-BR").format(row.credits)}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            disabled={busyUserId === row.id}
                            onClick={() => setDeleteModalUser(row)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-500 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Excluir Acesso
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <>
        {/* Form: Liberar acesso */}
        <section className="rounded-[2rem] border border-slate-200/80 bg-white/90 p-6 shadow-[0_18px_50px_rgba(15,23,42,0.05)] backdrop-blur-xl dark:border-white/10 dark:bg-[#102033]/75 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
                Liberar acesso para um e-mail
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Se o e-mail já existir, a conta é ativada e atualizada. Se for novo, o sistema cria a conta confirmada automaticamente.
              </p>
            </div>
          </div>

          <form onSubmit={handleGrantSubmit} className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            <div className="lg:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                E-mail *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="cliente@empresa.com.br"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 dark:border-white/15 dark:bg-[#0a1524] dark:text-white dark:placeholder:text-slate-500"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Nome (opcional)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nome do usuário"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 dark:border-white/15 dark:bg-[#0a1524] dark:text-white dark:placeholder:text-slate-500"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Plano
              </label>
              <select
                value={planCode}
                onChange={(e) => handlePlanSelectChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 dark:border-white/15 dark:bg-[#0a1524] dark:text-white"
              >
                {selectablePlans.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-1">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Créditos
              </label>
              <input
                type="number"
                min={0}
                value={credits}
                onChange={(e) => setCredits(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 dark:border-white/15 dark:bg-[#0a1524] dark:text-white"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Validade
              </label>
              <select
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 dark:border-white/15 dark:bg-[#0a1524] dark:text-white"
              >
                {DURATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Senha (opcional)
              </label>
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Automática se conta nova"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 dark:border-white/15 dark:bg-[#0a1524] dark:text-white dark:placeholder:text-slate-500"
              />
            </div>

            <div className="flex items-end lg:col-span-1">
              <button
                type="submit"
                disabled={submitting || !email.trim()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-sky-600/20 transition hover:bg-sky-500 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {submitting ? "Liberando..." : "Liberar"}
              </button>
            </div>

            <div className="sm:col-span-2 lg:col-span-6">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={sendWelcomeEmail}
                  onChange={(e) => setSendWelcomeEmail(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                Enviar e-mail de boas-vindas com o link de acesso e senha provisória
              </label>
            </div>
          </form>

          {/* Error Banner */}
          {errorMessage ? (
            <div className="mt-4 flex items-center justify-between rounded-2xl border border-rose-300/70 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              <span>{errorMessage}</span>
              <button type="button" onClick={() => setErrorMessage(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : null}

          {/* Success Result Banner */}
          {grantResult ? (
            <div className="mt-5 rounded-2xl border border-emerald-300/80 bg-emerald-50/90 p-4 text-sm text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="font-semibold">
                    Acesso liberado com sucesso para {grantResult.email}!
                  </p>
                  <p className="text-xs opacity-90">
                    Plano: <strong>{grantResult.planName}</strong> • Créditos adicionados:{" "}
                    <strong>+{grantResult.credits}</strong> • Validade até{" "}
                    <strong>{formatDateBr(grantResult.expiresAt)}</strong>
                    {grantResult.createdNewUser ? " • Conta nova criada e confirmada" : " • Conta existente atualizada"}
                  </p>
                  {grantResult.generatedPassword ? (
                    <p className="text-xs">
                      Senha provisória:{" "}
                      <code className="rounded bg-emerald-900/10 px-2 py-0.5 font-mono font-bold dark:bg-white/10">
                        {grantResult.generatedPassword}
                      </code>
                    </p>
                  ) : null}
                  {grantResult.emailSent ? (
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      E-mail de boas-vindas enviado com sucesso.
                    </p>
                  ) : null}
                  {grantResult.emailWarning ? (
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                      Aviso de e-mail: {grantResult.emailWarning}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const msg = [
                        `Seu acesso à plataforma Stacker RH foi liberado!`,
                        `Link: https://app.stackercompany.com.br/login`,
                        `E-mail: ${grantResult.email}`,
                        grantResult.generatedPassword
                          ? `Senha provisória: ${grantResult.generatedPassword}`
                          : `Use sua senha já cadastrada.`,
                      ].join("\n");
                      void handleCopyText(msg, "grant-result");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/30 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 shadow-sm transition hover:bg-emerald-50 dark:bg-[#0b1929] dark:text-emerald-200"
                  >
                    {copiedId === "grant-result" ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copiar dados p/ WhatsApp
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setGrantResult(null)}
                    className="rounded-lg p-1.5 opacity-70 hover:opacity-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {/* Password Reset Banner */}
          {passwordBanner ? (
            <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-amber-300/80 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold">Nova senha definida para {passwordBanner.email}</p>
                <p className="mt-1 text-xs">
                  Senha:{" "}
                  <code className="rounded bg-amber-900/10 px-2 py-0.5 font-mono font-bold dark:bg-white/10">
                    {passwordBanner.password}
                  </code>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyText(
                      `Link: https://app.stackercompany.com.br/login\nE-mail: ${passwordBanner.email}\nNova senha: ${passwordBanner.password}`,
                      "reset-pwd"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-600/30 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 dark:bg-[#0b1929] dark:text-amber-200"
                >
                  {copiedId === "reset-pwd" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === "reset-pwd" ? "Copiado!" : "Copiar acesso"}
                </button>
                <button type="button" onClick={() => setPasswordBanner(null)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : null}
        </section>

        {/* Users Access Table */}
        <section className="overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white/90 shadow-[0_18px_50px_rgba(15,23,42,0.05)] backdrop-blur-xl dark:border-white/10 dark:bg-[#102033]/75">
          {/* Filters Toolbar */}
          <div className="flex flex-col gap-3 border-b border-slate-200/80 p-5 dark:border-white/10 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por e-mail, nome ou empresa..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-sky-500 dark:border-white/15 dark:bg-[#0a1524] dark:text-white dark:placeholder:text-slate-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1 text-xs font-semibold dark:border-white/10 dark:bg-[#0a1524]">
                {(
                  [
                    { key: "all", label: "Todos" },
                    { key: "active", label: "Ativos" },
                    { key: "inactive", label: "Inativos" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      statusFilter === tab.key
                        ? "bg-white text-slate-950 shadow-sm dark:bg-sky-600 dark:text-white"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <select
                value={planFilter}
                onChange={(e) => setPlanFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none dark:border-white/15 dark:bg-[#0a1524] dark:text-slate-200"
              >
                <option value="all">Todos os planos</option>
                {selectablePlans.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name}
                  </option>
                ))}
                <option value="none">Sem plano</option>
              </select>

              <span className="ml-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                {filteredUsers.length} {filteredUsers.length === 1 ? "conta" : "contas"}
              </span>
            </div>
          </div>

          {/* Responsive Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-[#0a1524]/70 dark:text-slate-400">
                  <th className="px-5 py-3.5">Usuário / E-mail</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Plano</th>
                  <th className="px-4 py-3.5">Créditos</th>
                  <th className="px-4 py-3.5">Validade</th>
                  <th className="px-4 py-3.5">Último Login</th>
                  <th className="px-5 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/8">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                      Carregando usuários e acessos...
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                      Nenhuma conta encontrada com os filtros atuais.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((row) => {
                    const isBusy = busyUserId === row.id;
                    return (
                      <tr
                        key={row.id}
                        className="transition hover:bg-slate-50/80 dark:hover:bg-white/[0.03]"
                      >
                        <td className="px-5 py-4">
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {row.fullName}
                              </span>
                              {row.isAdmin ? (
                                <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                                  Admin
                                </span>
                              ) : null}
                            </div>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {row.email}
                            </span>
                            {row.companyName ? (
                              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                                {row.companyName}
                              </span>
                            ) : null}
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          {row.isActive ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              Ativo
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300">
                              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                              Inativo
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                            {row.planName}
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800 dark:bg-white/10 dark:text-slate-100">
                            <Coins className="h-3.5 w-3.5 text-amber-500" />
                            {new Intl.NumberFormat("pt-BR").format(row.credits)}
                          </span>
                        </td>

                        <td className="px-4 py-4 text-xs text-slate-600 dark:text-slate-300">
                          {row.isAdmin ? "Ilimitado" : formatDateBr(row.currentPeriodEnd)}
                        </td>

                        <td className="px-4 py-4 text-xs text-slate-500 dark:text-slate-400">
                          {formatDateTimeBr(row.lastSignInAt)}
                        </td>

                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setExtraCredits(10);
                                setExtraCreditsDays(30);
                                setCreditsModalUser(row);
                              }}
                              title="Adicionar créditos"
                              className="inline-flex items-center gap-1 rounded-lg border border-sky-500/25 bg-sky-500/10 px-2.5 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/20 disabled:opacity-50 dark:text-sky-300"
                            >
                              + Créditos
                            </button>

                            {!row.isAdmin ? (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setEditPlanCode(row.planCode || "start");
                                    setEditDurationDays(30);
                                    setEditModalUser(row);
                                  }}
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-white/12 dark:bg-[#0b1828] dark:text-slate-200 dark:hover:bg-[#13253c]"
                                >
                                  Plano
                                </button>

                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleResetPassword(row)}
                                  title="Gerar nova senha provisória"
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-white/12 dark:bg-[#0b1828] dark:text-slate-300 dark:hover:bg-[#13253c]"
                                >
                                  <KeyRound className="h-3.5 w-3.5" />
                                </button>

                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleToggleAccess(row)}
                                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                                    row.isActive
                                      ? "border border-rose-500/25 bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
                                      : "border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                                  }`}
                                >
                                  {row.isActive ? (
                                    <>
                                      <Lock className="h-3 w-3" />
                                      Bloquear
                                    </>
                                  ) : (
                                    <>
                                      <Unlock className="h-3 w-3" />
                                      Liberar
                                    </>
                                  )}
                                </button>
                              </>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
          </>
        )}
      </div>

      {/* Modal: Confirmar Exclusão Permanente */}
      {deleteModalUser ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-rose-300/70 bg-white p-6 shadow-2xl dark:border-rose-500/30 dark:bg-[#0d1b2d]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-950 dark:text-white">
                    Confirmar exclusão
                  </h3>
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    Esta ação não pode ser desfeita.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalUser(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-white/10 dark:bg-[#07111f]">
              <p className="font-semibold text-slate-900 dark:text-white">
                {deleteModalUser.fullName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {deleteModalUser.email}
              </p>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                Plano atual: <strong>{deleteModalUser.planName}</strong> • Créditos:{" "}
                <strong>{deleteModalUser.credits}</strong>
              </p>
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-600 dark:text-slate-300">
              Ao confirmar, o login, assinatura, saldo de créditos e registros dessa conta serão removidos permanentemente da plataforma.
            </p>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={busyUserId === deleteModalUser.id}
                onClick={() => setDeleteModalUser(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-white/12 dark:text-slate-300 dark:hover:bg-white/5"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busyUserId === deleteModalUser.id}
                onClick={() => void handleDeleteUserConfirm()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-500 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                {busyUserId === deleteModalUser.id ? "Excluindo..." : "Confirmar Exclusão"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal: Adicionar Créditos */}
      {creditsModalUser ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/12 dark:bg-[#0d1b2d]">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-950 dark:text-white">
                Adicionar Créditos
              </h3>
              <button
                type="button"
                onClick={() => setCreditsModalUser(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Usuário: <strong>{creditsModalUser.email}</strong> (saldo atual: {creditsModalUser.credits})
            </p>

            <form onSubmit={handleAddCreditsConfirm} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Quantidade de créditos a somar
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={extraCredits}
                  onChange={(e) => setExtraCredits(Math.max(1, Number(e.target.value)))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-white/15 dark:bg-[#07111f] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Validade dos créditos
                </label>
                <select
                  value={extraCreditsDays}
                  onChange={(e) => setExtraCreditsDays(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-white/15 dark:bg-[#07111f] dark:text-white"
                >
                  {DURATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreditsModalUser(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-white/12 dark:text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busyUserId === creditsModalUser.id}
                  className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
                >
                  {busyUserId === creditsModalUser.id ? "Salvando..." : "Confirmar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Modal: Alterar Plano / Renovar */}
      {editModalUser ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/12 dark:bg-[#0d1b2d]">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-950 dark:text-white">
                Alterar Plano &amp; Validade
              </h3>
              <button
                type="button"
                onClick={() => setEditModalUser(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Usuário: <strong>{editModalUser.email}</strong>
            </p>

            <form onSubmit={handleEditPlanConfirm} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Plano
                </label>
                <select
                  value={editPlanCode}
                  onChange={(e) => setEditPlanCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-white/15 dark:bg-[#07111f] dark:text-white"
                >
                  {selectablePlans.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Nova validade a partir de hoje
                </label>
                <select
                  value={editDurationDays}
                  onChange={(e) => setEditDurationDays(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-white/15 dark:bg-[#07111f] dark:text-white"
                >
                  {DURATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditModalUser(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-white/12 dark:text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busyUserId === editModalUser.id}
                  className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
                >
                  {busyUserId === editModalUser.id ? "Salvando..." : "Salvar & Ativar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </main>
  );
}
