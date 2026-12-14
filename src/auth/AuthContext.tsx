import { User, UserManager, WebStorageStateStore } from 'oidc-client-ts'
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { setTokenProvider } from '../api/client'
import { config } from '../config'

const userManager = new UserManager({
  authority: `${config.keycloakUrl}/realms/${config.realm}`,
  client_id: config.clientId,
  redirect_uri: `${window.location.origin}/callback`,
  post_logout_redirect_uri: window.location.origin,
  response_type: 'code', // Authorization Code + PKCE (oidc-client-ts always uses PKCE)
  scope: 'openid profile email',
  automaticSilentRenew: true, // silently renews the 5-minute access token with the refresh token
  userStore: new WebStorageStateStore({ store: window.sessionStorage }),
})

interface TokenClaims {
  sub?: string
  realm_access?: { roles?: string[] }
}

function decodeClaims(accessToken: string): TokenClaims {
  try {
    const payload = accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      atob(payload)
        .split('')
        .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    )
    return JSON.parse(json) as TokenClaims
  } catch {
    return {}
  }
}

interface AuthState {
  loading: boolean
  user: User | null
  sub: string | undefined
  roles: string[]
  isAuthenticated: boolean
  isClan: boolean
  isAdmin: boolean
  login: (returnTo?: string) => Promise<void>
  register: () => Promise<void>
  logout: () => Promise<void>
  /** Fetches a fresh token, e.g. to pick up the `clan` role right after approval. */
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

let currentUser: User | null = null
setTokenProvider(() => (currentUser && !currentUser.expired ? currentUser.access_token : undefined))

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const setUser = useCallback((next: User | null) => {
    currentUser = next
    setUserState(next)
  }, [])

  useEffect(() => {
    let cancelled = false
    async function init() {
      try {
        if (window.location.pathname === '/callback') {
          const signedIn = await userManager.signinRedirectCallback()
          const returnTo = (signedIn.state as { returnTo?: string } | undefined)?.returnTo ?? '/'
          window.history.replaceState({}, '', returnTo)
          window.dispatchEvent(new PopStateEvent('popstate'))
          if (!cancelled) setUser(signedIn)
        } else {
          let existing = await userManager.getUser()
          if (existing?.expired) {
            existing = await userManager.signinSilent().catch(() => null)
            if (!existing) await userManager.removeUser()
          }
          if (!cancelled) setUser(existing)
        }
      } catch (error) {
        console.error('Prijava ni uspela', error)
        await userManager.removeUser()
        if (window.location.pathname === '/callback') window.history.replaceState({}, '', '/')
        if (!cancelled) setUser(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void init()

    const onLoaded = (loaded: User) => setUser(loaded)
    const onUnloaded = () => setUser(null)
    const onExpired = () => {
      userManager.signinSilent().catch(() => userManager.removeUser())
    }
    userManager.events.addUserLoaded(onLoaded)
    userManager.events.addUserUnloaded(onUnloaded)
    userManager.events.addAccessTokenExpired(onExpired)
    return () => {
      cancelled = true
      userManager.events.removeUserLoaded(onLoaded)
      userManager.events.removeUserUnloaded(onUnloaded)
      userManager.events.removeAccessTokenExpired(onExpired)
    }
  }, [setUser])

  const value = useMemo<AuthState>(() => {
    const claims = user ? decodeClaims(user.access_token) : {}
    const roles = claims.realm_access?.roles ?? []
    return {
      loading,
      user,
      sub: claims.sub ?? user?.profile.sub,
      roles,
      isAuthenticated: !!user,
      isClan: roles.includes('clan'),
      isAdmin: roles.includes('admin'),
      login: (returnTo?: string) =>
        userManager.signinRedirect({
          state: { returnTo: returnTo ?? window.location.pathname + window.location.search },
        }),
      register: () => userManager.signinRedirect({ prompt: 'create', state: { returnTo: '/profil' } }),
      logout: () => userManager.signoutRedirect(),
      refresh: async () => {
        const renewed = await userManager.signinSilent()
        setUser(renewed)
      },
    }
  }, [user, loading, setUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
