(() => {
  const projectGrid = document.querySelector(".project-grid");
  const dialog = document.querySelector("#lab-demo-dialog");
  const dialogTitle = document.querySelector("#lab-dialog-title");
  const dialogContent = document.querySelector("#lab-dialog-content");
  const closeButton = dialog.querySelector(".lab-dialog-close");
  let activeDemo = null;
  let invokingButton = null;

  // Restore focus and tear down the demo after the native dialog closes.
  function closeActiveDemo() {
    if (activeDemo) {
      activeDemo.destroy();
      activeDemo = null;
    }
    dialogContent.replaceChildren();
    if (invokingButton) {
      invokingButton.focus();
      invokingButton = null;
    }
  }

  function openDemo(button) {
    invokingButton = button;
    dialogTitle.textContent = button.dataset.demoTitle;
    dialogContent.replaceChildren();
    dialog.showModal();
    closeButton.focus();

    const demos = {
      "exp-01": window.GateLab,
      "exp-02": window.BalloonPop,
      "exp-03": window.LineFollower
    };
    activeDemo = demos[button.dataset.demo];
    if (!activeDemo) {
      throw new Error(`Unknown lab demo: ${button.dataset.demo}`);
    }
    activeDemo.init(dialogContent);
  }

  projectGrid.addEventListener("click", (event) => {
    const button = event.target.closest(".try-demo");
    if (button) {
      openDemo(button);
    }
  });

  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
    }
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
  dialog.addEventListener("close", closeActiveDemo);
})();
