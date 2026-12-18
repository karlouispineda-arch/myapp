'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Swal from 'sweetalert2';

function subscribeToStandalone(onChange) {
  const mediaQuery = window.matchMedia('(display-mode: standalone)');
  mediaQuery.addEventListener('change', onChange);

  return () => mediaQuery.removeEventListener('change', onChange);
}

function getStandaloneSnapshot() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
}

function getServerStandaloneSnapshot() {
  return false;
}

export default function PWAInstallPrompter() {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const isStandalone = useSyncExternalStore(
    subscribeToStandalone,
    getStandaloneSnapshot,
    getServerStandaloneSnapshot
  );

  useEffect(() => {
    const handleBeforeInstall = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;

    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);

      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
      }
    } catch (installError) {
      console.error('Unable to show the install prompt:', installError);
      await Swal.fire({
        icon: 'error',
        title: 'Unable to install app',
        text: 'The install prompt could not be opened. Use your browser menu to install the app.',
      });
    }
  };

  if (isInstalled || isStandalone) {
    return null;
  }

  return (
    <aside className="fixed bottom-5 right-5 z-[100] flex flex-col items-end gap-3">
      {isOpen && (
        <section
          aria-label="Install Avasia"
          className="w-[min(20rem,calc(100vw-2.5rem))] rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Install Avasia</h2>
              <p className="mt-1 text-sm text-slate-600">
                Add the app to your device for quicker access.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close install details"
              className="rounded p-1 text-xl leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              &times;
            </button>
          </div>

          {installPrompt ? (
            <button
              type="button"
              onClick={handleInstall}
              className="mt-4 w-full rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white shadow hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Install app
            </button>
          ) : (
            <p className="mt-4 text-sm text-slate-600">
              Open your browser menu and choose “Install app” or “Add to Home
              Screen”. If that option is unavailable, try Chrome or Edge.
            </p>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={isOpen ? 'Close install details' : 'Install Avasia'}
        aria-expanded={isOpen}
        className="flex size-14 items-center justify-center rounded-full bg-blue-700 text-white shadow-xl transition hover:scale-105 hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-7"
        >
          <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
          <path d="M5 17v3h14v-3" />
        </svg>
      </button>
    </aside>
  );
}
