import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { BLOG_POSTS } from '../data/seedData'

const escapeHtml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function BlogIndex() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from('blog_posts').select('*').eq('published', true).order('published_at', { ascending: false })
      setPosts(data?.length ? data : BLOG_POSTS)
      setLoading(false)
    }
    load()
  }, [])

  const categories = ['All', ...new Set(posts.map(p => p.category))]
  const filtered = filter === 'All' ? posts : posts.filter(p => p.category === filter)

  return (
    <div>
      <section style={{background:'var(--navy)', padding:'clamp(48px,8vw,80px) 1.5rem clamp(56px,9vw,90px)'}}>
        <div style={{maxWidth:1080, margin:'0 auto'}}>
          <div className="section-tag section-tag-dark">Stories & Tips</div>
          <h1 className="bebas section-title section-title-white">The Dad Blog</h1>
          <p className="section-sub section-sub-white">Real stories from real dads doing epic things with their kids every Saturday.</p>
        </div>
      </section>
      <section className="section">
        <div className="section-inner">
          <div style={{display:'flex', gap:8, flexWrap:'wrap', marginBottom:28}}>
            {categories.map(cat => (
              <button key={cat} onClick={() => setFilter(cat)} className="btn btn-sm" style={{background: filter === cat ? 'var(--navy)' : '#fff', color: filter === cat ? 'var(--amber)' : 'var(--muted)', border:'1.5px solid', borderColor: filter === cat ? 'var(--navy)' : 'var(--border)'}}>{cat}</button>
            ))}
          </div>
          {loading ? <div className="loading-center"><div className="spinner" style={{borderTopColor:'var(--navy)'}}/></div> : (
            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:20}}>
              {filtered.map((post, i) => (
                <Link key={post.slug || i} to={`/blog/${post.slug}`} style={{textDecoration:'none'}} className="card">
                  <div style={{height:180, background:post.image_bg || '#FFF3DC', display:'flex', alignItems:'center', justifyContent:'center', fontSize:52}}>{post.image_emoji}</div>
                  <div style={{padding:20}}>
                    <div style={{fontSize:10, fontWeight:600, color:'var(--amber)', letterSpacing:1, marginBottom:8}}>{post.category?.toUpperCase()}</div>
                    <div style={{fontSize:16, fontWeight:600, color:'var(--navy)', marginBottom:8, lineHeight:1.4}}>{post.title}</div>
                    <div style={{fontSize:13, color:'var(--muted)', lineHeight:1.55, marginBottom:14}}>{post.excerpt}</div>
                    <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', paddingTop:12, borderTop:'1px solid #f5f5f5'}}>
                      <div><div style={{fontSize:13, fontWeight:600, color:'var(--navy)'}}>{post.author_name}</div></div>
                      <div style={{fontSize:12, color:'var(--amber)', fontWeight:600}}>Read →</div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export function BlogPost() {
  const { slug } = useParams()
  const [post, setPost] = useState(null)
  const [related, setRelated] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from('blog_posts').select('*').eq('slug', slug).single()
      const foundPost = data || BLOG_POSTS.find(p => p.slug === slug)
      setPost(foundPost)
      const { data: relatedData } = await supabase.from('blog_posts').select('*').eq('published', true).neq('slug', slug).limit(3)
      setRelated(relatedData?.length ? relatedData : BLOG_POSTS.filter(p => p.slug !== slug).slice(0, 3))
      setLoading(false)
    }
    load()
  }, [slug])

  if (loading) return <div className="loading-center"><div className="spinner" style={{borderTopColor:'var(--navy)'}}/></div>
  if (!post) return (
    <div style={{textAlign:'center', padding:'80px 20px'}}>
      <div style={{fontSize:48, marginBottom:16}}>📝</div><div style={{fontSize:20, fontWeight:600}}>Post not found</div>
      <Link to="/blog" className="btn btn-primary" style={{marginTop:20, display:'inline-flex'}}>← Back to Blog</Link>
    </div>
  )
  const paragraphs = post.content?.split('\n\n') || []
  return (
    <div>
      <div style={{background:post.image_bg || '#FFF3DC', padding:'clamp(48px,8vw,80px) 1.5rem', textAlign:'center'}}>
        <div style={{fontSize:64, marginBottom:20}}>{post.image_emoji}</div>
        <div style={{maxWidth:700, margin:'0 auto'}}>
          <span className="badge badge-amber" style={{marginBottom:14, display:'inline-block'}}>{post.category}</span>
          <h1 style={{fontFamily:"'DM Sans', sans-serif", fontSize:'clamp(22px,5vw,36px)', fontWeight:600, color:'var(--navy)', lineHeight:1.3, marginBottom:20}}>{post.title}</h1>
          <div style={{display:'flex', alignItems:'center', justifyContent:'center', gap:16, flexWrap:'wrap'}}>
            <div style={{display:'flex', alignItems:'center', gap:8}}>
              <div style={{width:36, height:36, background:'var(--navy)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--amber)', fontSize:16}}>👤</div>
              <div style={{fontSize:14, fontWeight:600, color:'var(--navy)', textAlign:'left'}}>{post.author_name}</div>
            </div>
          </div>
        </div>
      </div>
      <div style={{maxWidth:700, margin:'0 auto', padding:'clamp(32px,6vw,60px) 1.5rem'}}>
        <div style={{fontSize:16, lineHeight:1.85, color:'#333'}}>
          {paragraphs.map((para, i) => {
            if (para.startsWith('**') && para.endsWith('**')) return <h3 key={i} style={{fontSize:18, fontWeight:600, color:'var(--navy)', margin:'28px 0 12px'}}>{para.replace(/\*\*/g, '')}</h3>
            if (para.startsWith('- ')) {
              const items = para.split('\n').filter(l => l.startsWith('- '))
              return <ul key={i} style={{margin:'12px 0 16px', paddingLeft:20}}>{items.map((item, j) => <li key={j} style={{marginBottom:6, color:'#444'}}>{item.replace('- ', '')}</li>)}</ul>
            }
            return <p key={i} style={{marginBottom:18, color:'#444'}} dangerouslySetInnerHTML={{__html: escapeHtml(para).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}}/>
          })}
        </div>
        <div style={{background:'var(--gray)', borderRadius:14, padding:24, marginTop:40, display:'flex', gap:16, alignItems:'flex-start'}}>
          <div style={{width:48, height:48, background:'var(--navy)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--amber)', fontSize:22, flexShrink:0}}>👤</div>
          <div><div style={{fontSize:15, fontWeight:600, color:'var(--navy)', marginBottom:4}}>{post.author_name}</div><div style={{fontSize:13, color:'var(--muted)', lineHeight:1.5}}>{post.author_bio}</div></div>
        </div>
        <Link to="/blog" className="btn btn-secondary" style={{marginTop:32, display:'inline-flex'}}>← Back to Blog</Link>
      </div>
      {related.length > 0 && (
        <section className="section section-alt">
          <div className="section-inner">
            <div className="section-title" style={{marginBottom:24}}>More from the blog</div>
            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))', gap:16}}>
              {related.map((rpost, i) => (
                <Link key={rpost.slug || i} to={`/blog/${rpost.slug}`} style={{textDecoration:'none'}} className="card">
                  <div style={{height:120, background:rpost.image_bg || '#FFF3DC', display:'flex', alignItems:'center', justifyContent:'center', fontSize:40}}>{rpost.image_emoji}</div>
                  <div style={{padding:16}}>
                    <div style={{fontSize:10, fontWeight:600, color:'var(--amber)', letterSpacing:1, marginBottom:6}}>{rpost.category?.toUpperCase()}</div>
                    <div style={{fontSize:14, fontWeight:600, color:'var(--navy)', lineHeight:1.4}}>{rpost.title}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
