'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const BASE_TABS = [
  { href: '/dashboard', label: 'Today', icon: '●' },
  { href: '/calendar', label: 'Calendar', icon: '▦' },
  { href: '/daily-tracking', label: 'Log', icon: '✚' },
  { href: '/statistics', label: 'Insights', icon: '◔' },
]

export default function TabBar() {
  const pathname = usePathname() ?? ''
  const onSettings = pathname.startsWith('/settings')

  // The fifth slot shows "Me" on the settings screen and "Chat" everywhere else.
  const tabs = [
    ...BASE_TABS,
    onSettings
      ? { href: '/settings', label: 'Me', icon: '☺' }
      : { href: '/chat', label: 'Chat', icon: '💬' },
  ]

  return (
    <nav className="tabs" aria-label="Primary">
      {tabs.map((tab) => {
        const active =
          pathname === tab.href ||
          pathname.startsWith(`${tab.href}/`) ||
          (tab.href === '/dashboard' && pathname === '/')
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`tab${active ? ' on' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            <b aria-hidden="true">{tab.icon}</b>
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
