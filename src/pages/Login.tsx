
import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

type LoginProps = {
  onLogin: () => void
}

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    setError('')

    const { data, error: loginError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      })

    if (loginError) {
      setError(loginError.message)
      setLoading(false)
      return
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, role')
      .eq('id', data.user.id)
      .single()

    if (profileError || !profile) {
      await supabase.auth.signOut()
      setError('Your CRM profile was not found. Please contact the administrator.')
      setLoading(false)
      return
    }

    setLoading(false)
    onLogin()
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <img
          className="login-logo"
          src="https://res.cloudinary.com/folpmq9g/image/upload/v1796135045/MATIG_CRM_Modern_Brand_Logo.png"
          alt="MATIG Technologix"
        />

        <h1>Welcome Back</h1>
        <p className="login-description">
          Sign in to access your MATIG CRM workspace.
        </p>

        <form onSubmit={handleLogin} className="login-form">
          <label htmlFor="login-email">Email Address</label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email"
            autoComplete="username"
            required
          />

          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
          />

          {error && <p className="login-error" role="alert">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="login-footer">MATIG TECHNOLOGIX · CRM</p>
      </section>
    </main>
  )
}
