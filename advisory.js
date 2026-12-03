const advisoryLink = document.querySelector("#advisory-preview");
const advisoryDialog = document.querySelector("#advisory-dialog");
const advisoryImage = advisoryDialog.querySelector("img");
const advisoryScroll = advisoryDialog.querySelector(".advisory-image");

advisoryLink.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || typeof advisoryDialog.showModal !== "function") return;

  event.preventDefault();
  advisoryImage.src = advisoryLink.href;
  advisoryDialog.showModal();
  advisoryScroll.scrollTop = 0;
});

advisoryDialog.addEventListener("click", (event) => {
  if (event.target === advisoryDialog) advisoryDialog.close();
});

advisoryDialog.addEventListener("close", () => {
  advisoryLink.focus({ preventScroll: true });
});
