import { Button, ButtonProps } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"
import useSettings from "@/hooks/useSetting"
import { copyToClipboard } from "@/lib/utils"
import { ModelProfile, ModelSetting } from "@/types"
import i18next from "i18next"
import { Check, Copy, Download } from "lucide-react"
import { forwardRef, useState } from "react"
import { toast } from "sonner"

// Cloud releases of the agent only ship a linux/amd64 zip. Keep the install
// command aligned with that: no Windows/macOS scripts, no other architectures.
export const LINUX_AMD64_RELEASE_HINT = "云端 Release 仅提供 linux/amd64 预编译包"

const AGENT_INSTALL_SCRIPT =
    "https://raw.githubusercontent.com/Activity163/PeiQi-NeZha-Agent/main/script/install.sh"

export function generateLinuxInstallCommand(
    { install_host, tls }: ModelSetting,
    { agent_secret }: ModelProfile,
    uuid?: string,
): string {
    if (!install_host) throw new Error(i18next.t("Results.InstallHostRequired"))

    if (!agent_secret) throw new Error(i18next.t("Results.AgentSecretRequired"))

    const envParts = [
        `NZ_SERVER=${install_host}`,
        `NZ_TLS=${tls || false}`,
        `NZ_CLIENT_SECRET=${agent_secret}`,
        `NZ_DISABLE_AUTO_UPDATE=true`,
        `NZ_DISABLE_NAT=true`,
    ]
    if (uuid) envParts.push(`NZ_UUID=${uuid}`)
    const env = envParts.join(" ")

    return `curl -L ${AGENT_INSTALL_SCRIPT} -o agent.sh && chmod +x agent.sh && env ${env} ./agent.sh`
}

type InstallCommandsButtonProps = ButtonProps & {
    uuid?: string
    iconOnly?: boolean
    menuItem?: boolean
}

export const InstallCommandsButton = forwardRef<HTMLButtonElement, InstallCommandsButtonProps>(
    ({ uuid, iconOnly = false, menuItem = false, ...props }, ref) => {
        const [copy, setCopy] = useState(false)
        const { data: settings } = useSettings()
        const { profile } = useAuth()

        const copyCommand = async () => {
            if (copy) return
            try {
                setCopy(true)
                if (!profile) throw new Error("Profile is not found.")
                if (!settings?.config) throw new Error("Settings is not found.")
                await copyToClipboard(generateLinuxInstallCommand(settings.config, profile, uuid))
            } catch (e: Error | any) {
                console.error(e)
                toast(i18next.t("Error"), {
                    description: e.message,
                })
            } finally {
                setTimeout(() => {
                    setCopy(false)
                }, 2 * 1000)
            }
        }

        const title = `${i18next.t("InstallCommands")} · ${LINUX_AMD64_RELEASE_HINT}`

        if (menuItem) {
            return (
                <button
                    ref={ref}
                    type="button"
                    className="flex w-full items-center text-sm px-2 py-2 hover:bg-accent hover:text-accent-foreground"
                    title={title}
                    onClick={copyCommand}
                >
                    {copy ? (
                        <Check className="h-4 w-4 mr-2" />
                    ) : (
                        <Copy className="h-4 w-4 mr-2" />
                    )}
                    <span>{i18next.t("InstallCommands")}</span>
                    <span className="ml-auto pl-3 text-xs text-muted-foreground">linux/amd64</span>
                </button>
            )
        }

        if (iconOnly) {
            return (
                <Button ref={ref} title={title} size="icon" {...props} onClick={copyCommand}>
                    {copy ? <Check className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                </Button>
            )
        }

        return (
            <span className="inline-flex flex-wrap items-center gap-2">
                <Button ref={ref} title={title} {...props} onClick={copyCommand}>
                    {copy ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    <span className="ml-2">{i18next.t("InstallCommands")}</span>
                </Button>
                <span className="text-xs font-normal text-muted-foreground">
                    {LINUX_AMD64_RELEASE_HINT}
                </span>
            </span>
        )
    },
)