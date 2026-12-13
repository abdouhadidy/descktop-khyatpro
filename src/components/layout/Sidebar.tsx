'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Monitor,
  ClipboardList,
  Settings,
  LogOut,
  Users,
  Scissors,
  CreditCard,
  ShieldAlert,
  Package,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { usePro } from '@/components/providers/ProProvider'
import { isBrowserOnline } from '@/lib/db'

const baseNavItems = [
  { href: '/dashboard', label: 'الرئيسية', icon: LayoutDashboard },
  { href: '/dashboard/caisse', label: 'نقطة البيع', icon: Monitor },
  { href: '/dashboard/orders', label: 'الطلبات', icon: ClipboardList },
  { href: '/dashboard/customers', label: 'الزبناء', icon: Users },
  { href: '/dashboard/services', label: 'الخدمات', icon: Scissors },
  { href: '/dashboard/stock', label: 'المخزون', icon: Package },
  { href: '/dashboard/subscription', label: 'الاشتراك', icon: CreditCard },
  { href: '/dashboard/settings', label: 'الإعدادات', icon: Settings },
]

export default function Sidebar() {
  const pathname = usePathname()
  const supabase = createClient()
  const { sidebarOpen, setSidebarOpen } = usePro()
  const [navItems, setNavItems] = useState(baseNavItems)

  const isCaissePage = pathname === '/dashboard/caisse'

  useEffect(() => {
    const checkSuperAdmin = async () => {
      if (!isBrowserOnline()) return
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (user && user.email === process.env.NEXT_PUBLIC_ADMIN_EMAIL) {
          setNavItems([
            ...baseNavItems,
            {
              href: '/dashboard/admin-control',
              label: 'الإدارة',
              icon: ShieldAlert,
            },
          ])
        }
      } catch (err) {
        // انقطاع الشبكة: نبقى على القائمة الأساسية بدون تعطيل الواجهة
        console.warn('Super admin check failed:', err)
      }
    }
    checkSuperAdmin()
  }, [supabase])

  useEffect(() => {
    setSidebarOpen(false)
  }, [pathname, setSidebarOpen])

  if (isCaissePage) return null

  return (
    <>
      {/* خلفية معتمة فالموبايل */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`${
          sidebarOpen ? 'flex' : 'hidden'
        } lg:flex flex-col h-screen fixed right-0 top-0 bottom-0 z-[90] w-64 bg-[#090D0B] border-l border-amber-500/20 shadow-2xl`}
        dir="rtl"
      >
        <div className="relative z-10 flex flex-col h-full">
          {/* Header / Brand */}
          <div className="flex items-center justify-between px-4 py-4 border-b border-emerald-950/70">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-amber-400 to-emerald-600 flex items-center justify-center text-white font-black text-lg shadow-lg shadow-amber-500/25">
                خ
              </div>
              <div className="min-w-0">
                <h1 className="font-bold text-white text-sm leading-none truncate">
                  Khayat<span className="text-amber-400">Pro</span>
                </h1>
                <p className="text-[10px] text-slate-400 mt-1 font-medium truncate">
                  النظام الأول للخياطة المغربية
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="إغلاق القائمة"
            >
              <X size={18} />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto no-scrollbar">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${
                    isActive
                      ? 'bg-amber-500/15 text-white border border-amber-500/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <div
                    className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                      isActive
                        ? 'bg-gradient-to-br from-amber-400 to-emerald-600 text-white shadow-md'
                        : 'bg-[#101714] text-slate-300'
                    }`}
                  >
                    <Icon size={17} strokeWidth={isActive ? 2.2 : 1.8} />
                  </div>

                  <span className="text-xs sm:text-[13px] font-semibold truncate">
                    {item.label}
                  </span>
                </Link>
              )
            })}
          </nav>

          {/* Logout */}
          <div className="px-3 py-3 border-t border-emerald-950/70">
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-xs sm:text-[13px] font-semibold text-rose-400 hover:bg-rose-500/10 transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center">
                  <LogOut size={17} strokeWidth={1.8} />
                </div>
                <span className="truncate">تسجيل الخروج</span>
              </button>
            </form>
          </div>
        </div>
      </aside>
    </>
  )
}
