import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getBehavioralTestQuota } from "@/lib/auth/behavioral-quota";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const authSupabase = await createClient();
    const {
      data: { user },
      error,
    } = await authSupabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 });
    }

    const cookieStore = await cookies();
    const simulatedPlan = cookieStore.get("simulated_plan_code")?.value;
    const supabase = createAdminClient();
    const quota = await getBehavioralTestQuota(supabase, user, simulatedPlan);

    return NextResponse.json({
      ok: true,
      ...quota,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Erro ao consultar cota de testes.",
      },
      { status: 500 }
    );
  }
}
