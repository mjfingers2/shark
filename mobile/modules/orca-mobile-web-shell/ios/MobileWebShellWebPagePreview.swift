import ExpoModulesCore
import SafariServices

// Shark: the test screen's web pages. An iframe inside the shell cannot show most sites — they
// refuse framing with x-frame-options — so an ordinary address opens in Safari's own view
// instead, which stays inside Shark and has no such limit.

enum MobileWebShellWebPagePreview {
  /// Safari's view only takes http(s); anything else would crash it.
  static func canPresent(_ url: URL) -> Bool {
    let scheme = url.scheme?.lowercased()
    return scheme == "http" || scheme == "https"
  }
}

final class WebPagePresenterUnavailableException: Exception {
  override var reason: String {
    "No screen is available to present the page"
  }
}

final class WebPageSchemeUnsupportedException: Exception {
  override var reason: String {
    "Only http and https pages can be presented"
  }
}
