/* Ventana transparente: el usuario arrastra un rectángulo y se envía al proceso principal. */

const bridge = window.asistenteDesktop;
const box = document.getElementById("box");
const shade = document.getElementById("shade");
const hint = document.getElementById("hint");

let startX = 0;
let startY = 0;
let dragging = false;

function paint(x1, y1, x2, y2) {
  const left = Math.min(x1, x2);
  const top = Math.min(y1, y2);
  const width = Math.abs(x2 - x1);
  const height = Math.abs(y2 - y1);
  box.style.left = `${left}px`;
  box.style.top = `${top}px`;
  box.style.width = `${width}px`;
  box.style.height = `${height}px`;
  box.style.display = width > 2 || height > 2 ? "block" : "none";
  shade.style.display = "none";
  hint.style.display = "none";
}

window.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  dragging = true;
  startX = event.clientX;
  startY = event.clientY;
  paint(startX, startY, startX, startY);
});

window.addEventListener("pointermove", (event) => {
  if (!dragging) return;
  paint(startX, startY, event.clientX, event.clientY);
});

window.addEventListener("pointerup", (event) => {
  if (!dragging) return;
  dragging = false;
  const x = Math.min(startX, event.clientX);
  const y = Math.min(startY, event.clientY);
  const width = Math.abs(event.clientX - startX);
  const height = Math.abs(event.clientY - startY);
  if (width < 6 || height < 6) {
    bridge?.captureCancel();
    return;
  }
  bridge?.captureSelected({ x, y, width, height });
});

window.addEventListener("pointercancel", () => {
  dragging = false;
  bridge?.captureCancel();
});

window.addEventListener("blur", () => {
  if (!dragging) return;
  dragging = false;
  bridge?.captureCancel();
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") bridge?.captureCancel();
});
