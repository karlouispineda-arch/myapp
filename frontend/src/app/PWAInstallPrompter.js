'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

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
  const [isVisible, setIsVisible] = useState(true);
  const [showInstructions, setShowInstructions] = useState(false);
  const [error, setError] = useState('');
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
      setIsVisible(false);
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
    if (!installPrompt) {
      setShowInstructions((visible) => !visible);
      return;
    }

    try {
      setError('');
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);

      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
        setIsVisible(false);
      } else {
        setShowInstructions(true);
      }
    } catch (installError) {
      console.error('Unable to show the install prompt:', installError);
      setError('The install prompt could not be opened. Use your browser menu to install the app.');
    }
  };

  if (isInstalled || isStandalone || !isVisible) {
    return null;
  }

  return (
    <aside
      aria-label="Install Avasia"
      className="fixed inset-x-4 bottom-4 z-[100] ml-auto max-w-sm rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl sm:inset-x-auto sm:right-5"
    >
      <button
        type="button"
        onClick={() => setIsVisible(false)}
        aria-label="Dismiss install prompt"
        className="absolute right-3 top-3 rounded p-1 text-xl leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-900"
      >
        &times;
      </button>

      <h2 className="pr-8 text-lg font-bold">Install Avasia</h2>
      <p className="mt-1 text-sm text-slate-600">
        Add the app to your device for quicker access.
      </p>

      <button
        type="button"
        onClick={handleInstall}
        className="mt-4 w-full rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white shadow hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      >
        {installPrompt
          ? 'Install app'
          : showInstructions
            ? 'Hide install instructions'
            : 'How to install'}
      </button>

      {!installPrompt && (
        <p className="mt-3 text-xs text-slate-600">
          {showInstructions
            ? 'Open your browser menu and choose “Install app” or “Add to Home Screen”. If that option is unavailable, try opening this page in Chrome or Edge.'
            : 'If no install dialog opens, use your browser menu to choose “Install app” or “Add to Home Screen”.'}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}
    </aside>
  );
}
