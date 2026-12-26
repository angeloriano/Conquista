import { contextBridge, ipcRenderer } from "electron";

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

const bridge: ConquistaDesktopBridge = {
  isDesktop: true,
  repoUrl: "https://github.com/oran-h/branch-and-conquer",
  checkUpstreamUpdate: () => ipcRenderer.invoke("desktop:checkUpstreamUpdate"),
  applyUpstreamUpdate: () => ipcRenderer.invoke("desktop:applyUpstreamUpdate"),
  openExternal: (url: string) =>
    ipcRenderer.invoke("desktop:openExternal", url),
  toggleFullscreen: () => ipcRenderer.invoke("desktop:toggleFullscreen"),
  isFullscreen: () => ipcRenderer.invoke("desktop:isFullscreen"),
};

contextBridge.exposeInMainWorld("conquistaDesktop", bridge);
