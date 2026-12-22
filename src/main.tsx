import {createRoot} from 'react-dom/client';
import {App as CapApp} from '@capacitor/app';
import {Capacitor} from '@capacitor/core';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import {installErrorLog} from './lib/errorLog';

installErrorLog();

if (!Capacitor.isNativePlatform() && import.meta.env.VITE_PREVIEW !== '1') {
  registerSW({immediate: true});
}

// Botão "voltar" do Android: fecha janelas/telas do app; na tela inicial minimiza (a música continua).
if (Capacitor.getPlatform() === 'android') {
  void CapApp.addListener('backButton', () => {
    const handled = (window as unknown as {__androidBack?: () => boolean}).__androidBack?.();
    if (!handled) void CapApp.minimizeApp();
  });
}

createRoot(document.getElementById('root')!).render(<App />);
