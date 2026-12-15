import { supabase } from '@/lib/supabase/client'

export default function RegisterPage() {
  return (
    <div className="min-h-screen p-4 flex items-center justify-center">
      <div className="bg-white rounded-lg p-8 shadow-md max-w-md w-full">
        <h2 className="text-2xl font-bold mb-6">Create account</h2>
        
        {/* Google Sign Up Button */}
        <button 
          onClick={() => {
            supabase.auth.signUp({
              email: '',
              password: '',
              options: {
                emailRedirectTo: '/login',
              },
            })
          }}
          className="w-full bg-indigo-600 text-white py-3 px-4 rounded-md mb-4 text-center">
          Continue with Google
        </button>
        
        {/* Email Sign Up Form */}
        <form 
          onSubmit={async (e: React.FormEvent) => {
            e.preventDefault()
            const form = e.target as HTMLFormElement
            const email = form.elements.namedItem('email') as HTMLInputElement
            const password = form.elements.namedItem('password') as HTMLInputElement
            const displayName = form.elements.namedItem('displayName') as HTMLInputElement
            
            const { error } = await supabase.auth.signUp({
              email: email.value,
              password: password.value,
              options: {
                data: {
                  display_name: displayName?.value,
                },
                emailRedirectTo: '/login',
              },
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
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Password</label>
            <input 
              type="password" 
              name="password" 
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
          <div className="mb-6">
            <label className="block text-sm font-medium mb-1">Display name (optional)</label>
            <input 
              type="text" 
              name="displayName" 
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button type="submit" className="w-full bg-indigo-600 text-white py-3 px-4 rounded-md hover:opacity-90">
            Sign up
          </button>
          <p className="text-xs text-muted-foreground mt-2">Already have an account? <a href="/login">Sign in</a></p>
        </form>
      </div>
    </div>
  )
}