import { crashGuard, type CrashReport } from "../crash/crash-guard";
import { bugReportUrl, downloadDiagnostics } from "../diagnostics";
import { view } from "../game/session";
import { $ } from "./dom";
import type { RecoveryControls } from "./recovery-ui";

/**
 * The crash screen (#793): after an unexpected error the match is held still
 * and this dialog explains what happened and offers a way forward, instead of
 * leaving a frozen battlefield.
 */
export function crashDialog(): string {
  return `<dialog id="crash-dialog" class="crash-dialog" closedby="none" aria-labelledby="crash-title" aria-describedby="crash-summary">
    <h2 id="crash-title">A partida foi interrompida por um erro</h2>
    <p id="crash-summary"></p>
    <p id="crash-checkpoint" class="crash-checkpoint"></p>
    <p class="crash-error"><code id="crash-message"></code></p>
    <div class="crash-actions">
      <button id="crash-recover" type="button" class="primary-button">Carregar último ponto de recuperação</button>
      <button id="crash-menu" type="button" class="secondary-button">Voltar ao menu principal</button>
    </div>
    <div class="crash-support">
      <button id="crash-diagnostics" type="button" class="text-button">Baixar diagnóstico</button>
      <a id="crash-report" href="#" target="_blank" rel="noopener noreferrer">Reportar um erro</a>
    </div>
    <p id="crash-note" class="crash-note" role="status" aria-live="polite"></p>
  </dialog>`;
}

interface CrashActions {
  recovery: RecoveryControls;
  returnToMenu: () => void;
}

/** Whether a checkpoint can replace the current session after this crash. */
function checkpointApplies(): boolean {
  return view.started && !view.replay;
}

export function bindCrashDialog({
  recovery,
  returnToMenu,
}: CrashActions): void {
  const dialog = $<HTMLDialogElement>("crash-dialog");
  const recover = $<HTMLButtonElement>("crash-recover");
  const menu = $<HTMLButtonElement>("crash-menu");
  const note = $("crash-note");
  let busy = false;

  // The game cannot continue behind this dialog, so Escape must not close it
  // into a frozen battlefield. `closedby="none"` covers current browsers.
  dialog.addEventListener("cancel", (event) => event.preventDefault());
  dialog.addEventListener("close", () => {
    if (crashGuard.crashed) dialog.showModal();
  });

  const show = (report: CrashReport) => {
    const checkpoint = checkpointApplies() ? recovery.summary() : null;
    $("crash-summary").textContent = view.started
      ? "O jogo encontrou um problema inesperado e pausou a partida para evitar mais falhas. O progresso desde o último ponto automático pode ter sido perdido."
      : "O jogo encontrou um problema inesperado. Volte ao menu principal para continuar jogando.";
    $("crash-checkpoint").textContent = checkpoint
      ? `Último ponto de recuperação automático: ${checkpoint}.`
      : checkpointApplies()
        ? "Nenhum ponto automático utilizável está disponível para esta partida."
        : "";
    $("crash-message").textContent = `${report.name}: ${report.message}`;
    $<HTMLAnchorElement>("crash-report").href = bugReportUrl(report);
    recover.hidden = checkpoint === null;
    note.textContent = "";
    if (!dialog.open) dialog.showModal();
    (recover.hidden ? menu : recover).focus();
  };
  crashGuard.onCrash(show);
  // An error during startup, before this dialog existed, is shown now.
  if (crashGuard.report) show(crashGuard.report);

  recover.addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    recover.disabled = menu.disabled = true;
    note.textContent = "Carregando ponto de recuperação…";
    try {
      // The crashed session gives up its claim before the checkpoint loads.
      const failure = await recovery.recover();
      if (failure) {
        note.textContent = `${failure} Volte ao menu principal.`;
        return;
      }
      crashGuard.clear();
      dialog.close();
    } catch {
      note.textContent =
        "Não foi possível carregar o ponto de recuperação. Volte ao menu principal.";
    } finally {
      busy = false;
      recover.disabled = menu.disabled = false;
    }
  });

  menu.addEventListener("click", () => {
    if (busy) return;
    crashGuard.clear();
    dialog.close();
    returnToMenu();
  });

  $("crash-diagnostics").addEventListener("click", () => {
    const report = crashGuard.report;
    if (report) downloadDiagnostics(view.state, report);
  });
}
