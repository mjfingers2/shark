import React from 'react'
import {
  AppWindow,
  FilePlus,
  FileText,
  Globe,
  MonitorSmartphone,
  Smartphone,
  TerminalSquare
} from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import {
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { openMacAppTab } from '@/lib/mac-app/mac-app-tab'
import { MobileEmulatorTabIntroCallout } from '../emulator-pane/tab-intro/MobileEmulatorTabIntroCallout'
import { ShellIcon } from './shell-icons'
import { useAppStore } from '@/store'
import { usePluginNewFiles } from '@/store/plugins/file-creation/plugin-new-files'
import { PluginContributionIcon } from '../plugins/PluginContributionIcon'
import type { WindowsShellMenuEntry } from './tab-bar-windows-shell-options'
import {
  isMacOs,
  type resolveWindowsPowerShellImplementationSetting
} from './use-tab-bar-runtime-model'
import type { TabBarProps } from './tab-bar-props'
import { resolveWindowsShellLaunchTarget } from './windows-shell-launch'

export function TabBarStaticCreateMenu({
  groupId,
  terminalOnly,
  mobileEmulatorEnabled,
  managedBrowserCreationEnabled,
  mobileEmulatorCreationEnabled,
  workspaceHasSimulatorTab,
  showMobileEmulatorIntroCallout,
  props,
  windowsShellEntries,
  defaultWindowsPowerShellImplementation,
  pwshAvailable,
  newTerminalShortcut,
  newBrowserShortcut,
  newSimulatorShortcut,
  newFileShortcut,
  openMarkdownShortcut,
  queueNewActiveTerminalFocusAfterNewTabMenuClose
}: {
  props: TabBarProps
  groupId: string
  terminalOnly: boolean
  mobileEmulatorEnabled: boolean
  managedBrowserCreationEnabled: boolean
  mobileEmulatorCreationEnabled: boolean
  workspaceHasSimulatorTab: boolean
  showMobileEmulatorIntroCallout: boolean
  windowsShellEntries: WindowsShellMenuEntry[] | undefined
  defaultWindowsPowerShellImplementation: ReturnType<
    typeof resolveWindowsPowerShellImplementationSetting
  >
  pwshAvailable: boolean
  newTerminalShortcut: string
  newBrowserShortcut: string
  newSimulatorShortcut: string
  newFileShortcut: string
  openMarkdownShortcut: string | null
  queueNewActiveTerminalFocusAfterNewTabMenuClose: () => void
}): React.ReactNode {
  const t = useTranslate()
  const {
    newTabMenuOrder = 'default',
    onNewTerminalTab,
    onNewTerminalWithShell,
    onNewBrowserTab,
    onNewSimulatorTab,
    onNewFileTab,
    onOpenFileTab
  } = props
  const defaultTerminalMenuItems =
    windowsShellEntries && onNewTerminalWithShell ? (
      windowsShellEntries.map((entry, index) => {
        const isDefault = index === 0
        return (
          <DropdownMenuItem
            key={entry.shell}
            onSelect={() => {
              // Why: menu models shell categories not executables; preserve the user's chosen PowerShell 7+ over inbox powershell.exe.
              queueNewActiveTerminalFocusAfterNewTabMenuClose()
              onNewTerminalWithShell(
                resolveWindowsShellLaunchTarget(
                  entry.shell,
                  defaultWindowsPowerShellImplementation,
                  pwshAvailable
                )
              )
            }}
            className="gap-2 rounded-[7px] px-2 py-1.5 text-[12px] leading-5 font-medium"
          >
            <ShellIcon shell={entry.shell} size={14} />
            <span className="flex-1">
              {t('auto.components.tab.bar.TabBar.7c1313d237', 'New Terminal:')} {entry.label}
            </span>
            {isDefault ? <DropdownMenuShortcut>{newTerminalShortcut}</DropdownMenuShortcut> : null}
          </DropdownMenuItem>
        )
      })
    ) : (
      <DropdownMenuItem
        onSelect={() => {
          queueNewActiveTerminalFocusAfterNewTabMenuClose()
          onNewTerminalTab()
        }}
        className="gap-2 rounded-[7px] px-2 py-1.5 text-[12px] leading-5 font-medium"
      >
        <TerminalSquare className="size-4 text-muted-foreground" />
        {t('auto.components.tab.bar.TabBar.d364f3c8d4', 'New Terminal')}
        <DropdownMenuShortcut>{newTerminalShortcut}</DropdownMenuShortcut>
      </DropdownMenuItem>
    )
  const canOpenWeb = !terminalOnly && managedBrowserCreationEnabled
  const canOpenPhone =
    !terminalOnly && mobileEmulatorEnabled && mobileEmulatorCreationEnabled && onNewSimulatorTab
  const canOpenMacApp = !terminalOnly && isMacOs
  // Shark: web, iPhone and Mac app test screens share one + menu entry.
  const testScreenMenuItem =
    canOpenWeb || canOpenPhone || canOpenMacApp ? (
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <MonitorSmartphone className="size-4 text-muted-foreground" />
          {t('shark.testScreen.menu', 'Test Screen')}
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="w-52">
          {canOpenWeb ? (
            <DropdownMenuItem onSelect={onNewBrowserTab}>
              <Globe className="size-4 text-muted-foreground" />
              {t('shark.testScreen.web', 'Web')}
              <DropdownMenuShortcut>{newBrowserShortcut}</DropdownMenuShortcut>
            </DropdownMenuItem>
          ) : null}
          {canOpenPhone ? (
            <DropdownMenuItem onSelect={onNewSimulatorTab}>
              <Smartphone className="size-4 text-muted-foreground" />
              {workspaceHasSimulatorTab
                ? t('shark.testScreen.goToPhone', 'Go to iPhone')
                : t('shark.testScreen.phone', 'iPhone')}
              <DropdownMenuShortcut>{newSimulatorShortcut}</DropdownMenuShortcut>
            </DropdownMenuItem>
          ) : null}
          {canOpenMacApp ? (
            <DropdownMenuItem onSelect={() => openMacAppTab(props.worktreeId, groupId)}>
              <AppWindow className="size-4 text-muted-foreground" />
              {t('shark.testScreen.macApp', 'Mac app')}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    ) : null
  const newMarkdownMenuItem =
    !terminalOnly && onNewFileTab ? (
      <DropdownMenuItem
        onSelect={onNewFileTab}
        className="gap-2 rounded-[7px] px-2 py-1.5 text-[12px] leading-5 font-medium"
      >
        <FilePlus className="size-4 text-muted-foreground" />
        {t('auto.components.tab.bar.TabBar.3d5d6c960d', 'New Markdown')}
        <DropdownMenuShortcut>{newFileShortcut}</DropdownMenuShortcut>
      </DropdownMenuItem>
    ) : null
  const pluginNewFiles = usePluginNewFiles()
  const pluginNewFileMenuItems =
    !terminalOnly && onNewFileTab
      ? pluginNewFiles.map((newFile) => (
          <DropdownMenuItem
            key={newFile.key}
            onSelect={() => {
              void useAppStore.getState().openNewPluginFileInActiveWorkspace(newFile, groupId)
            }}
            className="gap-2 rounded-[7px] px-2 py-1.5 text-[12px] leading-5 font-medium"
          >
            <PluginContributionIcon
              url={newFile.iconUrl}
              fallback={FilePlus}
              className="size-4 text-muted-foreground"
            />
            {newFile.title}
          </DropdownMenuItem>
        ))
      : null
  const openMarkdownMenuItem =
    !terminalOnly && onOpenFileTab ? (
      <DropdownMenuItem
        onSelect={onOpenFileTab}
        className="gap-2 rounded-[7px] px-2 py-1.5 text-[12px] leading-5 font-medium"
      >
        <FileText className="size-4 text-muted-foreground" />
        {t('auto.components.tab.bar.TabBar.4f327c8b3d', 'Open Markdown...')}
        {openMarkdownShortcut ? (
          <DropdownMenuShortcut>{openMarkdownShortcut}</DropdownMenuShortcut>
        ) : null}
      </DropdownMenuItem>
    ) : null
  const mobileEmulatorIntroMenuBlock =
    showMobileEmulatorIntroCallout &&
    !terminalOnly &&
    isMacOs &&
    mobileEmulatorEnabled &&
    mobileEmulatorCreationEnabled &&
    onNewSimulatorTab ? (
      <MobileEmulatorTabIntroCallout />
    ) : null

  return newTabMenuOrder === 'markdown-first' ? (
    <>
      {newMarkdownMenuItem}
      {pluginNewFileMenuItems}
      {openMarkdownMenuItem}
      {defaultTerminalMenuItems}
      {testScreenMenuItem}
      {mobileEmulatorIntroMenuBlock}
    </>
  ) : (
    <>
      {defaultTerminalMenuItems}
      {testScreenMenuItem}
      {newMarkdownMenuItem}
      {pluginNewFileMenuItems}
      {openMarkdownMenuItem}
      {mobileEmulatorIntroMenuBlock}
    </>
  )
}
