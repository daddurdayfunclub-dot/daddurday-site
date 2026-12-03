// send-email: works through public.email_outbox and sends each email with Resend.
// The database queues emails (RSVPs, approvals, reminders, messages, contact form)
// and pings this function. Anyone may ping it: it only ever sends what the
// database already queued, so an extra ping does nothing harmful.
import { createClient } from "jsr:@supabase/supabase-js@2";

const SITE = "https://daddurday.com";
const FROM = "Daddurday Fun Club <hello@daddurday.com>";
const CLUB_INBOX = "daddurdayfunclub@gmail.com";
const NAVY = "#0B1F33", ORANGE = "#FF6A00", SAND = "#F6F1E8", SLATE = "#536476", ACCENT = "#A83900";

type Row = { id: number; to_email: string; to_name: string | null; kind: string; data: Record<string, any>; reply_to: string | null };

const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const para = (v: unknown) => esc(v).replace(/\r?\n/g, "<br>");

function when(d: Record<string, any>, iso = d.event_date) {
  if (!iso) return "";
  const tz = d.tz || "America/Los_Angeles";
  const date = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "long", month: "long", day: "numeric" }).format(new Date(iso));
  const t = (x: string) => new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(new Date(x));
  return `${date}, ${t(iso)}${d.end_date && iso === d.event_date ? ` to ${t(d.end_date)}` : ""}`;
}
const eventUrl = (d: Record<string, any>) => `${SITE}/events/${d.event_id}`;
const kidsLine = (n: number) => `${n} kid${n === 1 ? "" : "s"}`;

// Directions to the meeting spot if the host pinned one, otherwise the venue
function directionsUrl(d: Record<string, any>) {
  if (d.meet_lat != null) return `https://www.google.com/maps/dir/?api=1&destination=${d.meet_lat},${d.meet_lng}`;
  if (d.lat != null) return `https://www.google.com/maps/dir/?api=1&destination=${d.lat},${d.lng}${d.place_id ? `&destination_place_id=${encodeURIComponent(d.place_id)}` : ""}`;
  const q = [d.location, d.address].filter(Boolean).join(", ");
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : "";
}
// Small map picture (only when the Static Maps key is set up in Supabase secrets)
function mapBlock(d: Record<string, any>) {
  const key = Deno.env.get("GOOGLE_STATIC_MAPS_KEY");
  const dir = directionsUrl(d);
  if (!dir) return "";
  let img = "";
  if (key && d.lat != null) {
    const pins = `&markers=${encodeURIComponent(`color:0xFF6A00|${d.lat},${d.lng}`)}` +
      (d.meet_lat != null ? `&markers=${encodeURIComponent(`color:0x0B1F33|label:M|${d.meet_lat},${d.meet_lng}`)}` : "");
    const src = `https://maps.googleapis.com/maps/api/staticmap?size=504x220&scale=2${d.meet_lat != null ? "" : "&zoom=15"}${pins}&style=${encodeURIComponent("feature:poi.business|visibility:off")}&key=${encodeURIComponent(key)}`;
    img = `<a href="${dir}"><img src="${src}" width="504" alt="Map of ${esc(d.location)}" style="display:block;width:100%;max-width:504px;height:auto;border:0;border-radius:3px;margin:0 0 10px"></a>`;
  }
  return `<div style="margin:0 0 18px">${img}<a href="${dir}" style="color:${ACCENT};font-weight:700;font-size:15px">Get directions</a></div>`;
}

function eventBlock(d: Record<string, any>) {
  const rows = [["When", when(d)], ["Where", [d.location, d.address].filter(Boolean).join(", ")], ["Meet", d.meet_note || (d.meet_lat != null ? "See the pin on the map" : "")], ["Cost", d.price || "Free"]]
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:${SLATE};font-size:14px;vertical-align:top;white-space:nowrap">${k}</td><td style="padding:4px 0;font-size:15px;font-weight:600">${esc(v)}</td></tr>`).join("");
  return `<div style="border-left:3px solid ${ORANGE};padding:4px 0 4px 16px;margin:20px 0">
    <div style="font-family:'Roboto Condensed','Arial Narrow',Arial,sans-serif;font-weight:700;font-size:22px;line-height:1.2;margin-bottom:8px">${esc(d.title)}</div>
    <table cellpadding="0" cellspacing="0" role="presentation">${rows}</table></div>`;
}
const button = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;background:${ORANGE};color:${NAVY};font-weight:700;font-size:16px;text-decoration:none;padding:14px 24px;border-radius:3px;margin:8px 0">${esc(label)}</a>`;
const p = (html: string) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.6">${html}</p>`;

