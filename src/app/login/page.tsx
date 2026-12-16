"use client"

import { supabase } from '@/lib/supabase/client'

export default function LoginPage() {
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)

  const handleGoogleSignIn = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
    })
    if (error) setError(error.message)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    })
    if (error) setError(error.message)
  }

  return (
    <div className="min-h-screen p-4 flex items-center justify-center">
      <div className="bg-white rounded-lg p-8 shadow-md max-w-md w-full">
        <h2 className="text-2xl font-bold mb-6">Welcome back</h2>
        
        {/* Google Sign In Button */}
        <button onClick={handleGoogleSignIn} className="w-full bg-indigo-600 text-white py-3 px-4 rounded-md mb-4 text-center">
          Continue with Google
        </button>
        
        {/* Email/Password Login */}
        {error && <p className="text-sm text-red-600 mb-4">{error}</p>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Email</label>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Password</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
          <button type="submit" className="w-full bg-indigo-600 text-white py-3 px-4 rounded-md hover:opacity-90">
            Sign in
          </button>
          <p className="text-xs text-muted-foreground mt-2">Don't have an account? <a href="/register">Sign up</a></p>
        </form>
      </div>
    </div>
  )
}