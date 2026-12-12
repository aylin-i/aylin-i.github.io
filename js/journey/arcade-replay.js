(() => {
  const dialog = document.querySelector("#chronos-duel-dialog");
  const startButton = dialog.querySelector("#arcade-start");

  function startReplay(opener) {
    if (dialog.open) return;

    const onCancel = (event) => event.preventDefault();
    let completed = false;
    const finishReplay = () => {
      if (completed) return;
      completed = true;
      dialog.removeEventListener("cancel", onCancel);
      if (dialog.open) dialog.close();
      if (opener.isConnected) opener.focus({ preventScroll: true });
    };

    dialog.addEventListener("cancel", onCancel);
    try {
      dialog.showModal();
      window.ArcadeDuel.start({
        onWin: finishReplay,
        onSkip: finishReplay
      });
      startButton.focus({ preventScroll: true });
    } catch (error) {
      dialog.removeEventListener("cancel", onCancel);
      if (dialog.open) dialog.close();
      throw error;
    }
  }

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const trigger = event.target.closest("[data-chronos-replay]");
    if (!trigger) return;

    try {
      startReplay(trigger);
    } catch (error) {
      console.error("Could not start the CHRONOS-9 arcade replay.", error);
    }
  });
})();
