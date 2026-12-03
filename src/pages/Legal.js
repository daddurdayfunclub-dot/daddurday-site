// src/pages/Legal.js
// Code of Conduct, Privacy Policy and Terms (with the event waiver).
// Plain-English drafts written for Daddurday Fun Club. Not legal advice:
// have a lawyer review before public launch.

import { Link, NavLink } from 'react-router-dom'

const CONTACT = 'daddurdayfunclub@gmail.com'
const UPDATED = 'December 2, 2026'

const LEGAL = [['/code-of-conduct', 'Code of conduct'], ['/privacy', 'Privacy'], ['/terms', 'Terms and waiver']]

function Page({ tag, title, intro, children }) {
  return (
    <div>
      <header className="section" style={{ paddingBottom: 0 }}>
        <div style={{ maxWidth: 760, margin: '0 auto', padding: '0 var(--page-gutter)' }}>
          <div className="eyebrow slash-eyebrow">{tag}</div>
          <h1 className="display" style={{ fontSize: 'clamp(40px,6vw,64px)', lineHeight: 1, margin: '12px 0 16px' }}>{title}.</h1>
          <p style={{ fontSize: 19, color: 'var(--brand-slate)', maxWidth: 640 }}>{intro}</p>
          <p style={{ fontSize: 14, color: 'var(--brand-slate)', marginTop: 12 }}>Last updated {UPDATED}</p>
          <nav className="dash-tabs" aria-label="Club policies">
            {LEGAL.map(([to, label]) => <NavLink key={to} to={to} className={({ isActive }) => isActive ? 'active' : ''} style={{ display: 'flex', alignItems: 'center', minHeight: 48, padding: '0 16px', textDecoration: 'none', fontWeight: 600, fontSize: 15, borderBottom: '3px solid transparent', marginBottom: -1, whiteSpace: 'nowrap' }}>{label}</NavLink>)}
          </nav>
        </div>
      </header>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: 'clamp(28px,5vw,48px) var(--page-gutter) 72px' }} className="rich-content">
        {children}
        <h2>Questions</h2>
        <p>Email us at <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. A real dad reads every message.</p>
      </div>
    </div>
  )
}

export function CodeOfConduct() {
  return (
    <Page tag="Club rules" title="Code of Conduct" intro="Daddurday works because dads trust each other with the most important people in their lives. Every member agrees to this when they join.">
      <h2>Your kids, your responsibility</h2>
      <ul>
        <li><p>You supervise your own kids at every event, the whole time. Daddurday is not childcare, and no other dad or chief is responsible for your kids.</p></li>
        <li><p>Only bring kids you're the parent or legal guardian of, or have the guardian's permission to bring.</p></li>
        <li><p>Never be alone with another member's child. Keep interactions in the open, in the group.</p></li>
      </ul>
      <h2>Be the dad you'd want around your kids</h2>
      <ul>
        <li><p>Be kind, patient and inclusive. Every kind of family is welcome: single dads, stepdads, granddads, two-dad families, and moms who show up too.</p></li>
        <li><p>No harassment, bullying, threats, discriminatory language or unwanted contact, at events or online.</p></li>
        <li><p>No alcohol, cannabis or drugs at family events unless a chief has clearly set up an adults-only event.</p></li>
        <li><p>No selling, recruiting or pitching at events or to members.</p></li>
      </ul>
      <h2>Photos and privacy</h2>
      <ul>
        <li><p>Ask before photographing other people's kids, and never post another family's kids online without their parent's OK.</p></li>
        <li><p>Event albums show which families asked to keep their kids out of photos. Respect that: leave their kids out, or ask first. Any parent can take down a photo of their kid with one tap.</p></li>
        <li><p>Don't share other members' contact details or kids' information outside the club.</p></li>
      </ul>
      <h2>Show up, or say you can't</h2>
      <p>Spots are limited. If you can't make it, cancel your RSVP from your dashboard so another family can come.</p>
      <h2>Safety first</h2>
      <p>Follow the chief's instructions at events, follow park and beach rules, and call 911 in an emergency. If anything makes you uncomfortable, tell the chief or email us right away.</p>
      <h2>If someone breaks these rules</h2>
      <p>Report it to the event's chief or email us. We'll look into every report, keep it as private as we can, and may warn, suspend or remove members. Serious safety issues may be reported to the authorities.</p>
    </Page>
  )
}

