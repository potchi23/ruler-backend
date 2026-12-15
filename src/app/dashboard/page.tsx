import { supabase } from '@/lib/supabase/client'

export default async function Dashboard() {
  // Get the current user session
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) {
    return <p className="p-4">Please <a href="/login">log in</a> to view the dashboard.</p>
  }

  // Fetch user's cycles
  const { data: cycles, error } = await supabase
    .from('cycles')
    .select('*')
    .order('start_date', { ascending: false })
    .limit(5)

  if (error) {
    return <p className="p-4">Error loading cycles: {error.message}</p>
  }

  return (
    <div className="min-h-screen p-4">
      <h1 className="text-2xl font-bold mb-4">Dashboard</h1>
      
      {session.user.id ? (
        <div className="space-y-4">
          <h2 className="text-xl font-medium">Welcome, {session.user.user_metadata.display_name || 'User'}</h2>
          
          {cycles && cycles.length > 0 ? (
            <div>
              <p className="text-sm text-muted-foreground">Recent cycles:</p>
              <ul className="list-disc pl-5">
                {cycles.map((cycle: any) => (
                  <li key={cycle.id}>
                    {cycle.start_date ? new Date(cycle.start_date).toLocaleDateString() : 'Unknown start'}
                    {cycle.end_date ? ' - ' + new Date(cycle.end_date).toLocaleDateString() : ''}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No cycles recorded yet. Start by <a href="/daily-tracking">recording your first period.</a></p>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Loading user information...</p>
      )}
    </div>
  )
}