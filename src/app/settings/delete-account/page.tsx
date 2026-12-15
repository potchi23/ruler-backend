import { supabase } from '@/lib/supabase/client'

export default function DeleteAccountPage() {
  const handleDelete = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to delete your account? This action cannot be undone and will delete all your cycle data, logs, and settings.'
    )
    
    if (!confirmed) return

    const { error } = await supabase
      .from('account')
      .delete() // This would call the API route
      
    if (error) {
      alert('Error deleting account: ' + error.message)
    } else {
      window.location.href = '/'
    }
  }

  return (
    <div className="min-h-screen p-4">
      <h1 className="text-2xl font-bold mb-4">Delete Account</h1>
      <p className="text-sm text-red-600 mb-6">
        This action will permanently delete your account and all associated data including cycle tracking history, daily logs, symptoms, and preferences. This cannot be undone.
      </p>
      
      <button 
        onClick={handleDelete} 
        className="w-full bg-red-600 text-white py-3 px-4 rounded-md hover:opacity-90"
      >
        Delete Account
      </button>
      
      <p className="mt-4 text-sm text-muted-foreground">
        If you just want to stop using the app, you can simply log out.
      </p>
    </div>
  )
}