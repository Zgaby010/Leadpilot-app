import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.16";

// Automatické e-maily zákazníkom / hosťom: potvrdenie, prijatá žiadosť, potvrdené, zrušené, presunuté, pripomienka deň vopred.
// Posiela sa len tomu, kto zadal e-mail. Odosielateľ: „Názov podniku <rezervacie@azgard.sk>“, odpoveď ide na e-mail podniku.
// Volá sa z DB triggera (lp_email_call) a z plánovača tick; hlavička x-hook = push_hook.
const SB_URL = Deno.env.get("SUPABASE_URL")!;
const sb = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const TEST = SB_URL.includes("dwthyhgwpcqrsyrshini");
const ROOT = "https://zgaby010.github.io/Leadpilot-app/" + (TEST ? "test/" : "");
const FROM = "rezervacie@azgard.sk";
const TZ = "Europe/Prague";
const f = (o: Intl.DateTimeFormatOptions) => (d: string) => new Intl.DateTimeFormat("sk-SK", { timeZone: TZ, ...o }).format(new Date(d));
const day = f({ weekday: "long", day: "numeric", month: "long" });
const hm = f({ hour: "2-digit", minute: "2-digit" });
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const osoby = (n: number) => (n === 1 ? "osoba" : n >= 2 && n <= 4 ? "osoby" : "osôb");
const has = (plan: string, addons: string[] | null, f: string) => plan === "premium" || (plan === "profi" && (addons || []).includes(f));
const ADMIN = "artur@azgard.sk";
// nodemailer správne zakóduje diakritiku a emoji v predmete aj v mene odosielateľa
const transport = nodemailer.createTransport({ host: "smtp.hostcreators.sk", port: 465, secure: true, auth: { user: FROM, pass: Deno.env.get("SMTP_PASS")! } });
async function sendMail(m: { fromName: string; to: string; replyTo?: string; subject: string; content: string; html?: string }) {
  await transport.sendMail({ from: { name: m.fromName, address: FROM }, to: m.to, replyTo: m.replyTo, subject: m.subject, text: m.content, html: m.html });
}
const fake = (e: string) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) || /\.(test|example|invalid|local)$/i.test(e);

