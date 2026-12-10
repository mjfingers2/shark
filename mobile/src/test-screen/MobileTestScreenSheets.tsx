import { useState } from 'react'
import { Platform } from 'react-native'
import { useMobileTranslation } from '../i18n/use-mobile-translation'
import { TextInputModal } from '../components/sheets/TextInputModal'
import type { RpcClient } from '../transport/rpc/rpc-client-contract'
import { MobileTestScreenSheet } from './MobileTestScreenSheet'
import { MobileTestScreenViewer, type MobileTestScreenTarget } from './MobileTestScreenViewer'
import { MobileWebPreviewScreen, type MobileWebPreview } from './MobileWebPreviewScreen'
import { testScreenWebPreviewClose, testScreenWebPreviewOpen } from './mobile-test-screen-operations'

/**
 * Shark: everything behind the + menu's Test Screen entry. The web screen runs on this device;
 * the iPhone simulator and Mac app screens live on the computer, so those stay a live picture.
 */
export function MobileTestScreenSheets({
  visible,
  client,
  worktreeId,
  canOpenWeb,
  onClose,
  showToast
}: {
  visible: boolean
  client: RpcClient | null
  worktreeId: string
  canOpenWeb: boolean
  onClose: () => void
  showToast: (message: string, duration?: number) => void
}) {
  const t = useMobileTranslation()
  const [askingUrl, setAskingUrl] = useState(false)
  const [preview, setPreview] = useState<MobileWebPreview | null>(null)
  const [target, setTarget] = useState<MobileTestScreenTarget | null>(null)

  // Why: the typed address is kept so "open from outside" can ask for the same page again.
  const [typedUrl, setTypedUrl] = useState('')

  const askFor = (typed: string, outside: boolean) => {
    if (!client) {
      return
    }
    // Why: a tunnel takes a few seconds to come up, longer than a Wi-Fi address does.
    testScreenWebPreviewOpen
      .request(client, { url: typed, outside }, { timeoutMs: outside ? 45_000 : 15_000 })
      .then((response) => testScreenWebPreviewOpen.interpret(response))
      .then((reply) => {
        setAskingUrl(false)
        setTypedUrl(typed)
        setPreview({ id: reply.id, url: reply.url, outside, local: reply.local })
      })
      .catch((openError: unknown) => {
        showToast(openError instanceof Error ? openError.message : String(openError), 2600)
      })
  }

  const releasePreview = (open: MobileWebPreview | null) => {
    if (client && open) {
      void testScreenWebPreviewClose
        .request(client, { id: open.id, outside: open.outside }, { timeoutMs: 8_000 })
        .catch(() => undefined)
    }
  }

  const closePreview = () => {
    const open = preview
    setPreview(null)
    releasePreview(open)
  }

  const openOutside = () => {
    const open = preview
    setPreview(null)
    releasePreview(open)
    askFor(typedUrl, true)
  }

  return (
    <>
      <MobileTestScreenSheet
        visible={visible}
        client={client}
        worktreeId={worktreeId}
        canOpenWeb={canOpenWeb}
        onClose={onClose}
        // Why: the page runs on this device, so the desktop browser and its screencast stay out of it.
        onOpenWeb={() => setAskingUrl(true)}
        onOpenScreen={setTarget}
      />
      <TextInputModal
        visible={askingUrl}
        title={t('shark.testScreen.webPrompt', 'Open on this device')}
        message={t(
          'shark.testScreen.webPromptHint',
          'Type a web address, something to search for, or the dev server port on the computer.'
        )}
        defaultValue=""
        placeholder="5173"
        submitLabel={t('common.open', 'Open')}
        selectTextOnFocus
        // The session page reports 'web', where RN Web maps 'url' to the URL keyboard.
        keyboardType={Platform.OS === 'android' ? 'default' : 'url'}
        onSubmit={(typed) => askFor(typed, false)}
        onCancel={() => setAskingUrl(false)}
      />
      <MobileWebPreviewScreen
        preview={preview}
        onClose={closePreview}
        onOpenOutside={openOutside}
      />
      <MobileTestScreenViewer
        client={client}
        worktreeId={worktreeId}
        target={target}
        onClose={() => setTarget(null)}
      />
    </>
  )
}
