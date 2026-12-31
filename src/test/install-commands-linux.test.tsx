import {
    InstallCommandsButton,
    LINUX_AMD64_RELEASE_HINT,
    generateLinuxInstallCommand,
} from "@/components/install-commands"
import type { ModelProfile, ModelSetting } from "@/types"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

const mocks = vi.hoisted(() => ({
    copy: vi.fn(async (_text: string) => {}),
}))

vi.mock("@/lib/utils", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/lib/utils")>()
    return { ...actual, copyToClipboard: mocks.copy }
})
vi.mock("@/hooks/useAuth", () => ({
    useAuth: () => ({ profile: { agent_secret: "s3cret" } as Partial<ModelProfile> }),
}))
vi.mock("@/hooks/useSetting", () => ({
    default: () => ({
        data: { config: { install_host: "panel.example.com:8443", tls: true } },
    }),
}))

const settings = { install_host: "panel.example.com:8443", tls: true } as ModelSetting
const profile = { agent_secret: "s3cret" } as ModelProfile
const UUID = "11111111-2222-4333-8444-555555555555"
const INSTALL_URL =
    "https://raw.githubusercontent.com/Activity163/PeiQi-NeZha-Agent/main/script/install.sh"

beforeEach(() => {
    mocks.copy.mockClear()
})

afterEach(cleanup)

test("the only generated command is the Linux amd64 installer with auto-update and NAT disabled", () => {
    const command = generateLinuxInstallCommand(settings, profile, UUID)
    expect(command).toBe(
        `curl -L ${INSTALL_URL} -o agent.sh && chmod +x agent.sh && env ` +
            `NZ_SERVER=panel.example.com:8443 NZ_TLS=true NZ_CLIENT_SECRET=s3cret ` +
            `NZ_DISABLE_AUTO_UPDATE=true NZ_DISABLE_NAT=true NZ_UUID=${UUID} ./agent.sh`,
    )
    expect(command).not.toContain("install.ps1")
    expect(command).not.toMatch(/macOS|Windows|arm64|mips/i)
    // The install script always comes from the fork, never upstream nezhahq/scripts.
    expect(command).toContain(INSTALL_URL)
    expect(command).not.toContain("nezhahq/scripts")
})

test("the install command omits NZ_UUID when no server UUID is given and keeps TLS false explicit", () => {
    const command = generateLinuxInstallCommand(
        { install_host: "panel.example.com", tls: false } as ModelSetting,
        profile,
    )
    expect(command).toBe(
        `curl -L ${INSTALL_URL} -o agent.sh && chmod +x agent.sh && env ` +
            `NZ_SERVER=panel.example.com NZ_TLS=false NZ_CLIENT_SECRET=s3cret ` +
            `NZ_DISABLE_AUTO_UPDATE=true NZ_DISABLE_NAT=true ./agent.sh`,
    )
    expect(command).not.toContain("NZ_UUID")
})

test("the header button copies the Linux command directly and shows the Release platform hint", async () => {
    render(<InstallCommandsButton />)
    expect(screen.queryByText("macOS")).toBeNull()
    expect(screen.queryByText("Windows")).toBeNull()
    expect(screen.queryByRole("menu")).toBeNull()
    expect(screen.getByText(LINUX_AMD64_RELEASE_HINT)).toBeTruthy()
    fireEvent.click(screen.getByRole("button"))
    await waitFor(() => expect(mocks.copy).toHaveBeenCalledTimes(1))
    const copied = mocks.copy.mock.calls[0][0]
    expect(copied).toContain(INSTALL_URL)
    expect(copied).toContain("NZ_DISABLE_AUTO_UPDATE=true")
    expect(copied).toContain("NZ_DISABLE_NAT=true")
    expect(copied).not.toContain("NZ_UUID=")
})

test("the row action copies the Linux command for that server and has no OS submenu", async () => {
    render(<InstallCommandsButton uuid={UUID} menuItem />)
    const item = screen.getByRole("button")
    expect(item.getAttribute("title")).toContain(LINUX_AMD64_RELEASE_HINT)
    expect(screen.queryByText("macOS")).toBeNull()
    expect(screen.queryByText("Windows")).toBeNull()
    fireEvent.click(item)
    await waitFor(() => expect(mocks.copy).toHaveBeenCalledTimes(1))
    const copied = mocks.copy.mock.calls[0][0]
    expect(copied).toContain(INSTALL_URL)
    expect(copied).toContain(`NZ_UUID=${UUID}`)
})