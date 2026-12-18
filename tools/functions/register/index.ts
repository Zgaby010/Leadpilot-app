import { createClient } from "npm:@supabase/supabase-js@2";

// Registrácia balíka Mini z webu: založí prihlásenie majiteľa, firmu, majiteľa v tíme a záznam vo Vedúcom.
// Ochrana: max. 3 registrácie z jednej IP za hodinu, 30 celkovo za hodinu, jeden e-mail = jedna firma.
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out({ ok: false, reason: "method" }, 405);
  try {
    const b = await req.json();
    const s = (v: unknown, max = 120) => String(v ?? "").trim().slice(0, max);
    const email = s(b.email).toLowerCase(), password = String(b.password ?? ""), owner = s(b.owner, 80), business = s(b.business, 80);
    // Mini za 9 € sa fakturuje – naostro až po založení živnosti (zatiaľ len v teste)
    const PAID_OK = (Deno.env.get("SUPABASE_URL") || "").includes("dwthyhgwpcqrsyrshini");
    const phone = s(b.phone, 30), type = s(b.type, 20), plan = b.plan === "mini" && PAID_OK ? "mini" : "free";
    if (s(b.website)) return out({ ok: true }); // pasca na roboty
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return out({ ok: false, reason: "email" });
    if (password.length < 8) return out({ ok: false, reason: "password" });
    if (owner.length < 2) return out({ ok: false, reason: "owner" });
    if (business.length < 2) return out({ ok: false, reason: "business" });
    if (phone && phone.replace(/\D/g, "").length < 9) return out({ ok: false, reason: "phone" });
    if (!b.terms) return out({ ok: false, reason: "terms" });
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "?";

    const { data: allowed, error: aErr } = await sb.rpc("lp_register_allowed", { p_ip: ip, p_email: email });
    if (aErr) throw aErr;
    if (allowed !== "ok") return out({ ok: false, reason: allowed });

    const { data: u, error: uErr } = await sb.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name: owner } });
    if (uErr || !u?.user) {
      const msg = String(uErr?.message || "");
      return out({ ok: false, reason: /already|registered|exists/i.test(msg) ? "exists" : "auth" });
    }
    const { data: r, error: rErr } = await sb.rpc("lp_register_business", {
      p_user: u.user.id, p_email: email, p_owner: owner, p_business: business, p_type: type, p_phone: phone, p_plan: plan, p_ip: ip,
    });
    if (rErr || !r?.ok) {
      await sb.auth.admin.deleteUser(u.user.id).catch(() => {});
      throw rErr || new Error("register failed");
    }
    return out({ ok: true, business_id: r.business_id });
  } catch (e) {
    console.error(e);
    return out({ ok: false, reason: "server" }, 500);
  }
});
