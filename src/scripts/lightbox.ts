// Click to enlarge: diagrams, screenshots and Markdown images open in a dialog, fitted to the window.
// Zoom shows the image larger, and the reader scrolls or drags to move around it.
// Both layouts load this file. Pages stay readable if it does not load.

export {}; // A module, so its names do not clash with docs.ts.

const dialog = document.querySelector<HTMLDialogElement>('#lightbox');
const triggerTemplate = document.querySelector<HTMLTemplateElement>('#lightbox-trigger');

if (dialog && triggerTemplate) {
  const stage = dialog.querySelector<HTMLElement>('[data-lightbox-stage]')!;
  const caption = dialog.querySelector<HTMLElement>('#lightbox-caption')!;
  const closeBtn = dialog.querySelector<HTMLButtonElement>('[data-lightbox-close]')!;
  const zoomBtn = dialog.querySelector<HTMLButtonElement>('[data-lightbox-zoom]')!;

  type Source = { kind: 'diagram' | 'shot' | 'image'; box: HTMLElement; alt: string; caption: string };
  let item: HTMLElement | null = null;
  let size = { w: 0, h: 0, upscale: true };
  let zoomed = false;
  let returnTo: HTMLElement | null = null;

  const svgSize = (svg: SVGSVGElement) => {
    const vb = svg.viewBox.baseVal;
    if (vb && vb.width && vb.height) return { w: vb.width, h: vb.height };
    const r = svg.getBoundingClientRect();
    return { w: r.width || 800, h: r.height || 600 };
  };
  const imgSize = (img: HTMLImageElement) => ({
    w: img.naturalWidth || img.width || 1600,
    h: img.naturalHeight || img.height || 1000,
  });

  // Fitted size: the whole image in the stage. Raster images never grow past their own pixels.
  const fitScale = () => {
    const pad = parseFloat(getComputedStyle(stage).paddingLeft) * 2 + 2; // padding and the item border
    const room = { w: stage.clientWidth - pad, h: stage.clientHeight - pad };
    const s = Math.min(room.w / size.w, room.h / size.h);
    return size.upscale ? s : Math.min(s, 1);
  };
  // Zoomed size: diagrams at twice the fitted size, raster images at their own pixels.
  const zoomScale = () => (size.upscale ? fitScale() * 2 : 1);
  const canZoom = () => zoomScale() > fitScale() * 1.15;

  const layout = (focus?: { x: number; y: number }) => {
    if (!item) return;
    const s = zoomed && canZoom() ? zoomScale() : fitScale();
    item.style.width = `${Math.round(size.w * s)}px`;
    item.style.height = `${Math.round(size.h * s)}px`;
    zoomBtn.hidden = !canZoom();
    zoomBtn.setAttribute('aria-pressed', String(zoomed && canZoom()));
    zoomBtn.querySelector('span')!.textContent = zoomed && canZoom() ? 'Fit' : 'Zoom';
    dialog.classList.toggle('is-zoomed', zoomed && canZoom());
    // Keep the point the reader clicked under the pointer. Without a point, centre the image.
    const fx = focus?.x ?? 0.5;
    const fy = focus?.y ?? 0.5;
    stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) * fx;
    stage.scrollTop = (stage.scrollHeight - stage.clientHeight) * fy;
  };

  const build = (src: Source) => {
    const wrap = document.createElement('div');
    wrap.className = `lightbox-item lightbox-${src.kind}`;
    if (src.kind === 'diagram') {
      const svg = src.box.querySelector('svg')!;
      const copy = svg.cloneNode(true) as SVGSVGElement;
      // The copy points at the same gradients and markers as the page diagram. Drop its ids, so ids stay unique.
      copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
      copy.removeAttribute('width');
      copy.removeAttribute('height');
      copy.setAttribute('aria-hidden', 'true');
      wrap.setAttribute('role', 'img');
      wrap.setAttribute('aria-label', src.alt);
      wrap.append(copy);
      size = { ...svgSize(svg), upscale: true };
    } else {
      // Screenshots have a light and a dark image. Copy both: the theme styles show the right one.
      const imgs = [...src.box.querySelectorAll('img')] as HTMLImageElement[];
      imgs.forEach((img) => {
        const copy = img.cloneNode() as HTMLImageElement;
        copy.loading = 'eager';
        copy.removeAttribute('width');
        copy.removeAttribute('height');
        copy.removeAttribute('style');
        wrap.append(copy);
      });
      const shown = imgs.find((i) => i.offsetParent !== null) ?? imgs[0];
      size = { ...imgSize(shown), upscale: false };
    }
    return wrap;
  };

  const open = (src: Source, trigger: HTMLElement) => {
    returnTo = trigger;
    zoomed = false;
    item = build(src);
    stage.replaceChildren(item);
    caption.textContent = src.caption;
    caption.hidden = !src.caption;
    dialog.setAttribute('aria-label', src.alt || 'Enlarged image');
    dialog.showModal();
    closeBtn.focus();
    layout();
  };

  dialog.addEventListener('close', () => {
    stage.replaceChildren();
    item = null;
    returnTo?.focus({ preventScroll: true });
    returnTo = null;
  });
  closeBtn.addEventListener('click', () => dialog.close());
  zoomBtn.addEventListener('click', () => { zoomed = !zoomed; layout(); });
  addEventListener('resize', () => { if (dialog.open) layout(); });

  // A click on the image zooms in at that point, or back out. A click beside it closes the dialog.
  let dragged = false;
  dialog.addEventListener('click', (e) => {
    if (dragged) { dragged = false; return; }
    const t = e.target as Node;
    if (t === dialog || t === stage) { dialog.close(); return; }
    if (!item?.contains(t) || !canZoom()) return;
    const r = item.getBoundingClientRect();
    zoomed = !zoomed;
    layout({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
  });

  // Drag with the mouse to move around a zoomed image. Touch screens scroll the stage natively.
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !dialog.classList.contains('is-zoomed')) return;
    const start = { x: e.clientX, y: e.clientY, left: stage.scrollLeft, top: stage.scrollTop };
    dragged = false;
    e.preventDefault(); // no image drag or text selection
    const move = (m: PointerEvent) => {
      const dx = m.clientX - start.x;
      const dy = m.clientY - start.y;
      // Capture the pointer only once it is a drag, so a plain click still lands on the image.
      if (!dragged && Math.abs(dx) + Math.abs(dy) > 4) {
        dragged = true;
        stage.setPointerCapture(e.pointerId);
        stage.classList.add('is-dragging');
      }
      if (!dragged) return;
      stage.scrollLeft = start.left - dx;
      stage.scrollTop = start.top - dy;
    };
    const up = () => {
      stage.removeEventListener('pointermove', move);
      stage.classList.remove('is-dragging');
      // The click after a drag is swallowed by the click handler. Clear the flag in case no click comes.
      if (dragged) setTimeout(() => { dragged = false; }, 0);
    };
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerup', up, { once: true });
    stage.addEventListener('pointercancel', up, { once: true });
  });

  // Enlarge buttons. A button gives keyboard users a way in. The image itself stays an image for screen readers.
  const attach = (box: HTMLElement, src: () => Source, label: string) => {
    box.classList.add('zoomable');
    const btn = (triggerTemplate.content.firstElementChild as HTMLButtonElement).cloneNode(true) as HTMLButtonElement;
    btn.setAttribute('aria-label', label);
    btn.title = label;
    btn.addEventListener('click', (e) => { e.stopPropagation(); open(src(), btn); });
    box.addEventListener('click', (e) => {
      // Leave clicks on links and controls inside the box alone.
      if ((e.target as Element).closest('a, button, input, select, textarea, summary')) return;
      open(src(), btn);
    });
    box.append(btn);
  };
  const figCaption = (el: Element) => el.closest('figure')?.querySelector('figcaption')?.textContent?.trim() ?? '';
  const skip = '[data-no-zoom], a';

  document.querySelectorAll<HTMLElement>('.diagram-canvas').forEach((box) => {
    if (box.closest(skip) || !box.querySelector('svg')) return;
    const alt = box.getAttribute('aria-label') ?? '';
    attach(box, () => ({ kind: 'diagram', box, alt, caption: figCaption(box) }), 'Enlarge diagram');
  });

  document.querySelectorAll<HTMLElement>('.shot:not(.clip) .shot-frame').forEach((box) => {
    if (box.closest(skip) || !box.querySelector('img')) return;
    const alt = box.querySelector('img')!.alt;
    attach(box, () => ({ kind: 'shot', box, alt, caption: figCaption(box) }), 'Enlarge screenshot');
  });

  // Markdown images in a docs page. Small images, such as icons and badges, stay as they are.
  document.querySelectorAll<HTMLImageElement>('.prose img').forEach((img) => {
    if (img.closest(`${skip}, .figure, .card, .zoomable`)) return;
    const ready = () => {
      if (img.naturalWidth < 160 && img.naturalHeight < 160) return;
      const box = document.createElement('span');
      box.className = 'zoomable-image';
      img.replaceWith(box);
      box.append(img);
      attach(box, () => ({ kind: 'image', box, alt: img.alt, caption: img.title }), 'Enlarge image');
    };
    if (img.complete && img.naturalWidth) ready();
    else img.addEventListener('load', ready, { once: true });
  });
}
