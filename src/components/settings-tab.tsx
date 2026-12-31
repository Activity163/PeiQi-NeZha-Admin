import { useAuth } from "@/hooks/useAuth"
import { cn } from "@/lib/utils"
import { Fragment, useEffect, useRef } from "react"
import { useTranslation } from "react-i18next"
import { NavLink, useLocation } from "react-router-dom"

interface SettingsPage {
    to: string
    label: string
}

// The lean panel keeps four settings pages as links on one row, grouped by
// topic; the row scrolls on narrow screens. Members have no settings pages.
export const SettingsTab = ({ className }: { className?: string }) => {
    const { t } = useTranslation()
    const { profile } = useAuth()
    const { pathname } = useLocation()
    const navRef = useRef<HTMLElement>(null)

    const isAdmin = profile?.role === 0
    const groups: SettingsPage[][] = isAdmin
        ? [
              [
                  { to: "/dashboard/settings", label: t("Settings") },
                  { to: "/dashboard/settings/database", label: t("Database.Tab") },
              ],
              [
                  { to: "/dashboard/settings/online-user", label: t("OnlineUser") },
                  { to: "/dashboard/settings/waf", label: t("WAF") },
              ],
          ]
        : []

    // On a narrow screen the current page may sit beyond the visible part.
    useEffect(() => {
        const current = navRef.current?.querySelector<HTMLElement>('[aria-current="page"]')
        current?.scrollIntoView?.({ block: "nearest", inline: "nearest" })
    }, [pathname])

    return (
        <nav
            ref={navRef}
            aria-label={t("Settings")}
            className={cn("mb-4 overflow-x-auto border-b [scrollbar-width:thin]", className)}
        >
            <div className="flex min-w-max items-center">
                {groups.map((pages, index) => (
                    <Fragment key={pages[0].to}>
                        {index > 0 && <span aria-hidden className="mx-2 h-4 w-px bg-border" />}
                        <div role="group" className="flex items-center">
                            {pages.map((page) => (
                                <NavLink
                                    key={page.to}
                                    to={page.to}
                                    end
                                    className={({ isActive }) =>
                                        cn(
                                            "-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
                                            isActive
                                                ? "border-primary text-foreground"
                                                : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
                                        )
                                    }
                                >
                                    {page.label}
                                </NavLink>
                            ))}
                        </div>
                    </Fragment>
                ))}
            </div>
        </nav>
    )
}
