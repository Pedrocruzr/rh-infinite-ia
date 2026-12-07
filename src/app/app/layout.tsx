import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ReactNode } from "react";
import { headers, cookies } from "next/headers";
import {
  Bot,
  BriefcaseBusiness,
  BookOpen,
  CircleHelp,
  FileText,
  Scale,
  Settings2,
  ShieldCheck,
  UserMinus,
} from "lucide-react";
import { InternalTopbar } from "@/components/layout/internal-topbar";
import { resolvePlanType, isFeatureAllowed } from "@/lib/auth/access-control";

export const dynamic = "force-dynamic";

export default async function InternalAppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (!user.email_confirmed_at) {
    const verifyUrl = `/verificar-email?email=${encodeURIComponent(user.email ?? "")}`;
    redirect(verifyUrl);
  }

  const { data: rawProfile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const profile = (rawProfile ?? {}) as any;

  const { data: rawSubscription } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const subscription = (rawSubscription ?? null) as any;

  const { data: rawWallet } = await supabase
    .from("credit_wallets")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  const { data: rawCreditGrants } = await supabase
    .from("credit_grants")
    .select("remaining_credits, expires_at")
    .eq("user_id", user.id);

  const wallet = (rawWallet ?? null) as any;

  const cookieStore = await cookies();
  const simulatedPlan = cookieStore.get("simulated_plan_code")?.value;

  let plan: any = null;

  if (simulatedPlan) {
    const { data } = await supabase
      .from("plans")
      .select("*")
      .eq("code", simulatedPlan)
      .maybeSingle();
    plan = data;

    if (!plan) {
      if (simulatedPlan.startsWith("perfil_") || simulatedPlan === "perfil_comportamental") {
        plan = {
          code: simulatedPlan,
          name: "Teste de Perfil Comportamental",
          monthly_credits: 3,
          price_cents: 12900,
          active: true
        };
      } else if (simulatedPlan === "recrutamento_selecao") {
        plan = {
          code: "recrutamento_selecao",
          name: "Recrutamento e Seleção",
          monthly_credits: 15,
          price_cents: 14700,
          active: true
        };
      } else {
        plan = {
          code: "start",
          name: "Stacks Infinity",
          monthly_credits: 29,
          price_cents: 29700,
          active: true
        };
      }
    }
  } else if (subscription?.plan_id) {
    const { data } = await supabase
      .from("plans")
      .select("*")
      .eq("id", subscription.plan_id)
      .maybeSingle();

    plan = data;
  }

  const fullName =
    profile?.full_name?.trim() ||
    user.user_metadata?.full_name ||
    user.email?.split("@")[0] ||
    "Usuário";

  const companyName =
    typeof user.user_metadata?.company_name === "string" &&
    user.user_metadata.company_name.trim()
      ? user.user_metadata.company_name.trim()
      : "Empresa não informada";

  const avatarUrl =
    profile?.avatar_url ||
    (typeof user.user_metadata?.avatar_url === "string" &&
    user.user_metadata.avatar_url.trim()
      ? user.user_metadata.avatar_url.trim()
      : null);

  const normalizedStatus =
    typeof subscription?.status === "string"
      ? subscription.status.toLowerCase()
      : "";

  const isMainActive = new Set(["active", "paid", "ativo"]).has(normalizedStatus);

  const isTrialingAndNotExpired =
    normalizedStatus === "trialing" &&
    subscription?.current_period_end &&
    new Date(subscription.current_period_end) > new Date();

  const isCanceledButNotExpired =
    normalizedStatus === "canceled" &&
    subscription?.current_period_end &&
    new Date(subscription.current_period_end) > new Date();

  const isSuperAdmin = user.email?.trim().toLowerCase() === "pedrocruzr@gmail.com";

  const accountStatus = (isMainActive || isTrialingAndNotExpired || isCanceledButNotExpired || isSuperAdmin || user.email?.toLowerCase() === "rnsantos27@gmail.com")
    ? "Ativo"
    : "Inativo";

  const headerList = await headers();
  const pathname = headerList.get("x-pathname") || "";
  const isBypassedPage =
    pathname.startsWith("/app/configuracoes") ||
    pathname.startsWith("/app/suporte");

  if (accountStatus === "Inativo" && !isBypassedPage) {
    const signupPlan = user.user_metadata?.signup_plan || "completo";
    redirect(`/bloqueado?plan=${signupPlan}`);
  }

  const planName =
    typeof plan?.name === "string" && plan.name.trim()
      ? plan.name.trim()
      : "Sem plano ativo";

  const creditBalance =
    (rawCreditGrants ?? []).reduce((sum: number, item: any) => {
      const expiresAt = item?.expires_at ? new Date(item.expires_at) : null;
      if (expiresAt && expiresAt.getTime() <= Date.now()) {
        return sum;
      }

      return sum + Number(item?.remaining_credits ?? 0);
    }, 0) || (typeof wallet?.balance === "number" ? wallet.balance : 0);

  const navLinkClass =
    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-neutral-700 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-[#0d1a2b] dark:hover:text-neutral-100";

  const effectivePlanCode =
    simulatedPlan ||
    plan?.code ||
    user.user_metadata?.signup_plan ||
    "completo";
  const planType = resolvePlanType(effectivePlanCode);

  const allNavigation = [
    { href: "/app/agentes", label: "Agentes", icon: Bot, feature: "agentes" },
    { href: "/app/recrutador/assessments", label: "Relatórios Stackers", icon: FileText, feature: "assessments" },
    { href: "/app/painel-de-vagas", label: "Painel de Vagas", icon: BriefcaseBusiness, feature: "painel-de-vagas" },
    { href: "/app/painel-de-turnover", label: "Painel de Turnover", icon: UserMinus, feature: "painel-de-turnover" },
    { href: "/app/agentes/clt-ia", label: "CLT IA", icon: Scale, feature: "clt-ia" },
    { href: "/app/tutorial", label: "Tutorial", icon: BookOpen, feature: "tutorial" },
    { href: "/app/suporte", label: "Suporte", icon: CircleHelp, feature: "suporte" },
    { href: "/app/configuracoes", label: "Configurações", icon: Settings2, feature: "configuracoes" },
  ] as const;

  const navigation = allNavigation.filter((item) => {
    if (planType === "perfil") {
      if (
        item.feature === "painel-de-vagas" ||
        item.feature === "painel-de-turnover" ||
        item.feature === "clt-ia"
      ) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-white text-black dark:bg-[#07111f] dark:text-neutral-100">
      <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
        <aside className="hidden sticky top-0 h-screen border-r border-neutral-200 bg-white p-6 lg:block dark:border-[#122033] dark:bg-[#07111f]">
          <div className="flex w-full items-center justify-center rounded-xl bg-white/65 py-2 dark:bg-transparent">
            <img
              src="/brand/logomark-dark.png"
              alt="Gestão Stackers"
              className="block w-full h-auto object-contain dark:hidden"
            />
            <img
              src="/brand/logomark-light.png"
              alt="Gestão Stackers"
              className="hidden w-full h-auto object-contain dark:block"
            />
          </div>

          <nav className="mt-10 space-y-3">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href} className={navLinkClass}>
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            ))}

            {isSuperAdmin ? (
              <div className="pt-3 mt-3 border-t border-neutral-200 dark:border-[#122033]">
                <Link
                  href="/app/admin/acessos"
                  className="flex items-center gap-3 rounded-xl border border-sky-500/20 bg-sky-500/10 px-3 py-2.5 text-sm font-semibold text-sky-700 transition hover:bg-sky-500/15 dark:border-sky-400/20 dark:bg-sky-400/10 dark:text-sky-200 dark:hover:bg-sky-400/15"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Admin Acessos</span>
                </Link>
              </div>
            ) : null}
          </nav>
        </aside>

        <section className="min-w-0">
          <InternalTopbar
            fullName={fullName}
            companyName={companyName}
            accountStatus={accountStatus}
            planName={planName}
            creditBalance={creditBalance}
            avatarUrl={avatarUrl}
            planCode={plan?.code ?? ""}
            email={user.email ?? ""}
          />

          {children}
        </section>
      </div>
    </div>
  );
}
