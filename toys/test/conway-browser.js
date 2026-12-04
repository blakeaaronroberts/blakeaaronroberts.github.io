// Run after rendering: quarto run toys/test/conway-browser.js [screenshot directory] [width]
import { launch, serve } from "../../tools/figure-editor/test/browser/cdp.js";

const output = Deno.args[0];
const server = serve("_site", 4188);
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
  console.log(`PASS ${message}`);
};

try {
  const viewports = [[1280, 800, "light"], [1280, 800, "dark"], [701, 800, "light"], [375, 812, "light"], [375, 812, "dark"], [320, 700, "light"]];
  for (const [index, [width, height, scheme]] of viewports.entries()) {
    if (Deno.args[1] && Number(Deno.args[1]) !== width) continue;
    const page = await launch({ port: 9341 + index, width, height, scheme });
    try {
      await page.goto("http://127.0.0.1:4188/toys/conway.html");
      await page.waitFor("document.querySelector('#pauseBtn') && document.querySelector('#generation').textContent !== '0'");
      await page.eval(`(() => {
        const canvas = document.querySelector('#gameCanvas');
        const context = canvas.getContext('2d');
        const drawImage = context.drawImage;
        window.ambientMapStats = null;
        context.drawImage = function(source, ...args) {
          if (!window.ambientMapStats && source instanceof HTMLCanvasElement && source !== canvas) {
            const pixels = source.getContext('2d').getImageData(0, 0, source.width, source.height).data;
            const channels = [0, 0, 0];
            let alpha = 0;
            for (let i = 0; i < pixels.length; i += 4) {
              channels[0] += pixels[i];
              channels[1] += pixels[i + 1];
              channels[2] += pixels[i + 2];
              alpha += pixels[i + 3];
            }
            window.ambientMapStats = { channels, alpha };
          }
          return drawImage.call(this, source, ...args);
        };
      })()`);
      await page.waitFor("window.ambientMapStats && window.ambientMapStats.alpha > 0", 5000);
      const ambientMapStats = await page.eval("window.ambientMapStats");
      assert(Math.max(...ambientMapStats.channels) > Math.min(...ambientMapStats.channels),
        `${width} ${scheme}: local automata produce a colored ambient field`);
      if (width <= 700) {
        await page.eval("document.querySelector('#toggleControls').click()");
      }
      await page.eval("document.querySelector('#pauseBtn').click()");
      const layout = await page.eval(`(() => {
        const nav = document.querySelector('.gol-navigation');
        const panel = document.querySelector('.gol-control-panel');
        const container = document.querySelector('.gol-canvas-container');
        const surface = getComputedStyle(container);
        const depth = getComputedStyle(container, '::after');
        const notice = document.querySelector('#automatonNotice');
        notice.hidden = false;
        if (!document.querySelector('#automatonNoticeText').textContent) document.querySelector('#automatonNoticeText').textContent = 'Blinker · generation 0';
        const r = e => { const b = e.getBoundingClientRect(); return { left: b.left, top: b.top, right: b.right, bottom: b.bottom }; };
        const n = r(nav), p = r(panel), b = nav.querySelector('button'), s = getComputedStyle(b);
        const shapes = [...nav.querySelectorAll('button')].map(e => getComputedStyle(e, '::before'));
        return {
          nav: n, panel: p,
          transparent: s.backgroundColor === 'rgba(0, 0, 0, 0)' && s.borderTopWidth === '0px',
          trapezoids: shapes.every(s => s.clipPath.startsWith('polygon(') && Number(s.opacity) > 0 && Number(s.opacity) < 1)
            && new Set(shapes.map(s => s.transform)).size === 4,
          notice: r(notice), info: r(document.querySelector('.info-panel')),
          heading: r(document.querySelector('.gol-controls-heading')),
          container: r(container),
          opalWash: (surface.backgroundImage.match(/radial-gradient/g) || []).length === 4,
          depth: depth.content !== 'none' && depth.backgroundImage.includes('radial-gradient')
            && depth.mixBlendMode === 'multiply' && Number(depth.opacity) >= 0.28 && depth.pointerEvents === 'none',
          status: r(document.querySelector('.gol-status-overlay')),
          content: r(document.querySelector('.gol-controls-content')),
          images: [...nav.querySelectorAll('button')].every(e =>
            !e.textContent.trim() && e.querySelector('svg[aria-hidden="true"]')
            && getComputedStyle(e).userSelect === 'none'
            && getComputedStyle(e).webkitTapHighlightColor === 'rgba(0, 0, 0, 0)'),
          hits: [...nav.querySelectorAll('button')].every(e => {
            const b = e.getBoundingClientRect();
            return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) === e;
          }),
          scrollHidden: getComputedStyle(document.documentElement).overflow === 'hidden' && getComputedStyle(document.body).overflow === 'hidden',
        };
      })()`);
      assert(layout.transparent && layout.hits && layout.scrollHidden, `${width} ${scheme}: transparent controls are reachable without page scrollbars`);
      assert(layout.trapezoids, `${width} ${scheme}: each arrow has a translucent directional trapezoid`);
      assert(layout.images, `${width} ${scheme}: arrows are non-selectable graphics without tap highlighting`);
      assert(layout.opalWash, `${width} ${scheme}: background carries four soft, theme-role color washes`);
      assert(layout.depth, `${width} ${scheme}: subtle convex shading uses a non-interactive theme-role overlay`);
      assert(layout.nav.right <= width && layout.nav.top < 100, `${width} ${scheme}: navigation is in the top right`);
      assert(layout.panel.right <= layout.nav.left || layout.panel.top >= layout.nav.bottom,
        `${width} ${scheme}: expanded panel does not overlap navigation`);
      assert(Math.abs(layout.notice.left - layout.heading.left) < 1 && layout.notice.top >= layout.heading.bottom
        && layout.notice.top >= layout.content.bottom,
        `${width} ${scheme}: discovery notice floats below the controls on the left`);
      assert(layout.notice.right <= layout.nav.left || layout.notice.top >= layout.nav.bottom,
        `${width} ${scheme}: notice and navigation do not overlap`);
      if (width <= 700) {
        assert(layout.content.bottom <= layout.status.top,
          `${width} ${scheme}: expanded controls leave the status and notice visible`);
        const collapsed = await page.eval(`(() => {
          document.querySelector('#toggleControls').click();
          const notice = document.querySelector('#automatonNotice');
          notice.hidden = false;
          const heading = document.querySelector('.gol-controls-heading').getBoundingClientRect();
          const nav = document.querySelector('.gol-navigation').getBoundingClientRect();
          const b = notice.getBoundingClientRect();
          return b.top >= heading.bottom && (b.right <= nav.left || b.top >= nav.bottom);
        })()`);
        assert(collapsed, `${width} ${scheme}: collapsed controls leave the notice clear of navigation`);
        if (output && width === 375) await page.shot(`${output}/conway-${width}-${scheme}-collapsed.png`);
        await page.eval("document.querySelector('#toggleControls').click()");
      }
      if (output) await page.shot(`${output}/conway-${width}-${scheme}.png`);

      if (width === 320) {
        const reachable = await page.eval(`(() => {
          const content = document.querySelector('.gol-controls-content');
          content.scrollTop = content.scrollHeight;
          const area = content.getBoundingClientRect();
          const button = document.querySelector('#pauseBtn').getBoundingClientRect();
          return button.top >= area.top && button.bottom <= area.bottom;
        })()`);
        assert(reachable, "narrow-screen settings remain scrollable to the bottom");
      }

      if (width === 375 && scheme === "light") {
        const target = await page.eval(`(() => {
          const b = document.querySelector('#moveViewDown').getBoundingClientRect();
          return { x: b.left + b.width / 2, y: b.top + b.height / 2, id: 1 };
        })()`);
        const image = () => page.eval("document.querySelector('#gameCanvas').toDataURL()");
        const before = await image();
        await page.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [target] });
        await page.sleep(200);
        const early = await image();
        await page.sleep(200);
        const later = await image();
        await page.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await page.sleep(120);
        const stopped = await image();
        await page.sleep(120);
        assert(before !== early && early !== later && stopped === await image(),
          "touch hold moves continuously and stops on release");
        assert(await page.eval("getSelection().toString() === ''"), "touch hold does not select arrow text");
        assert(await page.eval("document.activeElement !== document.querySelector('#moveViewDown')"),
          "touch does not leave a direction button focused");
        const notice = await page.eval(`(() => {
          const b = document.querySelector('#showDiscovery').getBoundingClientRect();
          return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
        })()`);
        await page.click(notice.x, notice.y);
        await page.sleep(850);
        const visible = await page.eval(`(() => {
          const notice = document.querySelector('#automatonNotice').getBoundingClientRect();
          const nav = document.querySelector('.gol-navigation').getBoundingClientRect();
          return document.querySelector('#toggleControls').getAttribute('aria-expanded') === 'false'
            && (notice.right <= nav.left || notice.top >= nav.bottom)
            && (document.querySelector('#automatonNoticeText').textContent.includes('current match')
              || document.querySelector('#automatonNoticeText').textContent.includes('last seen'));
        })()`);
        assert(visible, "mobile discovery navigation remains visible and clear of the D-pad");
        if (output) await page.shot(`${output}/conway-${width}-${scheme}-discovery.png`);
      }

      if (width !== 1280 || scheme !== "light") continue;
      const expected = await page.eval(`(async () => {
        const { patterns } = await import('../assets/js/life-patterns.js');
        const name = document.querySelector('#automatonNoticeText').textContent.split(' · ')[0];
        const pattern = patterns.find(item => item.name === name);
        const runs = JSON.parse(sessionStorage.getItem('toys-simulations-v1'));
        const seen = runs.at(-1).automataSeen[pattern.id];
        return { current: seen.lastGeneration === Number(document.querySelector('#generation').textContent), cells: seen.cells };
      })()`);
      const noticeButton = await page.eval(`(() => {
        const ctx = document.querySelector('#gameCanvas').getContext('2d');
        const stroke = ctx.strokeRect;
        window.discoveryRects = [];
        ctx.strokeRect = function(x, y, width, height) {
          window.discoveryRects.push({ x, y, width, height });
          return stroke.call(this, x, y, width, height);
        };
        const b = document.querySelector('#showDiscovery').getBoundingClientRect();
        return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
      })()`);
      await page.click(noticeButton.x, noticeButton.y);
      await page.sleep(850);
      const located = await page.eval(`(() => {
        const b = document.querySelector('#gameCanvas').parentElement.getBoundingClientRect();
        const rect = window.discoveryRects.at(-1);
        return {
          rect,
          centered: rect && Math.abs(rect.x + rect.width / 2 - b.width / 2) < 2
            && Math.abs(rect.y + rect.height / 2 - b.height / 2) < 2,
          current: document.querySelector('#automatonNoticeText').textContent.includes('current match, generation'),
          historical: document.querySelector('#automatonNoticeText').textContent.includes('last seen in generation'),
          collapsed: document.querySelector('#toggleControls').getAttribute('aria-expanded') === 'false',
        };
      })()`);
      assert(located.centered && located.collapsed && (expected.current ? located.current : located.historical),
        `clicking a discovery centers and highlights its current match or last-seen location: ${JSON.stringify(located)}`);
      if (output) await page.shot(`${output}/conway-${width}-${scheme}-discovery.png`);
      if (expected.current) {
        const xs = expected.cells.map(([x]) => x), ys = expected.cells.map(([, y]) => y);
        assert(Math.abs(located.rect.width / located.rect.height
          - (Math.max(...xs) - Math.min(...xs) + 1) / (Math.max(...ys) - Math.min(...ys) + 1)) < 0.001,
          "the highlighted current match uses the latest observed shape");
      }
      await page.eval("document.querySelector('#showDiscovery').click()");
      await page.send("Emulation.setDeviceMetricsOverride", { width: 1270, height: height - 40, deviceScaleFactor: 1, mobile: false });
      await page.sleep(200);
      const afterResize = await page.eval("window.discoveryRects.length");
      await page.sleep(200);
      assert(await page.eval("window.discoveryRects.length") === afterResize,
        "resizing during discovery navigation clears the old highlight");
      await page.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      await page.sleep(200);
      await page.eval("document.querySelector('#pauseBtn').click(); document.querySelector('#showDiscovery').focus()");
      await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", text: "\r", unmodifiedText: "\r", windowsVirtualKeyCode: 13 });
      await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
      const pausedGeneration = await page.eval("document.querySelector('#generation').textContent");
      await page.sleep(300);
      const pauseState = await page.eval(`({
        pause: document.querySelector('#pauseBtn').textContent,
        action: document.querySelector('#discoveryAction').textContent,
        generation: document.querySelector('#generation').textContent,
        focused: document.activeElement.id
      })`);
      assert(pauseState.pause === 'Resume' && pauseState.action === 'Resume' && pauseState.generation === pausedGeneration,
        `keyboard activation pauses the simulation and offers Resume: ${JSON.stringify({ pausedGeneration, ...pauseState })}`);
      await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", text: "\r", unmodifiedText: "\r", windowsVirtualKeyCode: 13 });
      await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
      assert(await page.eval("document.querySelector('#pauseBtn').textContent === 'Pause' && document.querySelector('#discoveryAction').textContent === 'Show on board'"),
        "keyboard activation resumes the simulation");
      await page.eval("document.querySelector('#pauseBtn').click()");
      await page.sleep(850);
      const button = await page.eval(`(() => {
        const b = document.querySelector('#moveViewRight').getBoundingClientRect();
        return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
      })()`);
      const image = () => page.eval("document.querySelector('#gameCanvas').toDataURL()");
      const initial = await image();
      await page.eval(`(() => {
        const canvas = document.querySelector('#gameCanvas');
        canvas.addEventListener('pointerdown', e => { window.testPointerId = e.pointerId; }, { once: true });
        window.initialPixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      })()`);
      await page.mouse("mouseMoved", 500, 500, { buttons: 0 });
      await page.mouse("mousePressed", 500, 500);
      const differences = await page.eval(`(() => {
        const canvas = document.querySelector('#gameCanvas');
        const bounds = canvas.parentElement.getBoundingClientRect();
        const cell = Math.min(bounds.width / 32, bounds.height / 32);
        const columns = Math.round(bounds.width / cell), rows = Math.round(bounds.height / cell);
        const gridCols = Math.ceil(columns * 1.5), gridRows = Math.ceil(rows * 1.5);
        const compare = () => {
          const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
          let changed = 0;
          for (let i = 0; i < data.length; i += 4) {
            if (data[i] !== window.initialPixels[i] || data[i + 1] !== window.initialPixels[i + 1] || data[i + 2] !== window.initialPixels[i + 2]) changed++;
          }
          return changed / (data.length / 4);
        };
        const move = (dx, dy) => canvas.dispatchEvent(new PointerEvent('pointermove', {
          pointerId: window.testPointerId, clientX: 500 - dx * cell, clientY: 500 - dy * cell,
        }));
        move(gridCols / 2, 0); const halfX = compare();
        move(gridCols, 0); const fullX = compare();
        move(0, gridRows / 2); const halfY = compare();
        move(0, gridRows); const fullY = compare();
        return { halfX, fullX, halfY, fullY, gridCols, gridRows };
      })()`);
      await page.mouse("mouseReleased", 500, 500);
      assert(differences.halfX > 0.02 && differences.halfY > 0.02
        && differences.fullX < 0.001 && differences.fullY < 0.001,
        `world and major guides wrap after 1.5 visible widths and heights: ${JSON.stringify(differences)}`);
      await page.eval(`(() => {
        const ctx = document.querySelector('#gameCanvas').getContext('2d');
        const clear = ctx.clearRect;
        const fill = ctx.fillRect;
        window.panPositions = [];
        let nextCell = false;
        ctx.clearRect = function(...args) {
          nextCell = true;
          return clear.apply(this, args);
        };
        ctx.fillRect = function(x, y, w, h) {
          if (nextCell) { window.panPositions.push(x); nextCell = false; }
          return fill.call(this, x, y, w, h);
        };
      })()`);
      await page.mouse("mouseMoved", button.x, button.y, { buttons: 0 });
      await page.mouse("mousePressed", button.x, button.y);
      await page.sleep(200);
      const early = await image();
      await page.sleep(300);
      const later = await image();
      await page.mouse("mouseReleased", button.x, button.y);
      const positions = await page.eval("window.panPositions");
      await page.sleep(180);
      const stopped = await image();
      await page.sleep(150);
      assert(initial !== early && early !== later, "holding a button continues to move the paused board");
      assert(new Set(positions).size >= 6, "movement is rendered across multiple intermediate positions");
      assert(stopped === await image(), "movement stops after release");

      await page.click(button.x, button.y);
      await page.sleep(220);
      const tapped = await image();
      assert(tapped !== stopped, "a short click moves the board");
      await page.eval("document.querySelector('#moveViewRight').focus()");
      await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: " ", code: "Space", windowsVirtualKeyCode: 32 });
      await page.sleep(180);
      const buttonKeyEarly = await image();
      await page.sleep(180);
      const buttonKeyLater = await image();
      await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: " ", code: "Space", windowsVirtualKeyCode: 32 });
      assert(buttonKeyEarly !== tapped && buttonKeyLater !== buttonKeyEarly,
        "holding Space on a focused navigation button continues to move");
      await page.eval("document.querySelector('#gameCanvas').focus()");
      await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowLeft", code: "ArrowLeft", windowsVirtualKeyCode: 37 });
      await page.sleep(180);
      const keyEarly = await image();
      await page.sleep(180);
      const keyLater = await image();
      await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowLeft", code: "ArrowLeft", windowsVirtualKeyCode: 37 });
      assert(keyEarly !== buttonKeyLater && keyLater !== keyEarly, "holding a canvas arrow key continues to move");
      await page.sleep(100);
      const beforeDrag = await image();
      await page.drag([500, 500], [515, 500]);
      assert(await image() !== beforeDrag, "dragging moves the board by sub-cell distances");
      const beforeWheel = await image();
      await page.wheel(500, 500, 4);
      await page.sleep(80);
      assert(await image() !== beforeWheel, "small wheel movements move the board");
      const setupMs = await page.eval(`(() => {
        const start = performance.now();
        const slider = document.querySelector('#gridSize');
        slider.value = '128';
        slider.dispatchEvent(new Event('input', { bubbles: true }));
        return performance.now() - start;
      })()`);
      await page.waitFor("Number(document.querySelector('#generation').textContent) >= 1", 15000);
      assert(true, `largest grid advances after resizing (${Math.round(setupMs)}ms setup)`);
      const rectanglesAfterReset = await page.eval("window.discoveryRects.length");
      await page.sleep(150);
      assert(await page.eval("window.discoveryRects.length") === rectanglesAfterReset,
        "starting a new simulation clears the previous discovery highlight");
      assert(page.errors.length === 0, `no browser errors: ${page.errors.join("; ")}`);
    } finally {
      await page.close();
    }
  }
} finally {
  await server.shutdown();
}
