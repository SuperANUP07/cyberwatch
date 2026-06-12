'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import {
  LayoutDashboard, AlertTriangle, Shield, Globe, Map,
  Newspaper, Activity, Bug, PhoneOff, Plus,
  Settings, Users, LogOut, ChevronDown,
  Zap, Search, Bell
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface NavItem {
  href:    string
  label:   string
  icon:    React.ReactNode
  badge?:  number | string
  color?:  string
}

const mainNav: NavItem[] = [
  { href: '/dashboard',  label: 'Overview',        icon: <LayoutDashboard size={16} /> },
  { href: '/threats',    label: 'Threat Feed',      icon: <AlertTriangle size={16} />, badge: 47, color: 'text-red-400' },
  { href: '/cve',        label: 'CVE Tracker',      icon: <Bug size={16} /> },
  { href: '/india',      label: 'India Focus 🇮🇳',  icon: <Shield size={16} />, color: 'text-orange-400' },
  { href: '/map',        label: 'Attack Map',       icon: <Map size={16} /> },
]

const sourceNav: NavItem[] = [
  { href: '/news',   label: 'News Aggregator', icon: <Newspaper size={16} /> },
  { href: '/ioc',    label: 'IOC Explorer',    icon: <Activity size={16} /> },
  { href: '/scams',  label: 'Scam Reports',    icon: <PhoneOff size={16} /> },
]

const communityNav: NavItem[] = [
  { href: '/submit', label: 'Submit Report', icon: <Plus size={16} />, color: 'text-blue-400' },
]

export function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/')

  return (
    <aside className="w-[220px] min-w-[220px] flex flex-col bg-[#0f1525] border-r border-[#1e2d4a] overflow-y-auto">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-[18px] border-b border-[#1e2d4a]">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <Shield size={18} className="text-white" />
        </div>
        <div>
          <div className="text-[14px] font-bold text-[#e2e8f8] leading-tight tracking-tight font-cyber">
            CyberWatch
          </div>
          <div className="text-[10px] text-[#5a6a8a] uppercase tracking-[0.8px]">
            India · Global Intel
          </div>
        </div>
      </div>

      {/* Search shortcut */}
      <div className="px-3 py-3 border-b border-[#1e2d4a]">
        <button className="w-full flex items-center gap-2 bg-[#151d33] border border-[#1e2d4a] rounded-lg px-3 py-2 text-[12px] text-[#5a6a8a] hover:text-[#8896b3] hover:border-[#263556] transition-colors">
          <Search size={13} />
          <span>Search threats…</span>
          <span className="ml-auto text-[10px] bg-[#1a2440] px-1.5 py-0.5 rounded border border-[#263556]">⌘K</span>
        </button>
      </div>

      {/* Main Navigation */}
      <NavSection label="Intelligence">
        {mainNav.map((item) => (
          <NavLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
      </NavSection>

      <NavSection label="Sources">
        {sourceNav.map((item) => (
          <NavLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
      </NavSection>

      <NavSection label="Community">
        {communityNav.map((item) => (
          <NavLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
        {(session?.user as any)?.role === 'admin' && (
          <NavLink
            item={{ href: '/admin', label: 'Admin Panel', icon: <Users size={16} /> }}
            active={isActive('/admin')}
          />
        )}
      </NavSection>

      {/* Feed Status */}
      <div className="mx-3 mb-3 p-3 bg-[#151d33] border border-[#1e2d4a] rounded-lg">
        <div className="flex items-center gap-2 mb-2">
          <span className="live-indicator" />
          <span className="text-[11px] font-medium text-[#e2e8f8]">18 feeds live</span>
        </div>
        <div className="flex gap-1">
          {Array.from({ length: 18 }).map((_, i) => (
            <div
              key={i}
              className={cn(
                'w-1.5 h-4 rounded-sm',
                i < 16 ? 'bg-green-500/70' : 'bg-red-500/70'
              )}
            />
          ))}
        </div>
        <div className="text-[10px] text-[#5a6a8a] mt-1">1 offline · 1 rate limited</div>
      </div>

      {/* User Section */}
      <div className="mt-auto border-t border-[#1e2d4a] p-4">
        {session ? (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-[11px] font-semibold text-blue-400 flex-shrink-0">
              {(session.user?.name || 'U').slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[12px] font-medium text-[#e2e8f8] truncate">
                {(session.user as any)?.alias || 'Analyst'}
              </div>
              <div className="text-[10px] text-[#5a6a8a]">
                {(session.user as any)?.role || 'User'} · Verified
              </div>
            </div>
            <Link href="/auth/logout" className="text-[#5a6a8a] hover:text-[#e2e8f8] transition-colors">
              <LogOut size={14} />
            </Link>
          </div>
        ) : (
          <Link
            href="/auth/login"
            className="w-full flex items-center justify-center gap-2 btn-cyber-primary py-2 text-[12px]"
          >
            Sign In
          </Link>
        )}
      </div>
    </aside>
  )
}

function NavSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-3">
      <div className="text-[10px] text-[#5a6a8a] uppercase tracking-[0.8px] px-4 mb-1">
        {label}
      </div>
      {children}
    </div>
  )
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      className={cn(
        'flex items-center gap-2.5 px-4 py-2 text-[13px] transition-all border-l-2',
        active
          ? 'bg-[#151d33] text-blue-400 border-l-blue-500'
          : 'text-[#8896b3] hover:bg-[#151d33] hover:text-[#e2e8f8] border-l-transparent',
        item.color && !active && item.color
      )}
    >
      <span className={cn('flex-shrink-0', active ? 'text-blue-400' : '')}>
        {item.icon}
      </span>
      <span className="flex-1">{item.label}</span>
      {item.badge && (
        <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-semibold leading-none">
          {item.badge}
        </span>
      )}
    </Link>
  )
}
