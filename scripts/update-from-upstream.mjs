import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const UPSTREAM_URL = "https://github.com/oran-h/branch-and-conquer.git";
const repoRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));

function parseArgs(argv) {
  let waitPid = null;
  let relaunch = null;
  let forceRebuild = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--wait-pid" && argv[i + 1]) {
      waitPid = Number(argv[++i]);
    } else if (arg === "--relaunch" && argv[i + 1]) {
      relaunch = argv[++i];
    } else if (arg === "--force") {
      forceRebuild = true;
    }
  }
  return { waitPid, relaunch, forceRebuild };
}

function isPidAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function waitForPidExit(pid) {
  if (!pid || !Number.isFinite(pid)) return;
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline && isPidAlive(pid)) {
    await new Promise((r) => setTimeout(r, 250));
  }
}

function git(args, options = {}) {
  return execFileSync("git", args, {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: options.inherit ? "inherit" : ["ignore", "pipe", "pipe"],
  });
}

function pnpm(args) {
  const cmd = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
  execFileSync(cmd, args, {
    cwd: repoRoot,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
}

async function main() {
  const { waitPid, relaunch, forceRebuild } = parseArgs(process.argv.slice(2));
  if (waitPid) {
    console.log(`Aguardando encerramento do processo ${waitPid}...`);
    await waitForPidExit(waitPid);
  }

  console.log(
    "=== Conquista: Verificando atualizacoes em oran-h/branch-and-conquer ===",
  );
  const remotes = git(["remote"]);
  if (!remotes.split(/\r?\n/).includes("upstream")) {
    git(["remote", "add", "upstream", UPSTREAM_URL]);
  }

  const lockBefore = git(["hash-object", "pnpm-lock.yaml"]).trim();
  git(["fetch", "upstream", "main"], { inherit: true });

  let alreadyMerged = false;
  try {
    execFileSync(
      "git",
      ["merge-base", "--is-ancestor", "upstream/main", "HEAD"],
      {
        cwd: repoRoot,
        stdio: "ignore",
      },
    );
    alreadyMerged = true;
  } catch {
    alreadyMerged = false;
  }

  if (alreadyMerged && !forceRebuild) {
    console.log(
      "Conquista ja esta na versao mais recente de oran-h/branch-and-conquer.",
    );
  } else {
    if (!alreadyMerged) {
      const dirty = git(["status", "--porcelain"]).trim();
      let stashed = false;
      if (dirty) {
        console.log(
          "Salvando alteracoes locais temporariamente antes do merge...",
        );
        git(["stash", "push", "-u", "-m", "conquista-auto-update"], {
          inherit: true,
        });
        stashed = true;
      }
      try {
        console.log("Aplicando atualizacoes de upstream/main...");
        git(["merge", "--no-edit", "upstream/main"], { inherit: true });
      } finally {
        if (stashed) {
          git(["stash", "pop"], { inherit: true });
        }
      }
    }

    const lockAfter = git(["hash-object", "pnpm-lock.yaml"]).trim();
    if (lockBefore !== lockAfter) {
      console.log("Dependencias mudaram; executando pnpm install...");
      pnpm(["install"]);
    }

    console.log("Recompilando Conquista e gerando novo .exe...");
    pnpm(["desktop:package"]);
    console.log("Atualizacao concluida com sucesso!");
  }

  if (relaunch && existsSync(relaunch)) {
    console.log(`Reiniciando ${relaunch}...`);
    const child = spawn(relaunch, [], {
      detached: true,
      stdio: "ignore",
    });
    child.unref();
  }
}

main().catch((err) => {
  console.error("Falha ao atualizar o Conquista:", err?.message ?? err);
  process.exitCode = 1;
});
