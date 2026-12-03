// src/lib/AuthContext.js
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from './supabase'
import { sortKids } from './kids'

const AuthContext = createContext({})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [member, setMember] = useState(null)
  const [kids, setKids] = useState([])
  const [loading, setLoading] = useState(true)
  const [recovering, setRecovering] = useState(false)

  const fetchMemberData = useCallback(async (authUser) => {
    try {
      let { data: memberData } = await supabase
        .from('members').select('*, tribe:tribes(id, slug, name)').eq('id', authUser.id).maybeSingle()

      // Profiles are created automatically by the database at signup.
      // Safety net for older accounts that never got one: create it now
      // from the details saved with the login.
      if (!memberData) {
        const meta = authUser.user_metadata || {}
        const { error } = await supabase.from('members').insert({
          id: authUser.id,
          email: authUser.email,
          first_name: meta.first_name || 'Dad',
          city: meta.city || 'Unknown',
          how_heard: meta.how_heard || null,
          favorite_activity: meta.favorite_activity || null
        })
        if (!error) {
          const { data: fresh } = await supabase.from('members').select('*, tribe:tribes(id, slug, name)').eq('id', authUser.id).maybeSingle()
          memberData = fresh
        }
      }
      setMember(memberData)

      const { data: kidsData } = await supabase.from('kids').select('*').eq('member_id', authUser.id)
      setKids(sortKids(kidsData || []))
    } catch (e) {
      console.error('Error fetching member data:', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchMemberData(session.user)
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // Arrived from a password-reset email: show the 'choose a new password' screen
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      setUser(session?.user ?? null)
      // Defer database calls out of the auth callback (avoids a supabase-js deadlock)
      if (session?.user) setTimeout(() => fetchMemberData(session.user), 0)
      else { setMember(null); setKids([]); setLoading(false) }
    })

    return () => subscription.unsubscribe()
  }, [fetchMemberData])

  async function signUp({ email, password, firstName, city, howHeard, favoriteActivity, kidsData, agreedTerms, tribe, waitlistCity, wantsToLead }) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        // Saved with the login; the database turns this into the profile + kids
        data: {
          first_name: firstName,
          city,
          how_heard: howHeard || null,
          favorite_activity: favoriteActivity || null,
          agreed_terms: !!agreedTerms,
          tribe_slug: tribe?.status === 'live' ? tribe.slug : null,
          waitlist_tribe: tribe && tribe.status !== 'live' ? tribe.slug : null,
          waitlist_city: waitlistCity || null,
          wants_to_lead: !!wantsToLead,
          kids: (kidsData || [])
            .filter(k => k.birthYear)
            .map(k => ({ name: k.name || '', birth_month: k.birthMonth || '', birth_year: k.birthYear }))
        }
      }
    })
    if (error) throw error
    // Supabase hides whether an email is already registered; this is its signal
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('An account with this email already exists. Log in, or use "Forgot your password?"')
    }
    return data
  }

  async function signIn({ email, password }) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  }

  async function signOut() {
    await supabase.auth.signOut()
    setUser(null); setMember(null); setKids([])
  }

  async function requestPasswordReset(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin
    })
    if (error) throw error
  }

  async function updatePassword(password) {
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw error
    setRecovering(false)
  }

  async function deleteAccount() {
    // Remove the photo files you added to event albums first (the rows go with the account)
    try {
      const { data: mine } = await supabase.from('event_photos').select('path, thumb_path').eq('uploader_id', user.id)
      const files = (mine || []).flatMap(p => [p.path, p.thumb_path])
      for (let i = 0; i < files.length; i += 100) await supabase.storage.from('event-photos').remove(files.slice(i, i + 100))
    } catch { /* never block deleting an account */ }
    const { error } = await supabase.rpc('delete_my_account')
    if (error) throw error
    await supabase.auth.signOut()
    setUser(null); setMember(null); setKids([])
  }

  async function refreshMemberData() {
    const { data: { session } } = await supabase.auth.getSession()
    if (session?.user) await fetchMemberData(session.user)
  }

  return (
    <AuthContext.Provider value={{ user, member, kids, loading, recovering, setRecovering, signUp, signIn, signOut, refreshMemberData, requestPasswordReset, updatePassword, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
