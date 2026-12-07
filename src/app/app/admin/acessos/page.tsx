import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AdminAccessClient } from "@/components/admin/admin-access-client";

export const dynamic = "force-dynamic";

const SUPER_ADMIN_EMAIL = "pedrocruzr@gmail.com";

export default async function AdminAcessosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (String(user.email || "").trim().toLowerCase() !== SUPER_ADMIN_EMAIL) {
    redirect("/app/agentes");
  }

  return <AdminAccessClient adminEmail={user.email || SUPER_ADMIN_EMAIL} />;
}
