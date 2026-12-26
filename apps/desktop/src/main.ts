import { app, BrowserWindow, ipcMain, net, protocol, shell } from "electron";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

const APP_SCHEME = "app";
const APP_HOST = "conquista";
const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;

const UPSTREAM_OWNER = "oran-h";
const UPSTREAM_REPO = "branch-and-conquer";
const UPSTREAM_BRANCH = "main";
const UPSTREAM_URL = `https://github.com/${UPSTREAM_OWNER}/${UPSTREAM_REPO}`;
const UPSTREAM_COMMIT_API = `https://api.github.com/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}/commits/${UPSTREAM_BRANCH}`;

interface DesktopSettings {
  repoRoot?: string;
}

interface UpstreamUpdateInfo {
  sha: string;
  shortSha: string;
  message: string;
  date: string;
  htmlUrl: string;
  canAutoUpdate: boolean;
}

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

function isSafeHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isValidRepoRoot(candidate: string): boolean {
  return (
    existsSync(path.join(candidate, "scripts", "update-from-upstream.mjs")) &&
    existsSync(path.join(candidate, "package.json"))
  );
}

function settingsFilePath(): string {
  return path.join(app.getPath("userData"), "desktop-settings.json");
}

function loadSettings(): DesktopSettings {
  try {
    const raw = readFileSync(settingsFilePath(), "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const repoRoot = (parsed as { repoRoot?: unknown }).repoRoot;
      return typeof repoRoot === "string" ? { repoRoot } : {};
    }
  } catch {
    // Missing or unreadable settings file is non-fatal.
  }
  return {};
}

function saveSettings(settings: DesktopSettings): void {
  try {
    mkdirSync(app.getPath("userData"), { recursive: true });
    writeFileSync(settingsFilePath(), JSON.stringify(settings, null, 2));
  } catch {
    // Ignore settings persistence failures.
  }
}

function findLocalRepoRoot(): string | null {
  const candidates: string[] = [];
  if (process.env.CONQUISTA_REPO_DIR) {
    candidates.push(process.env.CONQUISTA_REPO_DIR);
  }

  const saved = loadSettings().repoRoot;
  if (saved) candidates.push(saved);

  const roots = [app.getAppPath(), path.dirname(app.getPath("exe")), __dirname];
  for (const base of roots) {
    let current = path.resolve(base);
    for (let depth = 0; depth < 6; depth++) {
      candidates.push(current);
      const parent = path.dirname(current);
      if (parent === current) break;
      current = parent;
    }
  }

  for (const candidate of candidates) {
    const normalized = path.resolve(candidate);
    if (isValidRepoRoot(normalized)) {
      if (saved !== normalized) {
        saveSettings({ repoRoot: normalized });
      }
      return normalized;
    }
  }
  return null;
}

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".json": "application/json; charset=utf-8",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".txt": "text/plain; charset=utf-8",
};

function resolveWebDistDir(): string {
  const unpackedWeb = path.join(
    process.resourcesPath,
    "app.asar.unpacked",
    "web-dist",
  );
  if (app.isPackaged && existsSync(path.join(unpackedWeb, "index.html"))) {
    return unpackedWeb;
  }
  const packagedWeb = path.join(app.getAppPath(), "web-dist");
  if (app.isPackaged || existsSync(path.join(packagedWeb, "index.html"))) {
    return packagedWeb;
  }
  const monorepoWeb = path.resolve(__dirname, "../../web/dist");
  if (existsSync(path.join(monorepoWeb, "index.html"))) {
    return monorepoWeb;
  }
  return path.resolve(__dirname, "../web-dist");
}

function resolveAssetPath(
  webDistDir: string,
  requestUrl: string,
): string | null {
  let pathname: string;
  try {
    pathname = decodeURIComponent(new URL(requestUrl).pathname);
  } catch {
    return null;
  }
  const relative =
    pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const root = path.resolve(webDistDir);
  const candidate = path.resolve(root, relative);
  if (candidate !== root && !candidate.startsWith(root + path.sep)) {
    return null;
  }
  if (existsSync(candidate)) {
    return candidate;
  }
  return null;
}

