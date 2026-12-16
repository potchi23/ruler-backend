"use client"

import React, { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'
import { dailyLogSchema } from '@/lib/validation/daily-log'

export default function DailyTrackingPage() {
  const [formData, setFormData] = React.useState({
    log_date: '',
    flow_intensity: undefined as 'light' | 'medium' | 'heavy' | 'very_heavy' | undefined,
    pain_level: undefined as number | undefined,
    mood: undefined as 'low' | 'medium' | 'high' | undefined,
    energy_level: undefined as 1 | 2 | 3 | 4 | 5 | undefined,
    notes: '' as string,
  })

  // Initialize date after mount (client-side only)
  useEffect(() => {
    setFormData(prev => ({ ...prev, log_date: new Date().toISOString().split('T')[0] }))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const validation = dailyLogSchema.safeParse(formData)
    
    if (!validation.success) {
      alert('Please fill in all required fields')
      return
    }

    const { error } = await supabase
      .from('daily_logs')
      .insert({
        user_id: (await supabase.auth.getSession()).data.session?.user.id,
        log_date: validation.data.log_date,
        flow_intensity: validation.data.flow_intensity,
        pain_level: validation.data.pain_level,
        mood: validation.data.mood,
        energy_level: validation.data.energy_level,
        notes: validation.data.notes,
      })

    if (error) {
      alert('Error saving daily log: ' + error.message)
    } else {
      alert('Daily log saved successfully!')
    }
  }

  return (
    <div className="min-h-screen p-4">
      <h1 className="text-2xl font-bold mb-4">Daily Tracking</h1>
      
      <form onSubmit={handleSubmit} className="max-w-2xl space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">Date</label>
          <input 
            type="date" 
            value={formData.log_date} 
            onChange={(e) => setFormData({ ...formData, log_date: e.target.value }) }
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-2">Flow Intensity</label>
          <select 
            value={formData.flow_intensity} 
            onChange={(e) => setFormData({ ...formData, flow_intensity: e.target.value as any }) }
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Select flow intensity</option>
            <option value="light">Light</option>
            <option value="medium">Medium</option>
            <option value="heavy">Heavy</option>
            <option value="very_heavy">Very Heavy</option>
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-2">Pain Level (0-10)</label>
          <input 
            type="number" 
            min={0} 
            max={10} 
            value={formData.pain_level !== undefined ? String(formData.pain_level) : ''} 
            onChange={(e) => setFormData({ ...formData, pain_level: Number(e.target.value) }) }
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-2">Mood</label>
          <select 
            value={formData.mood} 
            onChange={(e) => setFormData({ ...formData, mood: e.target.value as any }) }
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Select mood</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-2">Energy Level (1-5)</label>
          <select 
            value={formData.energy_level} 
            onChange={(e) => setFormData({ ...formData, energy_level: (Number(e.target.value) as 1 | 2 | 3 | 4 | 5) || undefined }) }
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Select energy level</option>
            <option value="1">1 - Very Low</option>
            <option value="2">2 - Low</option>
            <option value="3">3 - Moderate</option>
            <option value="4">4 - High</option>
            <option value="5">5 - Very High</option>
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-2">Notes</label>
          <textarea 
            value={formData.notes} 
            onChange={(e) => setFormData({ ...formData, notes: e.target.value }) }
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 h-20 resize-y"
            rows={3}
            placeholder="Any symptoms or observations..."
          ></textarea>
        </div>
        
        <button type="submit" className="w-full bg-indigo-600 text-white py-3 px-4 rounded-md hover:opacity-90">
          Save Daily Log
        </button>
      </form>
    </div>
  )
}