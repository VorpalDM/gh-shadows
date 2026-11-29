const linkPrefix = "#greyhawk-boxed-set-page-";
let documentUrl;
let choosing = false;

function openPage(target, page) {
  target.location.replace(`${documentUrl}#page=${page}`);
}

function readLocalPage(page) {
  const target = window.open("about:blank", "_blank");
  if (!target) return ui.notifications.warn("Allow pop-ups from Foundry to open the boxed-set PDF.");
  target.opener = null;
  if (documentUrl) return openPage(target, page);
  const picker = document.createElement("input");
  picker.type = "file";
  picker.accept = "application/pdf,.pdf";
  choosing = true;
  const cancel = () => {
    choosing = false;
    target.close();
    picker.remove();
  };
  picker.addEventListener("cancel", cancel, { once: true });
  picker.addEventListener("change", () => {
    const pdf = picker.files?.[0];
    if (!pdf) return cancel();
    choosing = false;
    picker.remove();
    documentUrl = URL.createObjectURL(pdf);
    openPage(target, page);
  }, { once: true });
  document.body.append(picker);
  picker.hidden = true;
  picker.click();
}

Hooks.once("ready", () => {
  if (!game.user.isGM) return;
  document.addEventListener("click", event => {
    const link = event.target.closest?.(`a[href^="${linkPrefix}"]`);
    if (!link) return;
    event.preventDefault();
    const page = Number(link.getAttribute("href").slice(linkPrefix.length));
    if (!choosing && Number.isInteger(page) && page >= 1 && page <= 250) readLocalPage(page);
  }, { capture: true });
});
