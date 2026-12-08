// react-native-webview has no rendered web implementation; the web shell uses a plain iframe,
// which runs the page in the browser the user is already looking at.

export function TestScreenWebFrame({
  url,
  reloadKey,
  onFailed: _onFailed
}: {
  url: string
  reloadKey: number
  onFailed: (message: string) => void
}) {
  return (
    <iframe
      key={reloadKey}
      src={url}
      title={url}
      style={{ flex: 1, border: 'none', width: '100%', height: '100%' }}
    />
  )
}
