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

  const openPreview = (typed: string) => {
    if (!client) {
      return
    }
    testScreenWebPreviewOpen
      .request(client, { url: typed }, { timeoutMs: 15_000 })
      .then((response) => testScreenWebPreviewOpen.interpret(response))
      .then((reply) => {
        setAskingUrl(false)
        setPreview({ id: reply.id, url: reply.url })
      })
      .catch((openError: unknown) => {
        showToast(openError instanceof Error ? openError.message : String(openError), 2600)
      })
  }

  const closePreview = () => {
    const open = preview
    setPreview(null)
    if (client && open) {
      void testScreenWebPreviewClose
        .request(client, { id: open.id }, { timeoutMs: 8_000 })
        .catch(() => undefined)
    }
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
          'Type the dev server port, for example 5173, or its localhost address.'
        )}
        defaultValue=""
        placeholder="5173"
        submitLabel={t('common.open', 'Open')}
        selectTextOnFocus
        // The session page reports 'web', where RN Web maps 'url' to the URL keyboard.
        keyboardType={Platform.OS === 'android' ? 'default' : 'url'}
        onSubmit={openPreview}
        onCancel={() => setAskingUrl(false)}
      />
      <MobileWebPreviewScreen preview={preview} onClose={closePreview} />
      <MobileTestScreenViewer
        client={client}
        worktreeId={worktreeId}
        target={target}
        onClose={() => setTarget(null)}
      />
    </>
  )
}
