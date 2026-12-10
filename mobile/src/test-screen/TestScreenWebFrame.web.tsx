import { useEffect, useState } from 'react'
import { presentWebPage } from '../../modules/orca-mobile-web-shell/src/present-web-page'

// react-native-webview has no rendered web implementation, so the shell shows the page in an
// iframe. Most sites refuse framing (x-frame-options), so an ordinary address goes to Safari's
// own view inside Shark instead; a dev server on the computer frames fine and stays embedded.

export function TestScreenWebFrame({
  url,
  reloadKey,
  embed,
  onFailed: _onFailed
}: {
  url: string
  reloadKey: number
  /** True for a dev server on the computer, which no site policy stops from being framed. */
  embed: boolean
  onFailed: (message: string) => void
}) {
  const [presented, setPresented] = useState(false)

  useEffect(() => {
    setPresented(embed ? false : presentWebPage(url))
  }, [embed, url, reloadKey])

  if (presented) {
    return null
  }
  return (
    <iframe
      key={reloadKey}
      src={url}
      title={url}
      style={{ flex: 1, border: 'none', width: '100%', height: '100%' }}
    />
  )
}
