import { WebView } from 'react-native-webview'
import { StyleSheet } from 'react-native'

// Shark: the page itself runs here, on the phone. Nothing is streamed from the computer.

export function TestScreenWebFrame({
  url,
  reloadKey,
  onFailed
}: {
  url: string
  reloadKey: number
  onFailed: (message: string) => void
}) {
  return (
    <WebView
      key={reloadKey}
      source={{ uri: url }}
      style={styles.frame}
      // Why: a dev server is plain http on the Wi-Fi, and games want their own storage and sound.
      originWhitelist={['http://*', 'https://*']}
      javaScriptEnabled
      domStorageEnabled
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      onError={(event) => onFailed(event.nativeEvent.description)}
      onHttpError={(event) => onFailed(`HTTP ${event.nativeEvent.statusCode}`)}
    />
  )
}

const styles = StyleSheet.create({ frame: { flex: 1, backgroundColor: 'transparent' } })
