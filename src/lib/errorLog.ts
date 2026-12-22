/** Guarda os últimos erros no aparelho para o usuário poder enviá-los (Configurações → Relatório de erros). */
const KEY = 'aura.errors';
const MAX = 30;
export const APP_VERSION = '1.0.0';

interface Entry {
  at: string;
  kind: string;
  message: string;
  stack?: string;
}

function read(): Entry[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]') as Entry[];
  } catch {
    return [];
  }
}

function push(kind: string, message: string, stack?: string): void {
  try {
    const list = read();
    list.push({at: new Date().toISOString(), kind, message: message.slice(0, 300), stack: stack?.slice(0, 800)});
    localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX)));
  } catch {
    /* sem armazenamento */
  }
}

export function installErrorLog(): void {
  window.addEventListener('error', (e) => push('error', e.message || 'erro', e.error?.stack));
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason as {message?: string; stack?: string} | string | undefined;
    push('promise', typeof r === 'string' ? r : String(r?.message ?? r), typeof r === 'object' ? r?.stack : undefined);
  });
}

export function getErrorCount(): number {
  return read().length;
}

export function getErrorReport(platform: string): string {
  const head = `Aura ${APP_VERSION} · ${platform} · ${navigator.userAgent}`;
  const lines = read().map((e) => `[${e.at}] ${e.kind}: ${e.message}${e.stack ? `\n${e.stack}` : ''}`);
  return [head, '', ...lines].join('\n');
}
