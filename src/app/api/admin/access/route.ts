import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

const SUPER_ADMIN_EMAIL = "pedrocruzr@gmail.com";

function isSuperAdminEmail(email?: string | null): boolean {
  return String(email || "").trim().toLowerCase() === SUPER_ADMIN_EMAIL;
}

async function requireSuperAdmin() {
  const authSupabase = await createClient();
  const {
    data: { user },
    error,
  } = await authSupabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false as const,
      response: NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 }),
    };
  }

  if (!isSuperAdminEmail(user.email)) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { ok: false, error: "Acesso restrito ao administrador principal." },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const, adminUser: user };
}

async function listAllAuthUsers(supabase: ReturnType<typeof createAdminClient>) {
  const allUsers: any[] = [];
  let page = 1;
  const perPage = 1000;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) throw error;
    const batch = data?.users ?? [];
    allUsers.push(...batch);
    if (batch.length < perPage) break;
    page += 1;
    if (page > 20) break;
  }

  return allUsers;
}

function generateTempPassword() {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `Stacker@${digits}`;
}

function getPlanLabel(code?: string | null, name?: string | null) {
  const c = String(code || "").toLowerCase();
  if (c === "start") return "Completo (Stacker RH)";
  if (c === "recrutamento_selecao" || c === "recrutamento") return "Recrutamento & Seleção";
  if (c === "perfil_comportamental") return "Teste de Perfil Comportamental";
  return name || code || "Sem plano";
}

