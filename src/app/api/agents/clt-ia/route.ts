export const maxDuration = 60;

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  formatCltAnswer,
  generateCltAnswer,
  searchCltKnowledge,
} from "@/lib/agents/clt-ia/pdf-search";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const query =
      typeof body?.message === "string"
        ? body.message.trim()
        : typeof body?.query === "string"
          ? body.query.trim()
          : "";

    const rawHistory = Array.isArray(body?.history) ? body.history : [];
    const history = rawHistory
      .filter(
        (item: any) =>
          item &&
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string" &&
          item.content.trim().length > 0 &&
          item.id !== "intro"
      )
      .map((item: any) => ({
        role: item.role as "user" | "assistant",
        content: String(item.content).trim(),
      }));

    if (!query) {
      return NextResponse.json(
        {
          ok: false,
          reply: "Digite um tema, artigo ou dúvida sobre a CLT para pesquisar.",
        },
        { status: 400 }
      );
    }

    // 1. Auth — precisa estar logado
    const authSupabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await authSupabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          ok: false,
          reply: "Faça login para poder consultar a CLT.",
        },
        { status: 401 }
      );
    }

    const supabase = createAdminClient();

    // 2. Validate subscription status
    const { data: subscription } = await supabase
      .from("subscriptions")
      .select("status, current_period_end, plan_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const cookieStore = await cookies();
    const simulatedPlan = cookieStore.get("simulated_plan_code")?.value;
    let actualPlanCode = simulatedPlan;
    if (!actualPlanCode && subscription?.plan_id) {
      const { data: plan } = await supabase
        .from("plans")
        .select("code")
        .eq("id", subscription.plan_id)
        .maybeSingle();
      actualPlanCode = plan?.code;
    }

    const isRecrutamentoPlan =
      actualPlanCode === "recrutamento" ||
      actualPlanCode === "recrutamento_selecao";

    const normalizedStatus = (subscription?.status || "").toLowerCase();
    const isMainActive = new Set(["active", "paid", "ativo"]).has(
      normalizedStatus
    );

    const isTrialingAndNotExpired =
      normalizedStatus === "trialing" &&
      subscription?.current_period_end &&
      new Date(subscription.current_period_end) > new Date();

    const isCanceledButNotExpired =
      normalizedStatus === "canceled" &&
      subscription?.current_period_end &&
      new Date(subscription.current_period_end) > new Date();

    const isBypassUser =
      user.email?.toLowerCase() === "rnsantos27@gmail.com" ||
      user.email?.toLowerCase() === "pedrocruzr@gmail.com" ||
      user.email?.toLowerCase() === "suporte@stackercompany.com.br";

    if (
      !isMainActive &&
      !isTrialingAndNotExpired &&
      !isCanceledButNotExpired &&
      !isBypassUser
    ) {
      return NextResponse.json(
        {
          ok: false,
          reply:
            "Assinatura inativa ou suspensa. Ative o plano completo para poder usar a CLT IA.",
        },
        { status: 403 }
      );
    }

    // 3. Get CLT Agent and required credits
    const { data: agent } = await supabase
      .from("agents")
      .select("id, credit_cost")
      .eq("slug", "clt-ia")
      .single();

    const requiredCredits = agent?.credit_cost ?? 1;

    // 4. Validate credits balance before execution (bypassed for Recrutamento plan)
    if (!isRecrutamentoPlan) {
      const { data: wallet } = await supabase
        .from("credit_wallets")
        .select("balance")
        .eq("user_id", user.id)
        .maybeSingle();

      const currentBalance = wallet?.balance ?? 0;

      if (currentBalance < requiredCredits) {
        return NextResponse.json(
          {
            ok: false,
            reply: `Saldo de créditos insuficiente. Esta consulta custa ${requiredCredits} crédito, mas você possui apenas ${currentBalance}.`,
          },
          { status: 403 }
        );
      }
    }

    // 5. Execute search using both current query and conversation context
    const historyText = history.map((h: { content: string }) => h.content).join(" ");
    const result = await searchCltKnowledge(query, historyText);

    // 6. Generate intelligent response using OpenAI with strict legal grounding
    const replyText = await generateCltAnswer({
      query,
      history,
      matches: result.matches,
    });

    // 7. Record run and deduct credits
    const { data: insertedRun } = await supabase
      .from("agent_runs")
      .insert({
        user_id: user.id,
        agent_id: agent?.id || null,
        status: "success",
        input_summary: query,
        output_summary:
          result.matches
            .slice(0, 3)
            .map((m) => m.article)
            .join(", ") || "nenhum resultado",
        credits_consumed: isRecrutamentoPlan ? 0 : requiredCredits,
        prompt_version: "clt-ai-v2-llm",
        metadata: {
          query,
          historyTurns: history.length,
          matchesCount: result.matches.length,
        },
      })
      .select("id")
      .single();

    if (insertedRun && !isRecrutamentoPlan) {
      await supabase.from("usage_events").insert({
        user_id: user.id,
        agent_id: agent?.id || null,
        agent_run_id: insertedRun.id,
        event_type: "agent_execution",
        credits_delta: -requiredCredits,
        metadata: {
          slug: "clt-ia",
        },
      });
    }

    return NextResponse.json({
      ok: true,
      reply: replyText,
      matches: result.matches.map((item) => ({
        article: item.article,
        theme: item.theme,
        rigor: item.rigor,
      })),
    });
  } catch (error) {
    console.error("CLT_IA_ROUTE_ERROR:", error);

    return NextResponse.json(
      {
        ok: false,
        reply: "Erro ao consultar a base legislativa.",
      },
      { status: 500 }
    );
  }
}
