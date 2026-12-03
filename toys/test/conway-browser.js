// Run after rendering: quarto run toys/test/conway-browser.js [screenshot directory]
import { launch, serve } from "../../tools/figure-editor/test/browser/cdp.js";

const output = Deno.args[0];
const server = serve("_site", 4188);
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
  console.log(`PASS ${message}`);
};

try {
  for (const [width, height, scheme] of [[1280, 800, "light"], [1280, 800, "dark"], [701, 800, "light"], [375, 812, "light"], [375, 812, "dark"], [320, 700, "light"]]) {
    const page = await launch({ port: 9341, width, height, scheme });
    try {
      await page.goto("http://127.0.0.1:4188/toys/conway.html");
      await page.waitFor("document.querySelector('#pauseBtn') && document.querySelector('#generation').textContent !== '0'");
      if (width <= 700) {
        await page.eval("document.querySelector('#toggleControls').click()");
      }
      await page.eval("document.querySelector('#pauseBtn').click()");
      const layout = await page.eval(`(() => {
        const nav = document.querySelector('.gol-navigation');
        const panel = document.querySelector('.gol-control-panel');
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
          container: r(document.querySelector('.gol-canvas-container')),
          status: r(document.querySelector('.gol-status-overlay')),
          content: r(document.querySelector('.gol-controls-content')),
          hits: [...nav.querySelectorAll('button')].every(e => {
            const b = e.getBoundingClientRect();
            return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) === e;
          }),
          scrollHidden: getComputedStyle(document.documentElement).overflow === 'hidden' && getComputedStyle(document.body).overflow === 'hidden',
        };
      })()`);
      assert(layout.transparent && layout.hits && layout.scrollHidden, `${width} ${scheme}: transparent controls are reachable without page scrollbars`);
      assert(layout.trapezoids, `${width} ${scheme}: each arrow has a translucent directional trapezoid`);
      assert(layout.nav.right <= width && layout.nav.top < 100, `${width} ${scheme}: navigation is in the top right`);
      assert(layout.panel.right <= layout.nav.left || layout.panel.top >= layout.nav.bottom,
        `${width} ${scheme}: expanded panel does not overlap navigation`);
      const inset = width <= 700 ? 8.5 : 17;
      assert(Math.abs(layout.container.right - layout.notice.right - inset) < 1
        && Math.abs(layout.container.bottom - layout.notice.bottom - inset) < 1,
        `${width} ${scheme}: discovery notice is anchored at the bottom right`);
      assert(layout.info.right <= layout.notice.left || layout.info.bottom <= layout.notice.top,
        `${width} ${scheme}: notice and status do not overlap`);
      if (width <= 700) {
        assert(layout.content.bottom <= layout.status.top,
          `${width} ${scheme}: expanded controls leave the status and notice visible`);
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
      }

      if (width !== 1280 || scheme !== "light") continue;
      const button = await page.eval(`(() => {
        const b = document.querySelector('#moveViewRight').getBoundingClientRect();
        return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
      })()`);
      const image = () => page.eval("document.querySelector('#gameCanvas').toDataURL()");
      const initial = await image();
      await page.eval(`(() => {
        const ctx = document.querySelector('#gameCanvas').getContext('2d');
        const fill = ctx.fillRect;
        window.panPositions = [];
        let nextCell = false;
        ctx.fillRect = function(x, y, w, h) {
          if (w > 100 && h > 100) nextCell = true;
          else if (nextCell) { window.panPositions.push(x); nextCell = false; }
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
      assert(page.errors.length === 0, `no browser errors: ${page.errors.join("; ")}`);
    } finally {
      await page.close();
    }
  }
} finally {
  await server.shutdown();
}