async function fetchUpstreamHead(
  canAutoUpdate: boolean,
): Promise<UpstreamUpdateInfo | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await net.fetch(UPSTREAM_COMMIT_API, {
      signal: controller.signal,
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "Conquista-Desktop",
      },
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      sha?: unknown;
      html_url?: unknown;
      commit?: {
        message?: unknown;
        committer?: { date?: unknown };
      };
    };
    const sha =
      typeof payload.sha === "string" ? payload.sha.toLowerCase() : "";
    if (!/^[0-9a-f]{40}$/.test(sha)) return null;
    const rawMsg =
      typeof payload.commit?.message === "string" ? payload.commit.message : "";
    const firstLine = rawMsg.split("\n")[0] ?? "";
    const date =
      typeof payload.commit?.committer?.date === "string"
        ? payload.commit.committer.date
        : "";
    const htmlUrl =
      typeof payload.html_url === "string" && isSafeHttpsUrl(payload.html_url)
        ? payload.html_url
        : `${UPSTREAM_URL}/commits/${UPSTREAM_BRANCH}`;
    return {
      sha,
      shortSha: sha.slice(0, 7),
      message: firstLine,
      date,
      htmlUrl,
      canAutoUpdate,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function launchRepoUpdaterAndQuit(repoRoot: string): boolean {
  const updaterScript = path.join(
    repoRoot,
    "scripts",
    "update-from-upstream.mjs",
  );
  if (!existsSync(updaterScript)) return false;
  const relaunchExe = app.isPackaged ? app.getPath("exe") : "";
  const args = [
    updaterScript,
    "--wait-pid",
    String(process.pid),
    ...(relaunchExe ? ["--relaunch", relaunchExe] : []),
  ];
  const nodeCommand = process.platform === "win32" ? "node.exe" : "node";
  const child = spawn(
    "cmd.exe",
    ["/c", "start", "Atualizando Conquista", nodeCommand, ...args],
    {
      cwd: repoRoot,
      detached: true,
      stdio: "ignore",
      windowsHide: false,
    },
  );
  child.unref();
  setTimeout(() => app.quit(), 400);
  return true;
}

let mainWindow: BrowserWindow | null = null;

function createMainWindow(): BrowserWindow {
  const iconCandidates = [
    path.resolve(__dirname, "../build/icon.png"),
    path.join(app.getAppPath(), "build/icon.png"),
  ];
  const iconPath = iconCandidates.find((candidate) => existsSync(candidate));

  const win = new BrowserWindow({
    title: "Conquista",
    width: 1366,
    height: 800,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: "#101815",
    autoHideMenuBar: true,
    show: false,
    ...(iconPath ? { icon: iconPath } : {}),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });

  win.once("ready-to-show", () => {
    win.maximize();
    win.show();
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeHttpsUrl(url)) {
      void shell.openExternal(url);
    }
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    if (url.startsWith(`${APP_ORIGIN}/`)) return;
    event.preventDefault();
    if (isSafeHttpsUrl(url)) {
      void shell.openExternal(url);
    }
  });

  void win.loadURL(`${APP_ORIGIN}/index.html`);
  return win;
}

const singleInstance = app.requestSingleInstanceLock();
if (!singleInstance) {
  app.quit();
} else {
  app.commandLine.appendSwitch("enable-gpu-rasterization");
  app.commandLine.appendSwitch("ignore-gpu-blocklist");

  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  void app.whenReady().then(() => {
    app.setAppUserModelId("com.conquista.rts");
    const webDistDir = resolveWebDistDir();
    findLocalRepoRoot();
    const assetCache = new Map<string, { data: Buffer; contentType: string }>();

    protocol.handle(APP_SCHEME, async (request) => {
      const target = resolveAssetPath(webDistDir, request.url);
      if (!target) {
        return new Response("Not found", { status: 404 });
      }
      const cached = assetCache.get(target);
      if (cached) {
        return new Response(new Uint8Array(cached.data), {
          headers: {
            "content-type": cached.contentType,
            "cache-control": "public, max-age=31536000, immutable",
          },
        });
      }
      try {
        const data = await readFile(target);
        const ext = path.extname(target).toLowerCase();
        const contentType = MIME_TYPES[ext] ?? "application/octet-stream";
        if (data.length <= 2 * 1024 * 1024) {
          assetCache.set(target, { data, contentType });
        }
        return new Response(new Uint8Array(data), {
          headers: {
            "content-type": contentType,
            "cache-control":
              ext === ".json" || ext === ".html"
                ? "no-cache"
                : "public, max-age=31536000, immutable",
          },
        });
      } catch {
        return new Response("Not found", { status: 404 });
      }
    });

    ipcMain.handle("desktop:checkUpstreamUpdate", async () => {
      const repoRoot = findLocalRepoRoot();
      return fetchUpstreamHead(repoRoot !== null);
    });

    ipcMain.handle("desktop:applyUpstreamUpdate", async () => {
      const repoRoot = findLocalRepoRoot();
      if (repoRoot && launchRepoUpdaterAndQuit(repoRoot)) {
        return { started: true, mode: "auto-rebuild" as const };
      }
      await shell.openExternal(`${UPSTREAM_URL}/commits/${UPSTREAM_BRANCH}`);
      return { started: true, mode: "external" as const };
    });

    ipcMain.handle("desktop:openExternal", async (_event, url: unknown) => {
      if (typeof url === "string" && isSafeHttpsUrl(url)) {
        await shell.openExternal(url);
        return true;
      }
      return false;
    });

    ipcMain.handle("desktop:toggleFullscreen", () => {
      if (!mainWindow) return false;
      const next = !mainWindow.isFullScreen();
      mainWindow.setFullScreen(next);
      return next;
    });

    ipcMain.handle("desktop:isFullscreen", () => {
      return mainWindow?.isFullScreen() ?? false;
    });

    mainWindow = createMainWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        mainWindow = createMainWindow();
      }
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });
}
