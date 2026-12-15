import { supabase } from '@/lib/supabase/client'

export default function SettingsPage() {
  return (
    <div className="min-h-screen p-4">
      <h1 className="text-2xl font-bold mb-4">Settings</h1>
      <p className="text-sm text-muted-foreground">Settings page coming soon</p>
      
      <div className="mt-6">
        <h2 className="text-xl font-medium mb-4">Profile</h2>
        <p className="text-sm text-muted-foreground">Profile management coming soon</p>
      </div>
      
      <div className="mt-6">
        <h2 className="text-xl font-medium mb-4">Cycle Preferences</h2>
        <p className="text-sm text-muted-foreground">Cycle preferences coming soon</p>
      </div>
      
      <div className="mt-6">
        <h2 className="text-xl font-medium mb-4">Notifications</h2>
        <p className="text-sm text-muted-foreground">Notification preferences coming soon</p>
      </div>
    </div>
  )
}