export async function GET() {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const supabase = createAdminClient();

    const [authUsers, profilesRes, subsRes, plansRes, walletsRes, grantsRes] = await Promise.all([
      listAllAuthUsers(supabase),
      supabase.from("profiles").select("id, email, full_name, company_name, app_role"),
      supabase
        .from("subscriptions")
        .select("id, user_id, plan_id, status, current_period_start, current_period_end, created_at, updated_at")
        .order("created_at", { ascending: false }),
      supabase.from("plans").select("id, code, name, monthly_credits, price_cents, active"),
      supabase.from("credit_wallets").select("user_id, balance"),
      supabase.from("credit_grants").select("user_id, remaining_credits, expires_at"),
    ]);

    const profilesById = new Map((profilesRes.data ?? []).map((p: any) => [p.id, p]));
    const plansById = new Map((plansRes.data ?? []).map((p: any) => [p.id, p]));
    const walletsByUserId = new Map((walletsRes.data ?? []).map((w: any) => [w.user_id, Number(w.balance ?? 0)]));

    // Latest subscription per user
    const latestSubByUserId = new Map<string, any>();
    for (const sub of subsRes.data ?? []) {
      if (!latestSubByUserId.has(sub.user_id)) {
        latestSubByUserId.set(sub.user_id, sub);
      }
    }

    // Effective non-expired remaining credits per user
    const nowMs = Date.now();
    const grantCreditsByUserId = new Map<string, number>();
    for (const grant of grantsRes.data ?? []) {
      const expMs = grant.expires_at ? new Date(grant.expires_at).getTime() : null;
      if (expMs && expMs <= nowMs) continue;
      const prev = grantCreditsByUserId.get(grant.user_id) ?? 0;
      grantCreditsByUserId.set(grant.user_id, prev + Number(grant.remaining_credits ?? 0));
    }

    const users = authUsers
      .map((u: any) => {
        const profile = profilesById.get(u.id);
        const sub = latestSubByUserId.get(u.id) ?? null;
        const plan = sub?.plan_id ? plansById.get(sub.plan_id) : null;

        const normalizedStatus = String(sub?.status || "").toLowerCase();
        const isMainActive = new Set(["active", "paid", "ativo"]).has(normalizedStatus);
        const isTrialActive =
          normalizedStatus === "trialing" &&
          sub?.current_period_end &&
          new Date(sub.current_period_end).getTime() > nowMs;
        const isCanceledStillValid =
          normalizedStatus === "canceled" &&
          sub?.current_period_end &&
          new Date(sub.current_period_end).getTime() > nowMs;

        const emailLower = String(u.email || "").toLowerCase();
        const isAdminAccount = emailLower === SUPER_ADMIN_EMAIL;
        const isActive = isAdminAccount || isMainActive || isTrialActive || isCanceledStillValid;

        const grantsSum = grantCreditsByUserId.get(u.id) ?? 0;
        const walletBal = walletsByUserId.get(u.id) ?? 0;
        const credits = grantsSum > 0 ? grantsSum : walletBal;

        return {
          id: u.id,
          email: u.email || profile?.email || "",
          fullName:
            profile?.full_name?.trim() ||
            u.user_metadata?.full_name ||
            (u.email ? u.email.split("@")[0] : "Sem nome"),
          companyName: profile?.company_name || u.user_metadata?.company_name || "",
          emailConfirmed: Boolean(u.email_confirmed_at),
          createdAt: u.created_at,
          lastSignInAt: u.last_sign_in_at || null,
          isAdmin: isAdminAccount,
          subscriptionId: sub?.id || null,
          subscriptionStatus: sub?.status || "none",
          isActive,
          planCode: plan?.code || null,
          planName: plan ? getPlanLabel(plan.code, plan.name) : "Sem plano",
          currentPeriodEnd: sub?.current_period_end || null,
          credits,
        };
      })
      .sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      });

    // Expose clean selectable plans
    const preferredOrder = ["start", "recrutamento_selecao", "perfil_comportamental", "recrutamento"];
    const activePlans = (plansRes.data ?? [])
      .filter((p: any) => p.active && preferredOrder.includes(p.code))
      .filter((p: any) => p.code !== "recrutamento") // avoid duplicate "Recrutamento & Seleção"
      .sort((a: any, b: any) => preferredOrder.indexOf(a.code) - preferredOrder.indexOf(b.code))
      .map((p: any) => ({
        id: p.id,
        code: p.code,
        name: getPlanLabel(p.code, p.name),
        monthlyCredits: Number(p.monthly_credits ?? 0),
      }));

    const stats = {
      totalUsers: users.length,
      activeUsers: users.filter((u) => u.isActive).length,
      inactiveUsers: users.filter((u) => !u.isActive).length,
      totalCredits: users.reduce((sum, u) => sum + Number(u.credits ?? 0), 0),
    };

    return NextResponse.json({
      ok: true,
      users,
      plans: activePlans,
      stats,
    });
  } catch (error) {
    console.error("ADMIN_ACCESS_GET_ERROR:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Erro ao carregar usuários.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const body = await request.json().catch(() => ({}));
    const email = String(body?.email || "").trim().toLowerCase();
    const fullName = String(body?.name || "").trim();
    const rawPassword = String(body?.password || "").trim();
    const planCode = String(body?.planCode || "start").trim();
    const credits = Math.max(0, Number(body?.credits ?? 29));
    const durationDays = Math.max(1, Number(body?.durationDays ?? 30));
    const sendWelcomeEmail = Boolean(body?.sendWelcomeEmail);

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { ok: false, error: "Informe um e-mail válido." },
        { status: 400 }
      );
    }

    if (rawPassword && rawPassword.length < 6) {
      return NextResponse.json(
        { ok: false, error: "A senha deve ter pelo menos 6 caracteres." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // 1. Resolve plan
    const { data: plan, error: planError } = await supabase
      .from("plans")
      .select("id, code, name, monthly_credits")
      .eq("code", planCode)
      .maybeSingle();

    if (planError || !plan) {
      return NextResponse.json(
        { ok: false, error: `Plano "${planCode}" não encontrado no banco de dados.` },
        { status: 400 }
      );
    }

    // 2. Find or create user in Supabase Auth
    const allUsers = await listAllAuthUsers(supabase);
    let targetUser = allUsers.find((u: any) => String(u.email || "").toLowerCase() === email);
    let createdNewUser = false;
    let passwordUsed: string | null = null;

    const signupPlanMeta =
      plan.code === "perfil_comportamental"
        ? "perfil"
        : plan.code === "recrutamento_selecao" || plan.code === "recrutamento"
          ? "recrutamento"
          : "completo";

    if (!targetUser) {
      passwordUsed = rawPassword || generateTempPassword();
      const { data: created, error: createError } = await supabase.auth.admin.createUser({
        email,
        password: passwordUsed,
        email_confirm: true,
        user_metadata: {
          full_name: fullName || email.split("@")[0],
          signup_plan: signupPlanMeta,
        },
      });

      if (createError || !created.user) {
        return NextResponse.json(
          { ok: false, error: createError?.message || "Erro ao criar usuário no Auth." },
          { status: 500 }
        );
      }

      targetUser = created.user;
      createdNewUser = true;
    } else {
      const updatePayload: any = {
        email_confirm: true,
      };
      if (rawPassword) {
        updatePayload.password = rawPassword;
        passwordUsed = rawPassword;
      }
      if (fullName) {
        updatePayload.user_metadata = {
          ...(targetUser.user_metadata || {}),
          full_name: fullName,
          signup_plan: signupPlanMeta,
        };
      }
      const { error: updateAuthError } = await supabase.auth.admin.updateUserById(
        targetUser.id,
        updatePayload
      );
      if (updateAuthError) {
        console.error("Erro ao atualizar usuário Auth:", updateAuthError);
      }
    }

    // Ensure profile row has updated name/email if profile exists
    if (fullName) {
      await supabase
        .from("profiles")
        .update({
          full_name: fullName,
          email,
          updated_at: new Date().toISOString(),
        })
        .eq("id", targetUser.id);
    }

    // 3. Activate or update subscription
    const nowIso = new Date().toISOString();
    const expiresAtIso = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();

    const { data: existingSub } = await supabase
      .from("subscriptions")
      .select("id")
      .eq("user_id", targetUser.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let subscriptionId: string | null = existingSub?.id ?? null;

    if (existingSub?.id) {
      const { error: updateSubErr } = await supabase
        .from("subscriptions")
        .update({
          plan_id: plan.id,
          status: "active",
          current_period_start: nowIso,
          current_period_end: expiresAtIso,
          cancel_at_period_end: false,
          updated_at: nowIso,
        })
        .eq("id", existingSub.id);

      if (updateSubErr) {
        return NextResponse.json(
          { ok: false, error: `Erro ao atualizar assinatura: ${updateSubErr.message}` },
          { status: 500 }
        );
      }
    } else {
      const { data: insertedSub, error: insertSubErr } = await supabase
        .from("subscriptions")
        .insert({
          user_id: targetUser.id,
          plan_id: plan.id,
          status: "active",
          current_period_start: nowIso,
          current_period_end: expiresAtIso,
          cancel_at_period_end: false,
        })
        .select("id")
        .single();

      if (insertSubErr) {
        return NextResponse.json(
          { ok: false, error: `Erro ao criar assinatura: ${insertSubErr.message}` },
          { status: 500 }
        );
      }
      subscriptionId = insertedSub?.id ?? null;
    }

    // 4. Grant credits & recompute wallet
    if (credits > 0) {
      const { error: grantErr } = await supabase.from("credit_grants").insert({
        user_id: targetUser.id,
        subscription_id: subscriptionId,
        source_type: "topup",
        source_id: `admin_grant_${Date.now()}`,
        total_credits: credits,
        remaining_credits: credits,
        expires_at: expiresAtIso,
        metadata: {
          granted_by: auth.adminUser.email,
          plan_code: plan.code,
          reason: "Liberação manual pelo painel admin",
        },
      });

      if (grantErr) {
        return NextResponse.json(
          { ok: false, error: `Acesso ativado, mas houve erro ao adicionar créditos: ${grantErr.message}` },
          { status: 500 }
        );
      }

      const { error: rpcErr } = await supabase.rpc("recompute_credit_wallet", {
        p_user_id: targetUser.id,
      });

      if (rpcErr) {
        console.error("Erro ao recomputar carteira:", rpcErr);
      }
    }

    // 5. Optional welcome email
    let emailSent = false;
    let emailWarning: string | null = null;
    if (sendWelcomeEmail) {
      try {
        const displayName = fullName || targetUser.user_metadata?.full_name || "Cliente";
        const planLabel = getPlanLabel(plan.code, plan.name);
        await sendEmail({
          to: email,
          subject: "Seu acesso à plataforma Stacker RH foi liberado! 🚀",
          html: `
            <div style="font-family: sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
              <h2 style="color: #0284c7; margin-top: 0; font-size: 24px;">Seu acesso está liberado! 🚀</h2>
              <p>Olá, <strong>${displayName}</strong>,</p>
              <p>Seu acesso ao plano <strong>${planLabel}</strong> na plataforma <strong>Stacker RH</strong> foi ativado com <strong>${credits} créditos</strong> disponíveis.</p>
              ${
                passwordUsed
                  ? `<div style="background-color: #f8fafc; padding: 16px; border: 1px solid #e2e8f0; border-radius: 10px; margin: 20px 0;">
                      <p style="margin: 0 0 6px 0; font-size: 14px;"><strong>Dados de acesso:</strong></p>
                      <p style="margin: 0 0 4px 0; font-size: 14px;">E-mail: <strong>${email}</strong></p>
                      <p style="margin: 0; font-size: 14px;">Senha provisória: <strong>${passwordUsed}</strong></p>
                    </div>`
                  : `<p>Basta entrar utilizando seu e-mail <strong>${email}</strong> e sua senha cadastrada.</p>`
              }
              <div style="margin: 28px 0; text-align: center;">
                <a href="https://app.stackercompany.com.br/login" style="background-color: #0284c7; color: #ffffff; padding: 14px 28px; text-decoration: none; font-weight: bold; border-radius: 8px; display: inline-block;">Acessar Plataforma</a>
              </div>
              <p style="font-size: 13px; color: #64748b; margin-bottom: 0;">Você pode alterar sua senha a qualquer momento em Configurações &gt; Segurança.</p>
              <p style="font-size: 13px; color: #64748b; margin-top: 6px;"><strong>Equipe Stacker RH</strong></p>
            </div>
          `,
        });
        emailSent = true;
      } catch (err) {
        emailWarning = err instanceof Error ? err.message : "Não foi possível enviar o e-mail.";
      }
    }

    return NextResponse.json({
      ok: true,
      createdNewUser,
      userId: targetUser.id,
      email,
      generatedPassword: passwordUsed,
      planName: getPlanLabel(plan.code, plan.name),
      credits,
      expiresAt: expiresAtIso,
      emailSent,
      emailWarning,
    });
  } catch (error) {
    console.error("ADMIN_ACCESS_POST_ERROR:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Erro ao liberar acesso.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const body = await request.json().catch(() => ({}));
    const action = String(body?.action || "").trim();
    const userId = String(body?.userId || "").trim();

    if (!userId || !action) {
      return NextResponse.json(
        { ok: false, error: "Parâmetros userId e action são obrigatórios." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const nowIso = new Date().toISOString();

    if (action === "revoke_access") {
      // Expire immediately so middleware & layout block access right away
      const pastIso = new Date(Date.now() - 60 * 1000).toISOString();
      const { error } = await supabase
        .from("subscriptions")
        .update({
          status: "canceled",
          current_period_end: pastIso,
          cancel_at_period_end: true,
          updated_at: nowIso,
        })
        .eq("user_id", userId);

      if (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      }

      return NextResponse.json({ ok: true, message: "Acesso bloqueado com sucesso." });
    }

    if (action === "activate_access") {
      const planCode = String(body?.planCode || "start").trim();
      const durationDays = Math.max(1, Number(body?.durationDays ?? 30));
      const expiresAtIso = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();

      const { data: plan } = await supabase
        .from("plans")
        .select("id")
        .eq("code", planCode)
        .maybeSingle();

      if (!plan) {
        return NextResponse.json({ ok: false, error: "Plano não encontrado." }, { status: 400 });
      }

      const { data: existingSub } = await supabase
        .from("subscriptions")
        .select("id")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingSub?.id) {
        const { error } = await supabase
          .from("subscriptions")
          .update({
            plan_id: plan.id,
            status: "active",
            current_period_start: nowIso,
            current_period_end: expiresAtIso,
            cancel_at_period_end: false,
            updated_at: nowIso,
          })
          .eq("id", existingSub.id);
        if (error) {
          return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
        }
      } else {
        const { error } = await supabase.from("subscriptions").insert({
          user_id: userId,
          plan_id: plan.id,
          status: "active",
          current_period_start: nowIso,
          current_period_end: expiresAtIso,
          cancel_at_period_end: false,
        });
        if (error) {
          return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
        }
      }

      // Ensure email is confirmed
      await supabase.auth.admin.updateUserById(userId, { email_confirm: true });

      return NextResponse.json({ ok: true, message: "Acesso ativado com sucesso." });
    }

    if (action === "add_credits") {
      const credits = Number(body?.credits ?? 0);
      const durationDays = Math.max(1, Number(body?.durationDays ?? 30));
      if (!Number.isFinite(credits) || credits <= 0) {
        return NextResponse.json(
          { ok: false, error: "Informe uma quantidade de créditos maior que zero." },
          { status: 400 }
        );
      }

      const expiresAtIso = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();

      const { error: grantErr } = await supabase.from("credit_grants").insert({
        user_id: userId,
        source_type: "topup",
        source_id: `admin_topup_${Date.now()}`,
        total_credits: credits,
        remaining_credits: credits,
        expires_at: expiresAtIso,
        metadata: {
          granted_by: auth.adminUser.email,
          reason: "Créditos adicionados via painel admin",
        },
      });

      if (grantErr) {
        return NextResponse.json({ ok: false, error: grantErr.message }, { status: 500 });
      }

      await supabase.rpc("recompute_credit_wallet", { p_user_id: userId });

      return NextResponse.json({ ok: true, message: `+${credits} créditos adicionados com sucesso.` });
    }

    if (action === "reset_password") {
      const newPassword = String(body?.password || "").trim() || generateTempPassword();
      if (newPassword.length < 6) {
        return NextResponse.json(
          { ok: false, error: "A senha deve ter pelo menos 6 caracteres." },
          { status: 400 }
        );
      }

      const { error } = await supabase.auth.admin.updateUserById(userId, {
        password: newPassword,
        email_confirm: true,
      });

      if (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      }

      return NextResponse.json({
        ok: true,
        generatedPassword: newPassword,
        message: "Senha atualizada com sucesso.",
      });
    }

    return NextResponse.json({ ok: false, error: "Ação inválida." }, { status: 400 });
  } catch (error) {
    console.error("ADMIN_ACCESS_PATCH_ERROR:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Erro ao atualizar usuário.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const body = await request.json().catch(() => ({}));
    let targetUserId = String(body?.userId || "").trim();
    const targetEmailInput = String(body?.email || "").trim().toLowerCase();

    if (!targetUserId && !targetEmailInput) {
      return NextResponse.json(
        { ok: false, error: "Informe o userId ou e-mail da conta a excluir." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const allUsers = await listAllAuthUsers(supabase);

    const targetUser = targetUserId
      ? allUsers.find((u: any) => u.id === targetUserId)
      : allUsers.find((u: any) => String(u.email || "").toLowerCase() === targetEmailInput);

    if (!targetUser) {
      return NextResponse.json(
        { ok: false, error: "Usuário não encontrado." },
        { status: 404 }
      );
    }

    targetUserId = targetUser.id;
    const targetEmail = String(targetUser.email || "").toLowerCase();

    if (targetEmail === SUPER_ADMIN_EMAIL) {
      return NextResponse.json(
        { ok: false, error: "Não é permitido excluir a conta principal de administrador." },
        { status: 400 }
      );
    }

    // Clean up dependent user records across tables before removing from Supabase Auth
    const cleanupSteps: Array<PromiseLike<any>> = [
      supabase.from("usage_events").delete().eq("user_id", targetUserId),
      supabase.from("agent_runs").delete().eq("user_id", targetUserId),
      supabase.from("credit_transactions").delete().eq("user_id", targetUserId),
      supabase.from("credit_grants").delete().eq("user_id", targetUserId),
      supabase.from("credit_wallets").delete().eq("user_id", targetUserId),
      supabase.from("assessment_invitations").delete().eq("recruiter_id", targetUserId),
      supabase.from("profile_assessments").delete().eq("recruiter_id", targetUserId),
      supabase.from("job_openings").delete().eq("user_id", targetUserId),
      supabase.from("turnover_records").delete().eq("user_id", targetUserId),
      supabase.from("support_tickets").delete().eq("user_id", targetUserId),
      supabase.from("subscriptions").delete().eq("user_id", targetUserId),
      supabase.from("profiles").delete().eq("id", targetUserId),
    ];

    for (const step of cleanupSteps) {
      const res = await step;
      if (res?.error) {
        console.warn("[ADMIN_DELETE_CLEANUP_WARN]", res.error.message);
      }
    }

    const { error: deleteAuthErr } = await supabase.auth.admin.deleteUser(targetUserId);
    if (deleteAuthErr) {
      return NextResponse.json(
        { ok: false, error: `Erro ao excluir usuário no Auth: ${deleteAuthErr.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      deletedUserId: targetUserId,
      deletedEmail: targetEmail,
      message: `Acesso e conta de ${targetEmail} excluídos permanentemente.`,
    });
  } catch (error) {
    console.error("ADMIN_ACCESS_DELETE_ERROR:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Erro ao excluir acesso.",
      },
      { status: 500 }
    );
  }
}