function layout(heading: string, body: string, footer = "You're getting this because you're a member of Daddurday Fun Club.") {
  return `<!doctype html><html><body style="margin:0;background:${SAND};font-family:Inter,'Helvetica Neue',Arial,sans-serif;color:${NAVY}">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:${SAND}"><tr><td style="padding:24px 12px">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:560px;margin:0 auto;background:#ffffff;border-top:4px solid ${ORANGE}">
    <tr><td style="padding:28px 28px 8px"><a href="${SITE}"><img src="${SITE}/brand/email-logo.png" width="160" height="44" alt="Daddurday Fun Club" style="display:block;border:0"></a></td></tr>
    <tr><td style="padding:12px 28px 28px">
      <h1 style="font-family:'Roboto Condensed','Arial Narrow',Arial,sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:-0.5px;font-size:30px;line-height:1.05;margin:0 0 18px">${heading}</h1>
      ${body}
    </td></tr>
  </table>
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:560px;margin:0 auto"><tr><td style="padding:16px 28px;font-size:12px;line-height:1.5;color:${SLATE}">
    Saturdays are Daddurdays.<br>${footer}<br><a href="${SITE}/dashboard?tab=profile" style="color:${SLATE}">Email settings</a> · <a href="${SITE}/contact" style="color:${SLATE}">Contact us</a>
  </td></tr></table>
  </td></tr></table></body></html>`;
}