export function Privacy() {
  return (
    <Page tag="Your data" title="Privacy Policy" intro="The short version: we collect only what we need to run meetups, we never sell your data, and you can delete your account at any time.">
      <h2>What we collect</h2>
      <ul>
        <li><p><strong>About you:</strong> first name, email, city or neighborhood, and optional answers like your favorite activity and how you heard about us.</p></li>
        <li><p><strong>About your kids:</strong> optional first name, and birth month and year so we can show ages. We collect this from you, the parent, not from children.</p></li>
        <li><p><strong>Your activity:</strong> events you RSVP to or host, who's coming with you, check-ins at events, waiver acceptance and photo preference, activities you save, messages you send to other members, and photos you add to event albums.</p></li>
        <li><p><strong>Site usage:</strong> pages viewed, the site that sent you here, and basic actions like opening the signup form. We use our own simple analytics, with no advertising trackers and no third-party cookies.</p></li>
      </ul>
      <h2>Who can see what</h2>
      <ul>
        <li><p><strong>Kids' names are never public.</strong> Signed-in members can see your profile: first name and last initial, tribe, kids' ages (never names), your "About" and the Saturdays you've joined. You can hide your profile in Dashboard → Profile.</p></li>
        <li><p>Whoever hosts an event you RSVP to, plus the club's organizers, can see your name, email and the kids you're bringing, so they can run the event safely.</p></li>
        <li><p><strong>Messages are private</strong> between you and the other member. Organizers only read a conversation if one of you reports it, to keep the club safe. Reports are private too: the member reported never sees who sent it.</p></li>
        <li><p>You can block any member. You then won't see each other on profiles or who's-going lists, and they can't message you.</p></li>
        <li><p><strong>Event photo albums are private</strong> to the families who went, members of that event's tribe, and organizers. Photos are never posted publicly from an album. Location data is removed from photos before upload. You can delete your own photos any time, and any parent can take down a photo of their kid right away.</p></li>
        <li><p>Club admins can see member details to run the club.</p></li>
      </ul>
      <h2>How we use it</h2>
      <p>To run your account, manage RSVPs, email you about events you signed up for and club news, keep events safe, and improve the site. We never sell or rent your information, and we don't use it for advertising.</p>
      <h2>Services we use</h2>
      <p>Your data is stored with Supabase (database and logins), the site is hosted by Netlify, and emails are sent through Resend. They process data on our behalf and don't use it for their own purposes. Maps, address lookup and directions are provided by Google Maps, and your use of those features is also covered by <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google's Privacy Policy</a>.</p>
      <h2>Your location</h2>
      <p>If you tap <strong>Near me</strong> on the Events page, your browser asks before sharing your location. It's used on your device to show distances and is never sent to us or saved. Event locations and meeting spots that hosts add are shown to members on maps.</p>
      <h2>Your choices</h2>
      <ul>
        <li><p>Edit your profile and kids any time from your dashboard.</p></li>
        <li><p>Delete your account from Dashboard → Profile. That permanently removes your profile, kids, RSVPs and saved activities.</p></li>
        <li><p>Turn off the weekly email, message emails and host alerts in Dashboard → Profile. You'll still get emails about events you RSVP to.</p></li>
        <li><p>Ask us for a copy of your data, or for anything else, by email.</p></li>
      </ul>
      <h2>Kids</h2>
      <p>Daddurday is for parents. Accounts are for adults 18 and over; children don't create accounts or use the site directly.</p>
      <h2>Security</h2>
      <p>Data is encrypted in transit, and access is limited by strict database rules. No system is perfect; if something goes wrong that affects you, we'll tell you promptly.</p>
      <h2>Changes</h2>
      <p>If we change this policy in a meaningful way, we'll email members before it takes effect.</p>
    </Page>
  )
}

export function Terms() {
  return (
    <Page tag="The fine print" title="Terms and Event Waiver" intro="By joining Daddurday Fun Club or RSVPing to an event, you agree to these terms. Please read the event waiver; it matters.">
      <h2>Membership</h2>
      <ul>
        <li><p>You must be 18 or older and give accurate information.</p></li>
        <li><p>You agree to follow the <Link to="/code-of-conduct">Code of Conduct</Link>. We may suspend or remove accounts that break it.</p></li>
        <li><p>Membership is free. If we ever offer paid events, prices and refund terms will be shown before you pay.</p></li>
        <li><p>Content you post (like a chief's event description or blog post) must be yours to share. You let us show it on the site and our social channels.</p></li>
      </ul>

      <h2 id="waiver">Event waiver, assumption of risk and release</h2>
      <p>Daddurday events are informal, volunteer-led meetups. They often happen outdoors and can involve hiking, beaches and water, camping, campfires, cooking, tools and sports.</p>
      <ul>
        <li><p><strong>Risks are real.</strong> I understand these activities carry risks of injury, illness, property damage and, rarely, death. I'm choosing to take part, and to bring my kids, and I accept those risks for myself and for them.</p></li>
        <li><p><strong>I supervise my kids.</strong> I'm the parent or legal guardian of every child I bring, or have their guardian's permission. I'll supervise them the entire time. Daddurday, its organizers and chiefs do not provide childcare or supervision.</p></li>
        <li><p><strong>Fit to participate.</strong> I'm responsible for deciding whether an activity is right for me and my kids, and for bringing what we need, including water, sun protection and any medication.</p></li>
        <li><p><strong>Release.</strong> To the fullest extent the law allows, I release and agree not to sue Daddurday Fun Club, its founder, admins, chiefs and volunteers for any injury, loss or damage arising from an event, except where caused by their gross negligence or willful misconduct.</p></li>
        <li><p><strong>Emergencies.</strong> If I can't be reached in an emergency, I authorize organizers to call emergency services for me or my kids.</p></li>
        <li><p><strong>Photos.</strong> If I check "photos OK" on an RSVP, Daddurday may use group photos from the event that include my kids on the site and social media, without names. If I don't, organizers will do their best to leave my kids out of shared photos.</p></li>
      </ul>
      <p>I accept this waiver each time I RSVP to an event.</p>

      <h2>Limits</h2>
      <p>The site is provided as is. We do our best to keep event details accurate, but plans change; always check the event page before you go. To the extent the law allows, our total liability for any claim related to the site is limited to $100.</p>
      <h2>Law</h2>
      <p>These terms are governed by the laws of California. If any part is found unenforceable, the rest still applies.</p>
      <h2>Changes</h2>
      <p>We may update these terms and will email members about meaningful changes. Continuing to use the site after that means you accept them.</p>
    </Page>
  )
}
