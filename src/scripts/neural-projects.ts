import { mountNeuralNetwork } from "./neural-network.js";

const DRAG_THRESHOLD = 5;

export function mountNeuralProjects(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>("[data-neural-canvas]")!;
  const surface = root.querySelector<HTMLElement>("[data-neural-input]")!;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("[data-project-node]")];
  const panels = [...root.querySelectorAll<HTMLElement>("[data-project-preview]")];
  const hero = root.closest<HTMLElement>("[data-hero-content]")!;
  const home = root.closest<HTMLElement>("[data-home-explorer]")!;
  const intro = home.querySelectorAll<HTMLElement>("[data-home-intro]");
  const listeners = new AbortController();
  const { signal } = listeners;
  let selected = -1;
  let scene: ReturnType<typeof mountNeuralNetwork> | undefined;
  let heroBounds: DOMRect;
  let projectBounds: DOMRect;
  let labelSizes: { width: number; height: number }[] = [];
  const positions = buttons.map(() => ({ x: NaN, y: NaN }));

  function select(index: number) {
    const switching = selected >= 0 && index >= 0;
    if (selected >= 0) {
      panels[selected].hidden = true;
      buttons[selected].setAttribute("aria-expanded", "false");
    }
    selected = index;
    const expanded = selected >= 0;
    root.toggleAttribute("data-expanded", expanded);
    root.toggleAttribute("data-switching", switching);
    if (expanded) home.dataset.selectedProject = buttons[index].dataset.projectId;
    else delete home.dataset.selectedProject;
    intro.forEach((element) => { element.inert = expanded; });
    if (expanded) {
      buttons[index].setAttribute("aria-expanded", "true");
      panels[index].hidden = false;
      panels[index].querySelector("h2")?.focus({ preventScroll: true });
    }
    scene?.select(index);
  }

  function close(restoreFocus: boolean) {
    if (selected < 0) return;
    const button = buttons[selected];
    select(-1);
    if (restoreFocus) button.focus({ preventScroll: true });
  }

  buttons.forEach((button, index) => {
    button.addEventListener("click", () => {
      if (selected === index) close(false);
      else select(index);
    }, { signal });
    button.addEventListener("focus", () => scene?.setKeyboardFocus(index), { signal });
    button.addEventListener("blur", () => scene?.setKeyboardFocus(-1), { signal });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && selected >= 0) {
      event.preventDefault();
      close(true);
    }
  }, { signal });
  document.addEventListener("click", (event) => {
    if (selected < 0 || !(event.target instanceof Element)) return;
    if (event.target.closest("[data-close-preview]") && panels[selected].contains(event.target)) {
      close(true);
    } else if (event.target !== surface && !panels[selected].contains(event.target) &&
        !buttons.some((button) => button.contains(event.target as Node))) {
      close(panels[selected].contains(document.activeElement));
    }
  }, { signal });

  try {
    scene = mountNeuralNetwork(canvas, {
      onHover(index: number) {
        const isProject = index >= 0 && index < buttons.length;
        root.toggleAttribute("data-neuron-hover", isProject);
        buttons.forEach((button, position) => button.toggleAttribute("data-hover", position === index));
      },
      onProjectPosition(index: number, x: number, y: number, visible: boolean) {
        if (selected >= 0) return;
        if (index === 0) {
          heroBounds = hero.getBoundingClientRect();
          projectBounds = root.getBoundingClientRect();
          labelSizes = buttons.map((button) => ({ width: button.offsetWidth, height: button.offsetHeight }));
        }
        const button = buttons[index];
        const labelInset = Math.min(labelSizes[index].width / 2 + 7, heroBounds.width / 2);
        const withinHero = visible && y > heroBounds.top + 24 && y < heroBounds.bottom - 24 &&
          x > heroBounds.left + labelInset && x < heroBounds.right - labelInset;
        const left = withinHero ? x - heroBounds.left : heroBounds.width * ((index + 0.5) / buttons.length);
        const fallbackRows = heroBounds.width < 540;
        const fallbackTop = projectBounds.top - heroBounds.top + (fallbackRows ? 25 + Math.floor(index / 2) * 44 : 25);
        const fallbackLeft = fallbackRows ? heroBounds.width * (index % 2 === 0 ? 0.25 : 0.75) : left;
        const targetX = Math.round(withinHero ? left : fallbackLeft);
        const labelBottom = projectBounds.bottom - labelSizes[index].height / 2 - 6;
        const targetY = Math.round(withinHero ? Math.min(y, labelBottom) - heroBounds.top : fallbackTop);
        const position = positions[index];
        if (position.x !== targetX) button.style.setProperty("--node-x", `${targetX}px`);
        if (position.y !== targetY) button.style.setProperty("--node-y", `${targetY}px`);
        position.x = targetX;
        position.y = targetY;
        button.toggleAttribute("data-offscreen", !withinHero);
      },
    });
    root.dataset.ready = "";
  } catch (error) {
    canvas.hidden = true;
    console.warn("WebGL project backdrop unavailable", error);
  }

  type Contact = { startX: number; startY: number; x: number; y: number };
  const pointers = new Map<number, Contact>();
  let moved = false;
  let pinchDistance = 0;

  function distanceBetweenPointers() {
    const [first, second] = pointers.values();
    return first && second ? Math.hypot(first.x - second.x, first.y - second.y) : 0;
  }

  surface.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || pointers.size >= 2) return;
    if (pointers.size === 0) moved = false;
    pointers.set(event.pointerId, { startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY });
    surface.setPointerCapture(event.pointerId);
    scene?.setDragging(true);
    if (pointers.size > 1) {
      moved = true;
      pinchDistance = distanceBetweenPointers();
    }
  }, { signal });

  surface.addEventListener("pointermove", (event) => {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) {
      if (event.pointerType !== "touch") scene?.move(event.clientX, event.clientY);
      return;
    }
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    moved ||= Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) >= DRAG_THRESHOLD;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (pointers.size > 1) {
      const distance = distanceBetweenPointers();
      if (distance > 0 && pinchDistance > 0) scene?.zoom(pinchDistance / distance);
      pinchDistance = distance;
    } else if (moved) {
      scene?.rotate(dx, dy);
    }
  }, { signal });

  function finishPointer(event: PointerEvent) {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    pointers.delete(event.pointerId);
    if (pointers.size > 0) return;
    scene?.setDragging(false);
    if (event.type !== "pointerup") return;
    if (event.pointerType !== "touch") scene?.move(event.clientX, event.clientY);
    if (moved || Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) >= DRAG_THRESHOLD) return;
    const index = scene?.pick(event.clientX, event.clientY) ?? -1;
    if (index >= 0 && index !== selected) select(index);
    else close(selected >= 0 && panels[selected].contains(document.activeElement));
  }
  surface.addEventListener("pointerup", finishPointer, { signal });
  surface.addEventListener("pointercancel", finishPointer, { signal });
  surface.addEventListener("lostpointercapture", finishPointer, { signal });
  surface.addEventListener("pointerleave", () => scene?.leave(), { signal });
  surface.addEventListener("wheel", (event) => {
    const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
    if (scene?.zoom(Math.exp(event.deltaY * scale * 0.0014))) event.preventDefault();
  }, { passive: false, signal });
  window.addEventListener("scroll", () => scene?.refresh(), { passive: true, signal });

  function cleanup() {
    listeners.abort();
    scene?.dispose();
    scene = undefined;
    if (selected >= 0) select(-1);
    delete root.dataset.ready;
  }
  window.addEventListener("pagehide", (event) => {
    if (!event.persisted) cleanup();
  }, { signal });
  return cleanup;
}