function render(r: Row): { subject: string; html: string } | null {
  const d = r.data || {};
  const hi = d.first_name ? p(`Hi ${esc(String(d.first_name).split(" ")[0])},`) : "";
  switch (r.kind) {
    case "rsvp_confirmed":
      return { subject: `You're going: ${d.title}`, html: layout("You're in.", hi + p(`You're going with ${kidsLine(d.kids || 0)}. Here are the details.`) + eventBlock(d) + mapBlock(d) +
        button(eventUrl(d), "View event") + p(`<span style="font-size:14px;color:${SLATE}">Plans changed? Cancel from the event page so another family can take your spot.</span>`)) };
    case "waitlist_promoted":
      return { subject: `A spot opened up: you're going to ${d.title}`, html: layout("A spot opened up.", hi + p(`You were next on the waitlist, so you're now going with ${kidsLine(d.kids || 0)}.`) + eventBlock(d) + mapBlock(d) +
        button(eventUrl(d), "View event") + p(`<span style="font-size:14px;color:${SLATE}">Can't make it anymore? Cancel from the event page so the next family gets the spot.</span>`)) };
    case "weekly_digest": {
      const evs = (d.events || []) as Record<string, any>[];
      const rows = evs.map(e => {
        const ed = { ...e, tz: d.tz };
        const tag = e.going ? `<span style="color:#1C694A;font-weight:700">You're going</span>` : e.spots_left === 0 ? "Full, waitlist open" : e.spots_left != null && e.spots_left <= 3 ? `${e.spots_left} spots left` : (e.price || "Free");
        return `<tr><td style="padding:14px 0;border-bottom:1px solid #D4CDC1">
          <a href="${SITE}/events/${esc(e.event_id)}" style="color:${NAVY};text-decoration:none">
            <div style="font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${ACCENT}">${esc(when(ed))}</div>
            <div style="font-family:'Roboto Condensed','Arial Narrow',Arial,sans-serif;font-weight:700;font-size:20px;line-height:1.2;margin:2px 0">${esc(e.title)}</div>
            <div style="font-size:14px;color:${SLATE}">${esc(e.category)} · ${esc(e.location)} · ${tag}</div>
          </a></td></tr>`;
      }).join("");
      return { subject: evs.length ? `This week in ${d.tribe}: ${evs.length} plan${evs.length === 1 ? "" : "s"} for you and the kids` : `This week in ${d.tribe}`,
        html: layout("This week in your tribe.", hi + (evs.length
          ? p(`Here's what's coming up in the <strong>${esc(d.tribe)}</strong> tribe. Tap one to RSVP.`) + `<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 18px">${rows}</table>` + button(`${SITE}/events`, "See all events")
          : p(`Nothing's on the calendar in <strong>${esc(d.tribe)}</strong> yet. That's an opening. Post a Saturday and the tribe will see it in next week's email.`) + button(`${SITE}/events/new`, "Host an event"))
          + p(`<span style="font-size:14px;color:${SLATE}">Got an idea? <a href="${SITE}/events/new" style="color:${ACCENT}">Host your own</a>. Any member can.</span>`),
          "You're getting this weekly email because you're a member. Turn it off in Email settings.") };
    }
    case "noshow_member":
      return { subject: `We missed you at ${d.title}`, html: layout("We missed you.", hi +
        p(`We didn't see you at <strong>${esc(d.title)}</strong> on ${esc(when(d))}. Hope everything's OK.`) +
        p("Next time plans change, cancel from the event page. It frees your spot for another family and helps the host plan.") +
        button(`${SITE}/events`, "Find your next Saturday") +
        p(`<span style="font-size:14px;color:${SLATE}">Were you there and the host missed you at check-in? Just reply and we'll fix it.</span>`)) };
    case "noshow_alert":
      return { subject: `Heads up: ${d.member} has missed ${d.count} events`, html: layout("A quiet heads-up.", hi +
        p(`<strong>${esc(d.member)}</strong> RSVP'd but wasn't checked in at <strong>${esc(d.title)}</strong>. That's ${esc(d.count)} missed events in the last 90 days.`) +
        p("Hosts sometimes forget to check people in, so a friendly check-in conversation is the right first step.") +
        button(`${SITE}/admin`, "See their history"), "You're getting this because you're an organizer and no-show alerts are on.") };
    case "report_new": {
      const label = ({ safety: "Safety concern", inappropriate: "Inappropriate behavior", harassment: "Harassment", spam: "Spam", photo: "Photo takedown", other: "Other" } as Record<string, string>)[d.category] || "Report";
      const about = d.member ? `<strong>${esc(d.member)}</strong>` : `the event <strong>${esc(d.event)}</strong>`;
      return { subject: `${d.category === "safety" ? "URGENT: " : ""}New report: ${label}${d.member ? ` about ${d.member}` : d.event ? ` on ${d.event}` : ""}`,
        html: layout(d.category === "safety" ? "Safety report." : "New report.", hi +
          p(`${esc(d.reporter || "A member")} reported ${about}${d.member && d.event ? ` at <strong>${esc(d.event)}</strong>` : ""}. Category: <strong>${esc(label)}</strong>.`) +
          (d.details ? `<div style="background:${SAND};padding:16px 18px;margin:0 0 16px;font-size:16px;line-height:1.6">${para(d.details)}</div>` : "") +
          (d.category === "safety" ? p("<strong>If a child may be in danger, call 911 first.</strong> Then review this report and consider suspending the account.") : "") +
          (d.category === "photo" ? p("The photo was hidden from the album automatically. Look at it on the event page and either delete it or put it back.") : "") +
          button(`${SITE}/admin?tab=reports`, "Review the report"), "You're getting this because you're an organizer.") };
    }
    case "new_message":
      return { subject: `${d.from} sent you a message`, html: layout("New message.", hi +
        p(`<strong>${esc(d.from)}</strong> sent you a message on Daddurday:`) +
        `<div style="background:${SAND};padding:16px 18px;margin:0 0 16px;font-size:16px;line-height:1.6">${para(d.snippet)}${String(d.snippet || "").length >= 160 ? "…" : ""}</div>` +
        button(`${SITE}/messages/${esc(d.from_id)}`, "Reply") +
        p(`<span style="font-size:14px;color:${SLATE}">Reply on the site so your email address stays private. Something wrong? You can report or block from the conversation.</span>`),
        "You're getting this because someone messaged you. Turn these emails off in Email settings.") };
    case "photos_added":
      return { subject: `New photos from ${d.title}`, html: layout("New photos are up.", hi +
        p(`<strong>${esc(d.from)}</strong> added photos from <strong>${esc(d.title)}</strong>. Take a look, and add yours while you're there.`) +
        button(`${eventUrl(d)}#photos`, "See the photos") +
        p(`<span style="font-size:14px;color:${SLATE}">Albums are private to the families who went, the tribe and organizers. See a photo of your kid you didn't OK? Tap it and choose "take down". It disappears right away.</span>`)) };
    case "event_reminder":
      return { subject: `Tomorrow: ${d.title}`, html: layout("See you tomorrow.", hi + p(`A quick reminder that you're going with ${kidsLine(d.kids || 0)}.`) + eventBlock(d) + mapBlock(d) +
        button(eventUrl(d), "Directions and details") + p(`<span style="font-size:14px;color:${SLATE}">Can't make it? Cancel from the event page so the host knows.</span>`)) };
    case "rsvp_cancelled":
      return { subject: `RSVP cancelled: ${d.title}`, html: layout("No problem.", hi + p(`Your RSVP for <strong>${esc(d.title)}</strong> is cancelled and the host knows.`) +
        p("Hope to see you another Saturday.") + button(`${SITE}/events`, "Find another event")) };
    case "rsvp_removed":
      return { subject: `Your RSVP was removed: ${d.title}`, html: layout("RSVP removed.", hi + p(`The host removed your RSVP for <strong>${esc(d.title)}</strong>. If you think that's a mistake, reply to this email.`) +
        button(`${SITE}/events`, "Find another event")) };
    case "host_rsvp":
      return { subject: `${d.who} is coming to ${d.title}`, html: layout("Someone's coming.", hi + p(`<strong>${esc(d.who)}</strong> ${d.from_waitlist ? "moved up from the waitlist" : "just RSVP'd"} with ${kidsLine(d.kids || 0)}. That's ${d.going} famil${d.going == 1 ? "y" : "ies"} so far.`) +
        eventBlock(d) + button(eventUrl(d), "See who's going")) };
    case "host_cancel":
      return { subject: `${d.who} can't make ${d.title}`, html: layout("A change of plans.", hi + p(`<strong>${esc(d.who)}</strong> cancelled their RSVP for <strong>${esc(d.title)}</strong>.`) + button(eventUrl(d), "See who's going")) };
    case "host_message":
      return { subject: d.subject ? `${d.subject} (${d.title})` : `Message about ${d.title}`, html: layout(d.subject ? esc(d.subject) : "A note from your host.",
        hi + p(`<strong>${esc(d.from)}</strong>, the host of <strong>${esc(d.title)}</strong>, sent this to everyone going:`) +
        `<div style="background:${SAND};padding:16px 18px;margin:0 0 16px;font-size:16px;line-height:1.6">${para(d.body)}</div>` +
        eventBlock(d) + p(`<span style="font-size:14px;color:${SLATE}">Reply to this email to reach ${esc(d.from)} directly.</span>`)) };
    case "event_changed": {
      const was = [d.old_date && d.old_date !== d.event_date ? `was ${when(d, d.old_date)}` : "", d.old_location && d.old_location !== d.location ? `was at ${d.old_location}` : ""].filter(Boolean).join(", ");
      return { subject: `Update: ${d.title} has changed`, html: layout("Heads up. Plans changed.", hi + p(`The details for an event you're going to changed${was ? ` (it ${esc(was)})` : ""}. Here's the latest.`) +
        eventBlock(d) + mapBlock(d) + button(eventUrl(d), "View event") + p(`<span style="font-size:14px;color:${SLATE}">If the new time doesn't work, cancel from the event page.</span>`)) };
    }
    case "event_cancelled":
      return { subject: `Cancelled: ${d.title}`, html: layout("This one's cancelled.", hi + p(`Sorry, <strong>${esc(d.title)}</strong> on ${esc(when(d))} has been cancelled.`) + button(`${SITE}/events`, "Find another Saturday")) };
    case "event_pending":
      return { subject: `New event to review: ${d.title}`, html: layout("New event to review.", hi + p(`<strong>${esc(d.host || "A member")}</strong> wants to host ${d.series_count > 1 ? `a repeating event (${d.series_count} dates, ${({ weekly: "every week", biweekly: "every 2 weeks", monthly: "every month" } as Record<string, string>)[d.repeat_rule] || "repeating"})` : "an event"}${d.tribe ? ` in ${esc(d.tribe)}` : ""}. It goes live once you approve it.`) +
        eventBlock(d) + button(`${SITE}/admin`, "Review it")) };
    case "event_approved":
      return { subject: `You're live: ${d.title}`, html: layout("Your event is live.", hi + p("An organizer approved your event. Members can see it and RSVP now. Share the link to fill it up.") +
        eventBlock(d) + button(eventUrl(d), "View and share")) };
    case "event_declined":
      return { subject: `About your event: ${d.title}`, html: layout("Not this time.", hi + p(`An organizer didn't approve <strong>${esc(d.title)}</strong>. Reply to this email if you'd like to talk it through or adjust it.`)) };
    case "welcome":
      return { subject: "Welcome to Daddurday Fun Club", html: layout("Welcome to the club.", hi +
        p(d.tribe ? `You're part of the <strong>${esc(d.tribe)}</strong> tribe. Here's how to make your first Saturday happen:` : "Your city's tribe isn't live yet. We'll email you when it is. In the meantime:") +
        `<ol style="margin:0 0 16px;padding-left:20px;font-size:16px;line-height:1.7"><li>Find an event and RSVP.</li><li>Or host your own. Any member can.</li><li>Save ideas from the activity library.</li></ol>` +
        button(`${SITE}/events`, "Find an event") + (d.tribe_slug ? p(`<a href="${SITE}/tribes/${esc(d.tribe_slug)}" style="color:${ACCENT}">Meet your tribe</a>`) : "")) };
    case "new_member":
      return { subject: `New dad in ${d.tribe || "the club"}: ${d.first_name}`, html: layout("New member.", (d.to_name ? p(`Hi ${esc(String(d.to_name).split(" ")[0])},`) : "") +
        p(`<strong>${esc(d.first_name)}</strong>${d.city ? ` from ${esc(d.city)}` : ""} just ${d.moved ? "moved into" : "joined"} ${d.tribe ? `the <strong>${esc(d.tribe)}</strong> tribe` : "the club (waitlist)"}${d.kids ? ` with ${kidsLine(d.kids)}` : ""}.`) +
        p("Say hi at the next Saturday.") + button(`${SITE}/admin`, "See members"), "You're getting this because you're an organizer.") };
    case "tribe_changed":
      return { subject: `You're in the ${d.tribe} tribe`, html: layout(`Welcome to ${esc(d.tribe)}.`, hi + p(`Your home tribe is now <strong>${esc(d.tribe)}</strong>. Its Saturdays show up first for you.`) +
        button(`${SITE}/tribes/${esc(d.tribe_slug)}`, "See your tribe")) };
    case "move_request":
      return { subject: `Tribe move request: ${d.member} to ${d.to}`, html: layout("Tribe move request.", hi +
        p(d.by_chief ? `<strong>${esc(d.requested_by)}</strong> recommends moving <strong>${esc(d.member)}</strong> from ${esc(d.from || "no tribe")} to <strong>${esc(d.to)}</strong>.`
          : `<strong>${esc(d.member)}</strong> asked to move from ${esc(d.from || "no tribe")} to <strong>${esc(d.to)}</strong>.`) +
        (d.reason ? p(`Reason: "${esc(d.reason)}"`) : "") + button(`${SITE}/admin`, "Review it"), "You're getting this because you're an organizer.") };
    case "move_declined":
      return { subject: "About your tribe move", html: layout("Move not approved.", hi + p(`Your request to move to <strong>${esc(d.to)}</strong> wasn't approved. Reply to this email if you'd like to talk it through.`)) };
    case "contact":
      return { subject: `Website message from ${d.name}${d.topic ? ` (${d.topic})` : ""}`, html: layout("New message.",
        p(`<strong>${esc(d.name)}</strong> &lt;${esc(d.email)}&gt;${d.member ? " (member)" : ""}${d.topic ? ` · ${esc(d.topic)}` : ""}`) +
        `<div style="background:${SAND};padding:16px 18px;font-size:16px;line-height:1.6">${para(d.message)}</div>` + p(`<br>Reply to this email to answer them.`), "Sent from the contact form on daddurday.com.") };
  }
  return null;
}

