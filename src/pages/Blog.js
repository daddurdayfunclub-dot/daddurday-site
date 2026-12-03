// The Journal: stories, guides and Saturday recaps (formerly "the blog").
import { useState, useEffect, useMemo } from 'react'
import { Link, useParams, Navigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Share2, Check } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { track } from '../lib/track'
import { BLOG_POSTS } from '../data/seedData'
import { sanitizeHtml, looksLikeHtml, legacyTextToHtml } from '../lib/richText'
import markReverse from '../brand/mark-reverse.svg'

const fmtDate = d => d ? new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''
const bodyOf = post => sanitizeHtml(looksLikeHtml(post.content) ? post.content : legacyTextToHtml(post.content || ''))
function readMins(post) {
  const words = (post.content || '').replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length
  return Math.max(1, Math.round(words / 200))
}

export function JournalCover({ post, ratio = '16 / 10' }) {
  if (post.cover_url) return <img src={post.cover_url} alt="" loading="lazy" style={{ width: '100%', aspectRatio: ratio, objectFit: 'cover', display: 'block' }} />
  return (
    <div style={{ aspectRatio: ratio, background: 'var(--brand-navy)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 16 }}>
      <img src={markReverse} alt="" width="96" height="51" style={{ width: '28%', maxWidth: 120, height: 'auto' }} />
      {post.category && <div style={{ color: 'var(--brand-orange)', fontWeight: 700, fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase' }}>{post.category}</div>}
    </div>
  )
}

function Byline({ post, light }) {
  return (
    <div style={{ fontSize: 14, color: light ? 'rgba(246,241,232,0.8)' : 'var(--brand-slate)' }}>
      {[post.author_name, fmtDate(post.published_at), `${readMins(post)} min read`].filter(Boolean).join(' · ')}
    </div>
  )
}

function PostCard({ post }) {
  return (
    <Link to={`/journal/${post.slug}`} className="card" style={{ color: 'inherit', textDecoration: 'none', display: 'flex', flexDirection: 'column' }}>
      <JournalCover post={post} />
      <div style={{ padding: '18px 20px 22px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div className="eyebrow">{post.category}</div>
        <h3 className="display" style={{ fontSize: 24, lineHeight: 1.15, textTransform: 'none', letterSpacing: '-0.02em', margin: '8px 0 8px' }}>{post.title}</h3>
        {post.excerpt && <p style={{ fontSize: 15, color: 'var(--brand-slate)', marginBottom: 14, flex: 1 }}>{post.excerpt}</p>}
        <Byline post={post} />
      </div>
    </Link>
  )
}

function usePosts() {
  const [posts, setPosts] = useState(null)
  useEffect(() => {
    supabase.from('blog_posts').select('*').eq('published', true).order('published_at', { ascending: false })
      .then(({ data, error }) => setPosts(error ? BLOG_POSTS : (data || [])))
  }, [])
  return posts
}

const chip = active => ({
  minHeight: 44, padding: '0 14px', display: 'inline-flex', alignItems: 'center', borderRadius: 'var(--radius)', cursor: 'pointer',
  fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600,
  border: `1px solid ${active ? 'var(--brand-navy)' : 'var(--border-subtle)'}`,
  background: active ? 'var(--brand-navy)' : 'transparent', color: active ? 'var(--brand-sand)' : 'var(--brand-navy)'
})

export function BlogIndex() {
  const posts = usePosts()
  const [filter, setFilter] = useState('All')
  const categories = useMemo(() => ['All', ...new Set((posts || []).map(p => p.category).filter(Boolean))], [posts])
  const filtered = (posts || []).filter(p => filter === 'All' || p.category === filter)
  const [lead, ...rest] = filtered

  return (
    <div>
      <section className="section" style={{ paddingBottom: 24 }}>
        <div className="section-inner">
          <div className="eyebrow slash-eyebrow">Stories / guides / Saturdays</div>
          <h1 className="display" style={{ fontSize: 'var(--fs-h1)', lineHeight: 'var(--lh-h1)', margin: '12px 0 12px' }}>Journal.</h1>
          <p style={{ fontSize: 19, color: 'var(--brand-slate)', maxWidth: 600 }}>What dads in the club are building, cooking, riding and learning. Steal any idea you like.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-inner">
          {categories.length > 2 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 28 }} role="group" aria-label="Filter by topic">
              {categories.map(c => <button key={c} onClick={() => setFilter(c)} style={chip(filter === c)} aria-pressed={filter === c}>{c}</button>)}
            </div>
          )}
          {posts === null ? <div className="loading-center"><div className="spinner" /></div>
            : !lead ? <p style={{ color: 'var(--brand-slate)', padding: '32px 0', borderTop: '1px solid var(--border-subtle)' }}>No stories here yet.</p>
            : <>
              {/* Lead story */}
              <Link to={`/journal/${lead.slug}`} className="card journal-lead" style={{ color: 'inherit', textDecoration: 'none' }}>
                <JournalCover post={lead} ratio="4 / 3" />
                <div style={{ padding: 'clamp(20px,4vw,40px)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <div className="eyebrow">Latest · {lead.category}</div>
                  <h2 className="display" style={{ fontSize: 'clamp(30px,4vw,44px)', lineHeight: 1.05, textTransform: 'none', letterSpacing: '-0.02em', margin: '10px 0 12px' }}>{lead.title}</h2>
                  {lead.excerpt && <p style={{ fontSize: 17, color: 'var(--brand-slate)', marginBottom: 16 }}>{lead.excerpt}</p>}
                  <Byline post={lead} />
                  <div style={{ marginTop: 20, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--accent-text)' }}>Read the story <ArrowRight size={18} strokeWidth={2} /></div>
                </div>
              </Link>
              {rest.length > 0 && <div className="journal-grid" style={{ marginTop: 24 }}>{rest.map(p => <PostCard key={p.slug} post={p} />)}</div>}
            </>}
        </div>
      </section>
    </div>
  )
}

export function BlogPost() {
  const { slug } = useParams()
  const { user } = useAuth()
  const [post, setPost] = useState(undefined)
  const [related, setRelated] = useState([])
  const [shared, setShared] = useState(false)

  useEffect(() => {
    setPost(undefined)
    supabase.from('blog_posts').select('*').eq('slug', slug).maybeSingle().then(({ data }) => {
      const p = data || BLOG_POSTS.find(x => x.slug === slug) || null
      setPost(p)
      if (p) document.title = `${p.title} | Daddurday Journal`
    })
    supabase.from('blog_posts').select('*').eq('published', true).neq('slug', slug).order('published_at', { ascending: false }).limit(3)
      .then(({ data }) => setRelated(data || []))
  }, [slug])

  async function share() {
    const url = `${window.location.origin}/journal/${post.slug}`
    if (navigator.share) { try { await navigator.share({ title: post.title, url }); track('share', { journal: post.slug }) } catch {} return }
    try { await navigator.clipboard.writeText(url); setShared(true); track('share', { journal: post.slug }); setTimeout(() => setShared(false), 2500) } catch {}
  }

  if (post === undefined) return <div className="loading-center"><div className="spinner" /></div>
  if (!post) return (
    <div className="section"><div className="section-inner">
      <h1 className="section-title">Story not found.</h1>
      <Link to="/journal" className="btn btn-primary">Back to the Journal</Link>
    </div></div>
  )

  return (
    <article>
      <header className="section" style={{ paddingBottom: 32 }}>
        <div style={{ maxWidth: 760, margin: '0 auto', padding: '0 var(--page-gutter)' }}>
          <Link to="/journal" className="link-btn" style={{ display: 'flex', width: 'fit-content', alignItems: 'center', gap: 6, minHeight: 44, color: 'inherit' }}><ArrowLeft size={18} strokeWidth={2} /> Journal</Link>
          <div className="eyebrow slash-eyebrow" style={{ marginTop: 20 }}>{post.category}</div>
          <h1 className="display" style={{ fontSize: 'clamp(36px,6vw,60px)', lineHeight: 1.02, textTransform: 'none', letterSpacing: '-0.025em', margin: '12px 0 16px' }}>{post.title}</h1>
          {post.excerpt && <p style={{ fontSize: 20, color: 'var(--brand-slate)', marginBottom: 16 }}>{post.excerpt}</p>}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Byline post={post} />
            <button className="btn btn-secondary btn-sm" onClick={share}>{shared ? <><Check size={18} strokeWidth={2.5} /> Link copied</> : <><Share2 size={18} strokeWidth={2} /> Share</>}</button>
          </div>
        </div>
      </header>
      {post.cover_url && (
        <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 var(--page-gutter)' }}>
          <img src={post.cover_url} alt="" style={{ width: '100%', maxHeight: 560, objectFit: 'cover', display: 'block', borderRadius: 'var(--radius)' }} />
        </div>
      )}
      <div style={{ maxWidth: 760, margin: '0 auto', padding: 'clamp(32px,6vw,56px) var(--page-gutter)' }}>
        <div className="rich-content" dangerouslySetInnerHTML={{ __html: bodyOf(post) }} />
        {(post.author_name || post.author_bio) && (
          <div style={{ borderTop: '1px solid var(--border-subtle)', marginTop: 48, paddingTop: 24, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--surface-muted)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, flexShrink: 0 }}>
              {(post.author_name || 'D').split(' ').map(p => p[0]).join('').slice(0, 2)}
            </div>
            <div>
              <div className="eyebrow">Written by</div>
              <div style={{ fontWeight: 700, fontSize: 17, marginTop: 4 }}>{post.author_name}</div>
              {post.author_bio && <p style={{ fontSize: 15, color: 'var(--brand-slate)', marginTop: 4 }}>{post.author_bio}</p>}
            </div>
          </div>
        )}
      </div>

      {!user && (
        <section className="section section-dark">
          <div className="section-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
            <div>
              <div className="eyebrow eyebrow-dark">Make it your Saturday</div>
              <h2 className="section-title section-title-white" style={{ marginTop: 8, marginBottom: 0 }}>Find a meetup near you.</h2>
            </div>
            <Link to="/events" className="btn btn-primary">See events <ArrowRight size={18} strokeWidth={2} /></Link>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="section section-alt">
          <div className="section-inner">
            <div className="eyebrow">Keep reading</div>
            <h2 className="section-title" style={{ marginTop: 8, marginBottom: 24 }}>More from the Journal.</h2>
            <div className="journal-grid">{related.map(p => <PostCard key={p.slug} post={p} />)}</div>
          </div>
        </section>
      )}
    </article>
  )
}

// Old /blog links keep working.
export function BlogRedirect() {
  const { slug } = useParams()
  return <Navigate to={slug ? `/journal/${slug}` : '/journal'} replace />
}