Deno.serve(async (req) => {
  try {
    const { data: sec } = await sb.rpc("lp_push_secrets");
    if (!sec || req.headers.get("x-hook") !== sec.push_hook) return new Response("unauthorized", { status: 401 });
    const body = await req.json();
    // nová prihláška z webu LeadPilotu alebo Mud & Mountains → e-mail Arturovi
    if (body.type === "lead") {
      const tbl = body.table === "mm_leads" ? "mm_leads" : "lp_web_leads";
      const { data: l } = await sb.from(tbl).select("*").eq("id", body.id).single();
      if (!l) return new Response("no lead");
      const mm = tbl === "mm_leads";
      const rows: [string, unknown][] = mm
        ? [["Meno", l.name], ["Telefón", l.phone], ["E-mail", l.email], ["Má štvorkolku", l.has_atv], ["Stroj", l.machine], ["Záujem", (l.interests || []).join(", ")], ["Kanály", (l.channels || []).join(", ")], ["Súhlas s ponukami", l.consent_marketing ? "áno" : "nie"], ["Poznámka", l.note], ["Zdroj", l.source]]
        : [["Meno", l.name], ["Firma", l.business], ["Obor", l.segment], ["Telefón", l.phone], ["E-mail", l.email], ["Správa", l.message], ["Zdroj", l.source]];
      const text = rows.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => `${k}: ${v}`).join("\n");
      await sendMail({ fromName: mm ? "Mud & Mountains" : "LeadPilot web", to: ADMIN, replyTo: l.email || undefined,
        subject: `${mm ? "🏔️ Nová prihláška M&M" : "📩 Nový záujemca LeadPilot"}: ${l.name || "bez mena"}${!mm && l.business ? " – " + l.business : ""}`,
        content: `${text}\n\nVšetky prihlášky: https://zgaby010.github.io/Leadpilot-app/veduci/` });
      return new Response("lead sent");
    }
    // prihlasovací kód zákazníka (lp_login_request) – kód je aj v predmete, iPhone ho vie vložiť sám
    if (body.type === "login") {
      const { data: z } = await sb.from("businesses").select("name,brand_color,phone").eq("id", body.business).single();
      const name = z?.name || "LeadPilot";
      const code = String(body.code || "").replace(/\D/g, "").slice(0, 6);
      if (code.length !== 6 || !body.email || fake(String(body.email))) return new Response("bad login");
      const brand = /^#[0-9a-f]{6}$/i.test(z?.brand_color || "") ? z!.brand_color : "#2f6b4f";
      const html = `<!doctype html><html><body style="margin:0;background:#f4f1ec;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1d1b19">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ec;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:20px;overflow:hidden">
<tr><td style="background:${brand};color:#fff;padding:18px 24px;font-size:18px;font-weight:800">${esc(name)}</td></tr>
<tr><td style="padding:24px">
<h1 style="margin:0 0 6px;font-size:22px">Váš prihlasovací kód</h1>
<p style="margin:0 0 18px;color:#5f5a53;font-size:15px;line-height:1.5">Zadajte ho v appke a uvidíte svoje termíny, históriu a body. Kód platí 10 minút.</p>
<div style="font-size:38px;font-weight:800;letter-spacing:10px;text-align:center;padding:16px;border:1px solid #ece7df;border-radius:14px">${code}</div>
<p style="margin:18px 0 0;color:#8a847b;font-size:13px;line-height:1.5">Ak ste o kód nežiadali, e-mail pokojne ignorujte – bez kódu sa k vášmu účtu nikto nedostane.</p>
</td></tr>
<tr><td style="padding:14px 24px 20px;color:#a39d94;font-size:12px;border-top:1px solid #f1ede6">Rezervácie cez LeadPilot · Azgard</td></tr>
</table></td></tr></table></body></html>`;
      await sendMail({ fromName: name, to: String(body.email), subject: `${code} – prihlasovací kód (${name})`,
        content: `${name}\n\nVáš prihlasovací kód: ${code}\nPlatí 10 minút.\n\nAk ste o kód nežiadali, e-mail ignorujte.`, html });
      return new Response("login sent");
    }
    const { booking_id, kind, old_start } = body;
    const { data: b } = await sb.from("bookings").select("*").eq("id", booking_id).single();
    if (!b?.customer_id) return new Response("no booking");
    const { data: c } = await sb.from("customers").select("name,email,portal_token").eq("id", b.customer_id).single();
    const to = (c?.email || "").trim();
    if (!to || fake(to)) return new Response("no email");
    // každý typ e-mailu k rezervácii len raz (presun môže byť viackrát – kľúč s časom)
    const key = kind === "moved" ? "moved:" + b.start_at : kind;
    const { error: dup } = await sb.from("email_log").insert({ booking_id: b.id, kind: key, to_email: to });
    if (dup) return new Response("already sent");

    const { data: z } = await sb.from("businesses").select("*").eq("id", b.business_id).single();
    const rest = z?.business_type === "restaurant";
    const [svc, st, tb] = await Promise.all([
      b.service_id ? sb.from("services").select("name").eq("id", b.service_id).maybeSingle() : Promise.resolve({ data: null }),
      b.staff_id ? sb.from("staff").select("name").eq("id", b.staff_id).maybeSingle() : Promise.resolve({ data: null }),
      b.table_id ? sb.from("rest_tables").select("name").eq("id", b.table_id).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    const brand = /^#[0-9a-f]{6}$/i.test(z?.brand_color || "") ? z!.brand_color : "#2f6b4f";
    const name = z?.name || "Rezervácia";
    const when = `${day(b.start_at)} o ${hm(b.start_at)}`;
    const manage = rest ? `${ROOT}stol.html?b=${z!.id}&t=${c!.portal_token}&r=${b.id}` : `${ROOT}ucet.html?t=${c!.portal_token}`;
    const ics = `${SB_URL}/functions/v1/ics?` + new URLSearchParams({ t: (rest ? "Stôl – " : "") + name, s: b.start_at, e: b.end_at, l: z?.address || "" });
    const first = (c?.name || "").trim().split(/\s+/)[0];

    const T: Record<string, [string, string, string]> = {
      created: [`Rezervácia potvrdená – ${when}`, rest ? "Stôl je rezervovaný" : "Termín je rezervovaný", "Tešíme sa na vás."],
      received: [`Žiadosť o rezerváciu prijatá – ${when}`, "Žiadosť sme prijali",
        b.deposit_status === "required" ? "Rezerváciu potvrdíme po zaplatení zálohy. Ozveme sa vám s pokynmi." : "Rezerváciu ešte potvrdíme a dáme vám vedieť."],
      confirmed: [`Rezervácia potvrdená – ${when}`, "Rezervácia je potvrdená", "Všetko je pripravené, tešíme sa na vás."],
      cancelled: [`Rezervácia zrušená – ${when}`, "Rezervácia je zrušená", "Ak chcete prísť inokedy, vytvorte si novú rezerváciu."],
      moved: [`Rezervácia presunutá – ${when}`, "Rezervácia bola presunutá", old_start ? `Pôvodný čas ${day(old_start)} o ${hm(old_start)} už neplatí.` : "Pôvodný čas už neplatí."],
      review: [`Ďakujeme za návštevu – ${name}`, "Ďakujeme, že ste prišli", "Ak ste boli spokojní, pomôžte nám krátkou recenziou na Google. Zaberie to 30 sekúnd a veľmi nám pomôže."],
      reminder: [`Zajtra o ${hm(b.start_at)} – ${name}`, "Pripomíname zajtrajšiu rezerváciu", "Ak nemôžete prísť, rezerváciu, prosím, zrušte – uvoľníte miesto pre iných."],
    };
    const t = T[kind];
    if (!t) return new Response("unknown kind");
    // balík Mini: bezplatný bez pripomienok, žiadny Mini bez účtu zákazníka
    const mini = ["free", "mini"].includes(z?.plan || "");
    if (kind === "reminder" && z?.plan === "free") { await sb.from("email_log").delete().eq("booking_id", b.id).eq("kind", key); return new Response("free: no reminder"); }
    if (kind === "review") {
      // recenzia: len Premium / doplnok, s odkazom na Google a len tým, čo nemajú appku (tí dostanú upozornenie do appky)
      if (!has(z?.plan || "", z?.addons, "reviews") || !z?.google_review_url) { await sb.from("email_log").delete().eq("booking_id", b.id).eq("kind", key); return new Response("no reviews"); }
      const { data: push } = await sb.from("customer_push").select("id").eq("customer_id", b.customer_id).limit(1);
      if (push?.length) { await sb.from("email_log").delete().eq("booking_id", b.id).eq("kind", key); return new Response("has push"); }
    }
    const active = kind !== "cancelled" && kind !== "review";
    const rows: [string, string][] = [["Kedy", `${when} – ${hm(b.end_at)}`]];
    if (rest) { rows.push(["Počet osôb", `${b.party_size} ${osoby(b.party_size)}`]); if (tb.data?.name) rows.push(["Stôl", /^\d+$/.test(tb.data.name) ? "Stôl " + tb.data.name : tb.data.name]); }
    else { if (svc.data?.name) rows.push(["Služba", svc.data.name]); if (st.data?.name) rows.push(["U koho", st.data.name]); if (b.vehicle) rows.push(["Vozidlo", b.vehicle]); }
    if (z?.address) rows.push(["Adresa", z.address]);

    const btn = (href: string, label: string, solid: boolean) => `<a href="${esc(href)}" style="display:inline-block;margin:4px 6px 4px 0;padding:12px 18px;border-radius:12px;font-weight:700;text-decoration:none;${solid ? `background:${brand};color:#fff` : `border:1.5px solid #d9d4cc;color:#1d1b19`}">${label}</a>`;
    const html = `<!doctype html><html><body style="margin:0;background:#f4f1ec;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1d1b19">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ec;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:20px;overflow:hidden">
<tr><td style="background:${brand};color:#fff;padding:18px 24px;font-size:18px;font-weight:800">${esc(name)}</td></tr>
<tr><td style="padding:24px">
<h1 style="margin:0 0 6px;font-size:22px">${esc(t[1])}</h1>
<p style="margin:0 0 18px;color:#5f5a53;font-size:15px;line-height:1.5">${first ? esc(first) + ", " : ""}${esc(t[2])}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #ece7df;border-radius:14px;font-size:15px">
${rows.map(([k, v], i) => `<tr><td style="padding:11px 14px;color:#8a847b;width:110px;${i ? "border-top:1px solid #ece7df" : ""}">${esc(k)}</td><td style="padding:11px 14px;font-weight:600;${i ? "border-top:1px solid #ece7df" : ""}">${esc(v)}</td></tr>`).join("")}
</table>
<div style="margin-top:18px">${kind === "review" ? btn(z!.google_review_url, "⭐ Napísať recenziu", true) : active ? btn(ics, "Pridať do kalendára", true) + (mini ? "" : btn(manage, rest ? "Zmeniť alebo zrušiť" : "Moja rezervácia", false)) : btn(rest || mini ? `${ROOT}${rest ? "stol" : "chat"}.html?b=${z!.id}` : manage, "Nová rezervácia", true)}${z?.phone ? btn("tel:" + z.phone.replace(/\s/g, ""), "Zavolať " + esc(z.phone), false) : ""}</div>
</td></tr>
<tr><td style="padding:14px 24px 20px;color:#a39d94;font-size:12px;line-height:1.5;border-top:1px solid #f1ede6">Tento e-mail ste dostali, lebo ste si vytvorili rezerváciu v ${esc(name)}. Na e-mail môžete odpovedať – odpoveď príde priamo podniku.<br>Rezervácie cez LeadPilot · Azgard</td></tr>
</table></td></tr></table></body></html>`;
    const text = `${name}\n\n${t[1]}\n${t[2]}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${active ? `Pridať do kalendára: ${ics}${mini ? "" : `\nVaša rezervácia: ${manage}`}` : ""}\n${z?.phone ? `Telefón: ${z.phone}\n` : ""}`;

    try {
      await sendMail({ fromName: name, to, replyTo: z?.email || undefined, subject: t[0], content: kind === "review" ? `${name}\n\n${t[2]}\n\n${z!.google_review_url}` : text, html });
    } catch (e) {
      await sb.from("email_log").update({ error: String((e as Error).message || e).slice(0, 300) }).eq("booking_id", b.id).eq("kind", key);
      throw e;
    }
    await sb.from("email_log").update({ ok: true }).eq("booking_id", b.id).eq("kind", key);
    return new Response("sent");
  } catch (e) {
    console.error(e);
    return new Response("error: " + (e as Error).message, { status: 500 });
  }
});