const toText = (html: string) => html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<img [^>]*alt="([^"]*)"[^>]*>/g, "$1")
  .replace(/<\/td>\s*<td[^>]*>/g, ": ").replace(/<(p|div|ol|table)[ >]/g, "\n$&").replace(/<li[^>]*>/g, "\n- ").replace(/<br\s*\/?>/g, "\n").replace(/<\/(p|div|h1|tr|li)>/g, "\n")
  .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, "$2 ($1)").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<")
  .replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[ \t]+/g, " ").replace(/\n\s*\n\s*\n+/g, "\n\n").trim();

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

Deno.serve(async () => {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return Response.json({ ok: false, reason: "RESEND_API_KEY not set; emails stay queued" });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: rows, error } = await db.rpc("claim_emails", { n: 25 });
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  let sent = 0, failed = 0;
  for (const r of (rows || []) as Row[]) {
    const msg = render(r);
    if (!msg) { await db.from("email_outbox").update({ last_error: `unknown kind ${r.kind}`, attempts: 99 }).eq("id", r.id); failed++; continue; }
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `outbox-${r.id}` },
      body: JSON.stringify({ from: FROM, to: [r.to_email], reply_to: r.reply_to || CLUB_INBOX, subject: msg.subject, html: msg.html, text: toText(msg.html) })
    });
    if (res.ok) { await db.from("email_outbox").update({ sent_at: new Date().toISOString(), last_error: null }).eq("id", r.id); sent++ }
    else {
      const body = (await res.text()).slice(0, 500);
      // Rate limited: release it so the next run retries straight away
      await db.from("email_outbox").update({ last_error: `${res.status} ${body}`, claimed_at: res.status === 429 ? null : new Date().toISOString() }).eq("id", r.id);
      failed++;
      if (res.status === 429) await sleep(1500);
    }
    await sleep(550); // Resend allows about 2 emails a second
  }
  return Response.json({ ok: true, sent, failed });
});
