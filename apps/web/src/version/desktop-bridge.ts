export interface UpstreamUpdateInfo {
  sha: string;
  shortSha: string;
  message: string;
  date: string;
  htmlUrl: string;
  canAutoUpdate: boolean;
}

export interface ApplyUpdateResult {
  started: boolean;
  mode: "auto-rebuild" | "external";
  reason?: string;
}

export interface ConquistaDesktopBridge {
  readonly isDesktop: true;
  readonly repoUrl: string;
  checkUpstreamUpdate: () => Promise<UpstreamUpdateInfo | null>;
  applyUpstreamUpdate: () => Promise<ApplyUpdateResult>;
  openExternal: (url: string) => Promise<boolean>;
  toggleFullscreen: () => Promise<boolean>;
  isFullscreen: () => Promise<boolean>;
}

declare global {
  interface Window {
    conquistaDesktop?: ConquistaDesktopBridge;
  }
}

export function desktopBridge(): ConquistaDesktopBridge | null {
  return typeof window !== "undefined" && window.conquistaDesktop?.isDesktop
    ? window.conquistaDesktop
    : null;
}
