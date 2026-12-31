import { SettingsTab } from "@/components/settings-tab"
import { cleanup, render, screen, within } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { afterEach, expect, test, vi } from "vitest"

const mocks = vi.hoisted(() => ({ auth: { profile: { role: 0 } as { role: number } } }))

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => mocks.auth }))
vi.mock("react-i18next", () => ({
    useTranslation: () => ({ t: (key: string) => key }),
    initReactI18next: { type: "3rdParty", init: () => undefined },
}))

afterEach(cleanup)

function renderNav(path = "/dashboard/settings") {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <SettingsTab />
        </MemoryRouter>,
    )
}

const RETAINED_SETTINGS_LINKS: string[][] = [
    ["/dashboard/settings", "/dashboard/settings/database"],
    ["/dashboard/settings/online-user", "/dashboard/settings/waf"],
]

test("admins get the four retained settings pages as links in two groups on one scrollable row", () => {
    mocks.auth = { profile: { role: 0 } }
    renderNav()
    const nav = screen.getByRole("navigation", { name: "Settings" })
    const groups = within(nav).getAllByRole("group")
    expect(
        groups.map((g) =>
            within(g)
                .getAllByRole("link")
                .map((a) => [a.getAttribute("href"), a.textContent]),
        ),
    ).toEqual([
        [
            ["/dashboard/settings", "Settings"],
            ["/dashboard/settings/database", "Database.Tab"],
        ],
        [
            ["/dashboard/settings/online-user", "OnlineUser"],
            ["/dashboard/settings/waf", "WAF"],
        ],
    ])
    expect(
        groups.flatMap((g) => within(g).getAllByRole("link").map((a) => a.getAttribute("href"))),
    ).toEqual(RETAINED_SETTINGS_LINKS.flat())
    // One divider between the two groups, none inside them.
    expect(nav.querySelectorAll('span[aria-hidden="true"]')).toHaveLength(1)
    // Labels stay on one line and the row scrolls instead of squeezing them.
    expect(nav.className).toContain("overflow-x-auto")
    for (const link of within(nav).getAllByRole("link")) {
        expect(link.className).toContain("whitespace-nowrap")
    }
})

test.each([
    ["/dashboard/settings", "/dashboard/settings"],
    ["/dashboard/settings/database", "/dashboard/settings/database"],
    ["/dashboard/settings/online-user", "/dashboard/settings/online-user"],
    ["/dashboard/settings/waf", "/dashboard/settings/waf"],
])("only the current page is marked at %s (the settings root does not match its children)", (path, expected) => {
    mocks.auth = { profile: { role: 0 } }
    renderNav(path)
    const current = screen
        .getAllByRole("link")
        .filter((a) => a.getAttribute("aria-current") === "page")
    expect(current.map((a) => a.getAttribute("href"))).toEqual([expected])
    if (expected !== "/dashboard/settings") {
        const root = screen.getByRole("link", { name: "Settings" })
        expect(root.getAttribute("aria-current")).toBeNull()
    }
})

test("members have no settings pages, links or group dividers", () => {
    mocks.auth = { profile: { role: 1 } }
    renderNav("/dashboard/settings")
    const nav = screen.getByRole("navigation", { name: "Settings" })
    expect(within(nav).queryAllByRole("group")).toHaveLength(0)
    expect(within(nav).queryAllByRole("link")).toHaveLength(0)
    expect(nav.querySelector("a")).toBeNull()
    expect(nav.querySelectorAll("span")).toHaveLength(0)
})