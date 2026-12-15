import { supabase } from '@/lib/supabase/client'

export default function LoginPage() {
  return (
    <div className="min-h-screen p-4 flex items-center justify-center">
      <div className="bg-white rounded-lg p-8 shadow-md max-w-md w-full">
        <h2 className="text-2xl font-bold mb-6">Welcome back</h2>
        
        {/* Google Sign In Button */}
        <button 
          onClick={() => {
            supabase.auth.signInWithOAuth({
              provider: 'google',
            })
          }}
          className="w-full bg-indigo-600 text-white py-3 px-4 rounded-md mb-4 text-center">
          Continue with Google
        </button>
        
        {/* Email/Password Login */}
        <div className="mt-6">
          <h3 className="text-sm font-medium mb-2">Or log in with email</h3>
          <form 
            onSubmit={async (e: React.FormEvent) => {
              e.preventDefault()
              const form = e.target as HTMLFormElement
              const email = form.elements.namedItem('email') as HTMLInputElement
              const password = form.elements.namedItem('password') as HTMLInputElement
              
              const { error } = await supabase.auth.signInWithPassword({
                email: email.value,
                password: password.value,
              })
              
              if (error) {
                alert(error.message)
              }
            }}
          >
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Email</label>
              <input 
                type="email" 
                name="email" 
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Password</label>
              <input 
                type="password" 
                name="password" 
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
    </div>
  )
}