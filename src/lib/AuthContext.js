// src/lib/AuthContext.js
import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

const AuthContext = createContext({})
const PENDING_KEY = 'daddurday_pending_profile'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [member, setMember] = useState(null)
  const [kids, setKids] = useState([])
  const [loading, setLoading] = useState(true)
  const [recovering, setRecovering] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchMemberData(session.user.id, session.user.email)
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // Arrived from a password-reset email: show the 'choose a new password' screen
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      setUser(session?.user ?? null)
      if (session?.user) fetchMemberData(session.user.id, session.user.email)
      else { setMember(null); setKids([]); setLoading(false) }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function fetchMemberData(userId, userEmail) {
    try {
      let { data: memberData } = await supabase
        .from('members').select('*').eq('id', userId).single()

      // If no profile exists yet, this is likely their first login after
      // confirming their email. Check if we saved their signup info locally
      // and create the profile now that they have an active session.
      if (!memberData) {
        const pendingRaw = localStorage.getItem(PENDING_KEY)
        if (pendingRaw) {
          const pending = JSON.parse(pendingRaw)
          if (pending.email === userEmail) {
            const { error: insertErr } = await supabase.from('members').insert({
              id: userId,
              email: userEmail,
              first_name: pending.firstName,
              city: pending.city,
              how_heard: pending.howHeard,
              favorite_activity: pending.favoriteActivity
            })
            if (!insertErr) {
              const kidsToInsert = (pending.kidsData || [])
                .filter(k => k.age)
                .map(k => ({ member_id: userId, name: k.name || null, age: parseInt(k.age) }))
              if (kidsToInsert.length > 0) {
                await supabase.from('kids').insert(kidsToInsert)
              }
              localStorage.removeItem(PENDING_KEY)
              const { data: freshMember } = await supabase
                .from('members').select('*').eq('id', userId).single()
              memberData = freshMember
            }
          }
        }
      }

      setMember(memberData)

      const { data: kidsData } = await supabase
        .from('kids').select('*').eq('member_id', userId).order('age')
      setKids(kidsData || [])
    } catch (e) {
      console.error('Error fetching member data:', e)
    } finally {
      setLoading(false)
    }
  }

  async function signUp({ email, password, firstName, city, howHeard, favoriteActivity, kidsData }) {
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) throw error

    // Save their profile info locally in the browser for now.
    // If email confirmation is required, there's no session yet, so we
    // can't write to the database until they confirm and log in.
    localStorage.setItem(PENDING_KEY, JSON.stringify({
      email, firstName, city, howHeard, favoriteActivity, kidsData
    }))

    // If Supabase gave us an active session right away (confirmation off,
    // or already confirmed), save the profile immediately.
    if (data.session) {
      await fetchMemberData(data.user.id, email)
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

  async function refreshMemberData() {
    if (user) await fetchMemberData(user.id, user.email)
  }

  return (
    <AuthContext.Provider value={{ user, member, kids, loading, recovering, setRecovering, signUp, signIn, signOut, refreshMemberData, requestPasswordReset, updatePassword }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
