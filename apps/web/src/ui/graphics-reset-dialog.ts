import Phaser from "phaser";
import { GraphicsReset, type GraphicsStatus } from "../game/graphics-reset";
import { view } from "../game/session";
import { saveRecoveryNow } from "./recovery-ui";

/**
 * The notice shown while the browser resets the graphics (#799). It cannot be
 * dismissed: behind it the battlefield is blank. It closes by itself when the
 * graphics return, or offers a reload if they do not.
 */
function createDialog(): HTMLDialogElement {
  const dialog = document.createElement("dialog");
  dialog.id = "graphics-reset-dialog";
  dialog.className = "graphics-reset-dialog";
  dialog.setAttribute("closedby", "none");
  dialog.setAttribute("aria-labelledby", "graphics-reset-title");
  dialog.setAttribute("aria-describedby", "graphics-reset-note");
  dialog.innerHTML = `<h2 id="graphics-reset-title"></h2>
    <p id="graphics-reset-note"></p>
    <button id="graphics-reload" type="button" class="primary-button" hidden>Recarregar o jogo</button>
    <p id="graphics-reload-note" class="graphics-reset-status" role="status" aria-live="polite"></p>`;
  document.body.append(dialog);
  return dialog;
}

export function bindGraphicsReset(game: Phaser.Game): void {
  const dialog = createDialog();
  const title = dialog.querySelector<HTMLElement>("#graphics-reset-title")!;
  const note = dialog.querySelector<HTMLElement>("#graphics-reset-note")!;
  const reload = dialog.querySelector<HTMLButtonElement>("#graphics-reload")!;
  const reloadNote = dialog.querySelector<HTMLElement>(
    "#graphics-reload-note",
  )!;
  /** Whether this reset paused a running match (and so owes a message). */
  let heldMatch = false;
  let unsavedReloadConfirmed = false;

  const show = (status: GraphicsStatus) => {
    if (status === "running") {
      dialog.close();
      if (heldMatch)
        view.message = "Gráficos restaurados. Pressione Espaço para continuar.";
      heldMatch = false;
      return;
    }
    const stalled = status === "stalled";
    title.textContent = stalled
      ? "Os gráficos não retornaram"
      : "Reiniciando gráficos…";
    note.textContent = stalled
      ? view.started && !view.replay
        ? "O sistema não restaurou os gráficos. Recarregue o jogo para continuar. Sua partida será salva antes; após recarregar, escolha Recuperar partida anterior."
        : "O sistema não restaurou os gráficos. Recarregue o jogo para continuar."
      : heldMatch
        ? "Os gráficos foram reiniciados. Sua partida está pausada e continuará pausada até você retomar."
        : "Os gráficos foram reiniciados. Isso costuma levar alguns segundos.";
    reload.hidden = !stalled;
    reload.textContent = "Recarregar o jogo";
    reloadNote.textContent = "";
    unsavedReloadConfirmed = false;
    if (!dialog.open) dialog.showModal();
    if (stalled) reload.focus();
  };

  const graphics = new GraphicsReset({
    hold: () => {
      heldMatch =
        view.started &&
        !view.paused &&
        !view.replay &&
        view.state.outcome === "playing";
      // A replay is held by the open dialog itself (see MatchLoop).
      if (heldMatch) view.paused = true;
    },
    onChange: show,
  });

  // There is nothing to return to behind this dialog.
  dialog.addEventListener("cancel", (event) => event.preventDefault());
  dialog.addEventListener("close", () => {
    if (graphics.status !== "running") dialog.showModal();
  });

  reload.addEventListener("click", () => {
    // The simulation is intact (only the GPU was lost), so save it as it is
    // now: the regular checkpoint can be up to a minute old.
    const inMatch = view.started && !view.replay;
    if (!inMatch || saveRecoveryNow() || unsavedReloadConfirmed) {
      window.location.reload();
      return;
    }
    unsavedReloadConfirmed = true;
    reload.textContent = "Recarregar sem salvar";
    reloadNote.textContent =
      "Não foi possível salvar esta partida (pode ser uma partida de treino ou a recuperação está em uso em outra janela). Recarregar perderá o progresso desde o último ponto de recuperação.";
  });

  game.renderer.on(Phaser.Renderer.Events.LOSE_WEBGL, () => graphics.lost());
  game.renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, () =>
    graphics.restored(),
  );
}
