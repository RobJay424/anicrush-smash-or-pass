import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone ===
      true
  );
}

export function InstallAppButton() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(isStandaloneDisplay);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setShowGuide(false);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed) return null;

  const handleClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstalled(true);
      }
      setDeferredPrompt(null);
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        className="nav-pill install-pill"
        onClick={() => void handleClick()}
        title="Install AniCrush as a standalone desktop or mobile app"
      >
        <Download size={14} />
        <span className="hide-xs">Install App</span>
      </button>

      {showGuide &&
        createPortal(
          <div
            className="modal-backdrop"
            onClick={() => setShowGuide(false)}
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Smartphone size={20} color="#ff6b91" />
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>
                    Install AniCrush as an App
                  </h3>
                </div>
                <button
                  type="button"
                  className="nav-pill"
                  onClick={() => setShowGuide(false)}
                >
                  <X size={15} /> Close
                </button>
              </div>

              <div className="install-steps">
                <div className="install-step">
                  <strong>Windows / Mac (Chrome or Edge)</strong>
                  <p>
                    Click the <strong>Install icon</strong> on the right side of
                    the address bar (or open the browser menu →{' '}
                    <em>Apps → Install AniCrush</em>) to launch it in its own
                    standalone app window.
                  </p>
                </div>
                <div className="install-step">
                  <strong>
                    iPhone / iPad (Safari){' '}
                    <Share
                      size={13}
                      style={{ display: 'inline', verticalAlign: '-2px' }}
                    />
                  </strong>
                  <p>
                    Tap the <strong>Share</strong> button at the bottom of
                    Safari, then tap <strong>Add to Home Screen</strong>.
                  </p>
                </div>
                <div className="install-step">
                  <strong>Android (Chrome)</strong>
                  <p>
                    Tap the <strong>⋮ menu</strong> →{' '}
                    <strong>Install app</strong> or{' '}
                    <strong>Add to Home screen</strong>.
                  </p>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
