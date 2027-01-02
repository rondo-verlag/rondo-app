<template>
  <div class="pdf-viewer" ref="container" :style="viewerStyle">
    <div class="pdf-inner" ref="inner" :style="innerStyle"></div>
  </div>
</template>

<script lang="ts">
import { defineComponent, onMounted, onUnmounted, ref, computed, nextTick, watch } from 'vue';
// The legacy build also runs in older web views. With the normal one, fonts fail to load there and chord names are wrong.
import {
  getDocument, GlobalWorkerOptions, RenderingCancelledException,
  type PDFDocumentProxy, type PDFPageProxy, type RenderTask
} from 'pdfjs-dist/legacy/build/pdf.mjs';
import PdfjsWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker';

GlobalWorkerOptions.workerPort = new PdfjsWorker();

// Larger canvases stay empty on older iOS versions
const MAX_CANVAS_PIXELS = 16777216;

interface PageSlot {
  el: HTMLDivElement;
  page: PDFPageProxy;
  // Set while the page is being drawn or is already drawn
  task: RenderTask | null;
}

export default defineComponent({
  name: 'PdfViewer',
  props: { src: { type: String, required: true } },
  emits: ['fullscreen'],
  setup(props, { emit }) {
    const container = ref<HTMLDivElement | null>(null);
    const inner    = ref<HTMLDivElement | null>(null);
    const zoom     = ref(1);
    const panX     = ref(0);
    const naturalHeight = ref(0);

    const viewerStyle = computed(() => ({
      height: naturalHeight.value > 0 ? `${naturalHeight.value * zoom.value}px` : 'auto',
    }));
    const innerStyle = computed(() => ({
      transform: `translateX(${panX.value}px) scale(${zoom.value})`,
      transformOrigin: 'top left',
    }));

    let prevFs = false;
    watch(zoom, z => {
      const fs = z > 1;
      if (fs !== prevFs) { prevFs = fs; emit('fullscreen', fs); }
    });

    // --- Rendering ---

    let currentPdf: PDFDocumentProxy | null = null;
    let slots: PageSlot[] = [];
    let observer: IntersectionObserver | null = null;
    let loadGen = 0;

    const drawPage = async (slot: PageSlot) => {
      slot.task?.cancel();
      const base = slot.page.getViewport({ scale: 1 });
      // Twice the screen resolution, so that the notes stay sharp when zooming in
      const wanted = (container.value?.clientWidth || base.width) / base.width * (window.devicePixelRatio || 1) * 2;
      const viewport = slot.page.getViewport({
        scale: Math.min(wanted, Math.sqrt(MAX_CANVAS_PIXELS / (base.width * base.height))),
      });
      const canvas = document.createElement('canvas');
      canvas.width  = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.cssText = 'display:block;width:100%;height:100%';
      const task = slot.page.render({ canvasContext: canvas.getContext('2d')!, viewport, canvas });
      slot.task = task;
      try {
        await task.promise;
      } catch (e) {
        if (e instanceof RenderingCancelledException) return;
        throw e;
      }
      if (slot.task === task) slot.el.replaceChildren(canvas);
    };

    const clearPage = (slot: PageSlot) => {
      slot.task?.cancel();
      slot.task = null;
      const canvas = slot.el.querySelector('canvas');
      // Frees the memory at once instead of with the next garbage collection
      if (canvas) canvas.width = canvas.height = 0;
      slot.el.replaceChildren();
    };

    const closePdf = () => {
      observer?.disconnect();
      slots.forEach(clearPage);
      slots = [];
      currentPdf?.loadingTask.destroy();
      currentPdf = null;
    };

    const updateHeight = () => { naturalHeight.value = inner.value?.scrollHeight ?? 0; };

    const loadPdf = async () => {
      if (!props.src || !inner.value) return;
      const gen = ++loadGen;
      const pdf = await getDocument({ url: props.src }).promise;
      const pages = await Promise.all(Array.from({ length: pdf.numPages }, (_, i) => pdf.getPage(i + 1)));
      const scrollElement = await container.value?.closest('ion-content')?.getScrollElement();
      if (gen !== loadGen || !inner.value) { pdf.loadingTask.destroy(); return; }

      closePdf();
      currentPdf = pdf;
      // Empty boxes with the size of the pages, drawn when they come close to the screen
      slots = pages.map((page): PageSlot => {
        const { width, height } = page.getViewport({ scale: 1 });
        const el = document.createElement('div');
        el.style.aspectRatio = `${width} / ${height}`;
        return { el, page, task: null };
      });
      inner.value.replaceChildren(...slots.map((slot) => slot.el));
      await nextTick();
      updateHeight();

      const pageObserver = new IntersectionObserver((entries) => entries.forEach((entry) => {
        const slot = slots.find(({ el }) => el === entry.target);
        if (!slot) return;
        if (!entry.isIntersecting) clearPage(slot);
        else if (!slot.task) drawPage(slot);
      }), { root: scrollElement ?? null, rootMargin: '50% 0px' });
      observer = pageObserver;
      slots.forEach(({ el }) => pageObserver.observe(el));
    };

    // --- Touch ---

    const clamp = (px: number, z: number) => {
      const w = container.value?.clientWidth ?? 0;
      return Math.max(w * (1 - z), Math.min(0, px));
    };

    // pinch state
    let tz = 1, tpx = 0, td = 0, tmx = 0;
    // single-touch state (sx/sy also serve as tap-start)
    let sx = 0, sy = 0, spx = 0;
    let dir: 'h' | 'v' | null = null;
    let lastTap = 0, isTap = false;

    function onTouchStart(e: TouchEvent) {
      if (e.touches.length === 2) {
        tz = zoom.value; tpx = panX.value;
        td  = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        tmx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        isTap = false; dir = null;
      } else if (e.touches.length === 1) {
        sx = e.touches[0].clientX; sy = e.touches[0].clientY;
        spx = panX.value; isTap = true; dir = null;
      }
    }

    function onTouchMove(e: TouchEvent) {
      if (e.touches.length === 2) {
        isTap = false; e.preventDefault();
        const d   = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        const mx  = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const nz  = Math.max(1, tz * d / td);
        zoom.value = nz;
        panX.value = clamp(mx - (tmx - tpx) / tz * nz, nz);
      } else if (e.touches.length === 1) {
        const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
        if (Math.abs(dx) > 8 || Math.abs(dy) > 8) isTap = false;
        if (!dir && (Math.abs(dx) > 4 || Math.abs(dy) > 4))
          dir = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
        if (dir === 'h' && zoom.value > 1) { e.preventDefault(); panX.value = clamp(spx + dx, zoom.value); }
      }
    }

    function onTouchEnd(e: TouchEvent) {
      if (e.changedTouches.length !== 1 || e.touches.length || !isTap) return;
      const now = Date.now(), t = e.changedTouches[0];
      if (now - lastTap < 300) {
        if (zoom.value > 1) { zoom.value = 1; panX.value = 0; }
        else { const cx = t.clientX; zoom.value = 2; panX.value = clamp(cx - cx * 2, 2); }
        lastTap = 0;
      } else { lastTap = now; }
    }

    // --- Resize ---

    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    let lastW = 0;
    const ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width);
      if (w === lastW) return;
      lastW = w;
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        zoom.value = 1; panX.value = 0;
        updateHeight();
        // The old drawing stays visible until the new one is ready
        slots.filter((slot) => slot.task).forEach(drawPage);
      }, 150);
    });

    onMounted(async () => {
      const el = container.value!;
      lastW = el.clientWidth;
      ro.observe(el);
      el.addEventListener('touchstart', onTouchStart, { passive: false });
      el.addEventListener('touchmove',  onTouchMove,  { passive: false });
      el.addEventListener('touchend',   onTouchEnd,   { passive: true  });
      await loadPdf();
    });

    onUnmounted(() => {
      ro.disconnect();
      if (resizeTimer) clearTimeout(resizeTimer);
      loadGen++;
      closePdf();
    });

    watch(() => props.src, async () => { zoom.value = 1; panX.value = 0; await loadPdf(); });

    return { container, inner, viewerStyle, innerStyle };
  }
});
</script>

<style scoped>
.pdf-viewer {
  width: 100%;
  background: var(--rondo-paper);
  overflow-x: hidden;
  overflow-y: visible;
  touch-action: pan-y;
}
.pdf-inner {
  width: 100%;
  will-change: transform;
}
</style>
