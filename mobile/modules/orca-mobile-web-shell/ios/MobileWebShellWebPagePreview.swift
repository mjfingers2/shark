import ExpoModulesCore
import UIKit
import WebKit

// Shark: the test screen's own browser. An iframe inside the shell cannot show most sites — they
// refuse framing with x-frame-options — and Safari's view is gone when Screen Time blocks Safari.
// So Shark draws the page itself in a WKWebView, which neither limit touches.

final class MobileWebShellWebPageController: UIViewController, WKNavigationDelegate, WKUIDelegate {
  private let startUrl: URL
  private let webView: WKWebView
  private let addressLabel = UILabel()
  private let progress = UIProgressView(progressViewStyle: .bar)
  private var progressObservation: NSKeyValueObservation?
  private var titleObservation: NSKeyValueObservation?

  init(url: URL) {
    startUrl = url
    let configuration = WKWebViewConfiguration()
    // Why: a game wants its own sound and full-screen video without a tap each time.
    configuration.allowsInlineMediaPlayback = true
    configuration.mediaTypesRequiringUserActionForPlayback = []
    webView = WKWebView(frame: .zero, configuration: configuration)
    super.init(nibName: nil, bundle: nil)
  }

  @available(*, unavailable)
  required init?(coder: NSCoder) {
    fatalError("init(coder:) is not used")
  }

  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = .systemBackground
    webView.navigationDelegate = self
    webView.uiDelegate = self
    webView.allowsBackForwardNavigationGestures = true
    layOutChrome()
    observeWebView()
    webView.load(URLRequest(url: startUrl))
  }

  private func layOutChrome() {
    let close = UIButton(type: .system)
    close.setImage(UIImage(systemName: "xmark"), for: .normal)
    close.accessibilityLabel = NSLocalizedString("Close", comment: "")
    close.addTarget(self, action: #selector(closeTapped), for: .touchUpInside)

    let back = UIButton(type: .system)
    back.setImage(UIImage(systemName: "chevron.backward"), for: .normal)
    back.accessibilityLabel = NSLocalizedString("Back", comment: "")
    back.addTarget(self, action: #selector(backTapped), for: .touchUpInside)

    let reload = UIButton(type: .system)
    reload.setImage(UIImage(systemName: "arrow.clockwise"), for: .normal)
    reload.accessibilityLabel = NSLocalizedString("Reload", comment: "")
    reload.addTarget(self, action: #selector(reloadTapped), for: .touchUpInside)

    addressLabel.text = startUrl.host ?? startUrl.absoluteString
    addressLabel.font = .preferredFont(forTextStyle: .footnote)
    addressLabel.textColor = .secondaryLabel
    addressLabel.textAlignment = .center
    addressLabel.lineBreakMode = .byTruncatingTail

    let bar = UIStackView(arrangedSubviews: [close, back, addressLabel, reload])
    bar.axis = .horizontal
    bar.alignment = .center
    bar.spacing = 12
    bar.isLayoutMarginsRelativeArrangement = true
    bar.directionalLayoutMargins = .init(top: 8, leading: 12, bottom: 8, trailing: 12)

    progress.progressTintColor = .systemBlue
    progress.trackTintColor = .clear

    for child in [bar, progress, webView] {
      child.translatesAutoresizingMaskIntoConstraints = false
      view.addSubview(child)
    }
    let guide = view.safeAreaLayoutGuide
    NSLayoutConstraint.activate([
      bar.topAnchor.constraint(equalTo: guide.topAnchor),
      bar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
      bar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
      progress.topAnchor.constraint(equalTo: bar.bottomAnchor),
      progress.leadingAnchor.constraint(equalTo: view.leadingAnchor),
      progress.trailingAnchor.constraint(equalTo: view.trailingAnchor),
      progress.heightAnchor.constraint(equalToConstant: 2),
      webView.topAnchor.constraint(equalTo: progress.bottomAnchor),
      webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
      webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
      webView.bottomAnchor.constraint(equalTo: view.bottomAnchor)
    ])
  }

  private func observeWebView() {
    progressObservation = webView.observe(\.estimatedProgress, options: [.new]) { [weak self] web, _ in
      guard let self else { return }
      let value = Float(web.estimatedProgress)
      progress.setProgress(value, animated: true)
      progress.isHidden = value >= 1
    }
    titleObservation = webView.observe(\.url, options: [.new]) { [weak self] web, _ in
      self?.addressLabel.text = web.url?.host ?? web.url?.absoluteString
    }
  }

  @objc private func closeTapped() {
    dismiss(animated: true)
  }

  @objc private func backTapped() {
    if webView.canGoBack {
      webView.goBack()
    } else {
      dismiss(animated: true)
    }
  }

  @objc private func reloadTapped() {
    webView.reload()
  }

  /// Why: a link asking for a new window has none here, so it opens in this one instead of nowhere.
  func webView(
    _ webView: WKWebView,
    createWebViewWith configuration: WKWebViewConfiguration,
    for navigationAction: WKNavigationAction,
    windowFeatures: WKWindowFeatures
  ) -> WKWebView? {
    if navigationAction.targetFrame == nil, let url = navigationAction.request.url {
      webView.load(URLRequest(url: url))
    }
    return nil
  }

  func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
    addressLabel.text = error.localizedDescription
  }

  func webView(
    _ webView: WKWebView,
    didFailProvisionalNavigation navigation: WKNavigation!,
    withError error: Error
  ) {
    addressLabel.text = error.localizedDescription
  }
}

enum MobileWebShellWebPagePreview {
  /// Only the web; anything else belongs to another app, not to this view.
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
