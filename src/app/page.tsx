import { supabase } from '../lib/supabase/client'
import { redirect } from 'next/navigation'

export default async function HomePage() {
  const { data: { session} } = await supabase.auth.getSession()

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <h1 className="text-3xl font-bold">Ruler</h1>
        <p className="text-lg text-muted-foreground">Track your cycle, understand your body</p>
        <div className="mt-6">
          <a href="/login" className="bg-indigo-600 text-white px-6 py-3 rounded-md hover:opacity-90">
            Get Started
          </a>
          <a href="/register" className="ml-4 bg-white text-indigo-600 px-6 py-3 rounded-md border border-indigo-600 hover:opacity-90">
            Create Account
          </a>
        </div>
      </div>
    )
  }

  // User is logged in, redirect to dashboard
  redirect('/dashboard')
}