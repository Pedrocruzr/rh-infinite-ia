import { getUserPlanType, isUserAdminOrOwner } from "@/lib/auth/access-control";

export const BEHAVIORAL_TEST_SLUGS = [
  "teste-perfil-comportamental",
  "teste-perfil-disc",
  "agente-teste-bigfive",
] as const;

export type BehavioralTestSlug = (typeof BEHAVIORAL_TEST_SLUGS)[number];

export const COMPLETO_BEHAVIORAL_TEST_LIMIT = 10;

export const BEHAVIORAL_TEST_LABELS: Record<BehavioralTestSlug, string> = {
  "teste-perfil-comportamental": "Teste de Perfil Comportamental",
  "teste-perfil-disc": "Teste de Perfil DISC",
  "agente-teste-bigfive": "Agente Teste Big Five",
};

export function isBehavioralTestSlug(slug?: string | null): slug is BehavioralTestSlug {
  if (!slug) return false;
  return (BEHAVIORAL_TEST_SLUGS as readonly string[]).includes(slug);
}

export type SingleTestQuota = {
  slug: BehavioralTestSlug;
  label: string;
  used: number;
  unlockedInCycle: number;
  limit: number;
  remaining: number;
  blocked: boolean;
};

export type BehavioralQuotaSummary = {
  applies: boolean;
  isUnlimited: boolean;
  planType: string;
  limit: number;
  cycleStart: string | null;
  cycleEnd: string | null;
  tests: Record<BehavioralTestSlug, SingleTestQuota>;
};

export async function getBehavioralTestQuota(
  supabase: any,
  user: { id: string; email?: string | null; user_metadata?: any },
  simulatedPlan?: string | null
): Promise<BehavioralQuotaSummary> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("app_role, email")
    .eq("id", user.id)
    .maybeSingle();

  const email = user.email || profile?.email || null;
  const isAdmin = isUserAdminOrOwner(email, profile?.app_role);
  const planType = await getUserPlanType(supabase, user, simulatedPlan);

  const emptyTests = {} as Record<BehavioralTestSlug, SingleTestQuota>;
  for (const slug of BEHAVIORAL_TEST_SLUGS) {
    emptyTests[slug] = {
      slug,
      label: BEHAVIORAL_TEST_LABELS[slug],
      used: 0,
      unlockedInCycle: 0,
      limit: COMPLETO_BEHAVIORAL_TEST_LIMIT,
      remaining: COMPLETO_BEHAVIORAL_TEST_LIMIT,
      blocked: false,
    };
  }

  // Only applies to Plano Completo (and admins remain unlimited)
  if (isAdmin) {
    return {
      applies: false,
      isUnlimited: true,
      planType: "completo",
      limit: COMPLETO_BEHAVIORAL_TEST_LIMIT,
      cycleStart: null,
      cycleEnd: null,
      tests: emptyTests,
    };
  }

  if (planType !== "completo") {
    return {
      applies: false,
      isUnlimited: false,
      planType,
      limit: COMPLETO_BEHAVIORAL_TEST_LIMIT,
      cycleStart: null,
      cycleEnd: null,
      tests: emptyTests,
    };
  }

  // Resolve current subscription cycle window
  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("current_period_start, current_period_end, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const fallbackCycleStart = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const cycleStart =
    subscription?.current_period_start ||
    subscription?.created_at ||
    fallbackCycleStart;
  const cycleEnd = subscription?.current_period_end || null;
  const nowIso = new Date().toISOString();

  // Fetch assessments generated in this cycle, active pending invitations, and unlocks in this cycle
  const [assessmentsRes, invitationsRes, unlocksRes] = await Promise.all([
    supabase
      .from("profile_assessments")
      .select("id, agent_slug")
      .eq("recruiter_id", user.id)
      .in("agent_slug", [...BEHAVIORAL_TEST_SLUGS])
      .eq("report_status", "generated")
      .gte("created_at", cycleStart),
    supabase
      .from("assessment_invitations")
      .select("id, agent_slug")
      .eq("recruiter_id", user.id)
      .in("agent_slug", [...BEHAVIORAL_TEST_SLUGS])
      .eq("status", "pending")
      .gt("expires_at", nowIso)
      .gte("created_at", cycleStart),
    supabase
      .from("usage_events")
      .select("id, metadata")
      .eq("user_id", user.id)
      .eq("event_type", "report_unlock")
      .gte("created_at", cycleStart),
  ]);

  const generatedCount = new Map<string, number>();
  for (const row of assessmentsRes.data ?? []) {
    generatedCount.set(row.agent_slug, (generatedCount.get(row.agent_slug) ?? 0) + 1);
  }

  const pendingInviteCount = new Map<string, number>();
  for (const row of invitationsRes.data ?? []) {
    pendingInviteCount.set(row.agent_slug, (pendingInviteCount.get(row.agent_slug) ?? 0) + 1);
  }

  const unlockedCount = new Map<string, number>();
  for (const row of unlocksRes.data ?? []) {
    const slug = (row.metadata as any)?.agent_slug;
    if (isBehavioralTestSlug(slug)) {
      unlockedCount.set(slug, (unlockedCount.get(slug) ?? 0) + 1);
    }
  }

  const tests = {} as Record<BehavioralTestSlug, SingleTestQuota>;
  for (const slug of BEHAVIORAL_TEST_SLUGS) {
    const generated = generatedCount.get(slug) ?? 0;
    const pending = pendingInviteCount.get(slug) ?? 0;
    const unlocked = unlockedCount.get(slug) ?? 0;
    const used = Math.max(generated + pending, unlocked);
    const remaining = Math.max(0, COMPLETO_BEHAVIORAL_TEST_LIMIT - used);

    tests[slug] = {
      slug,
      label: BEHAVIORAL_TEST_LABELS[slug],
      used,
      unlockedInCycle: unlocked,
      limit: COMPLETO_BEHAVIORAL_TEST_LIMIT,
      remaining,
      blocked: used >= COMPLETO_BEHAVIORAL_TEST_LIMIT,
    };
  }

  return {
    applies: true,
    isUnlimited: false,
    planType: "completo",
    limit: COMPLETO_BEHAVIORAL_TEST_LIMIT,
    cycleStart,
    cycleEnd,
    tests,
  };
}

export async function checkBehavioralTestCreationAllowed(
  supabase: any,
  user: { id: string; email?: string | null; user_metadata?: any } | null,
  agentSlug: string,
  simulatedPlan?: string | null
): Promise<
  | { allowed: true; quota?: SingleTestQuota }
  | { allowed: false; message: string; quota: SingleTestQuota }
> {
  if (!user?.id || !isBehavioralTestSlug(agentSlug)) {
    return { allowed: true };
  }

  const summary = await getBehavioralTestQuota(supabase, user, simulatedPlan);
  if (!summary.applies || summary.isUnlimited) {
    return { allowed: true };
  }

  const testQuota = summary.tests[agentSlug];
  if (testQuota.blocked) {
    return {
      allowed: false,
      quota: testQuota,
      message: `Você atingiu o limite de ${testQuota.limit} testes inclusos de ${testQuota.label} neste ciclo do Plano Completo (${testQuota.used}/${testQuota.limit}). Sua cota será renovada automaticamente na próxima renovação da assinatura.`,
    };
  }

  return { allowed: true, quota: testQuota };
}
