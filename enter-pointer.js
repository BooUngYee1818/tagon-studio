(() => {
if (document.getElementById('enter-mouse-pointer')) return;
document.body.insertAdjacentHTML('beforeend',
  `<svg id="enter-mouse-pointer" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="enter-spectrum" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="22" y2="7" spreadMethod="repeat">
      <stop offset="0.0000" stop-color="#ff677d"/>
      <stop offset="0.1429" stop-color="#ffad59"/>
      <stop offset="0.2857" stop-color="#ffe787"/>
      <stop offset="0.4286" stop-color="#54e4a4"/>
      <stop offset="0.5714" stop-color="#55dcf5"/>
      <stop offset="0.7143" stop-color="#8197ff"/>
      <stop offset="0.8571" stop-color="#eb91fa"/>
      <stop offset="1.0000" stop-color="#ff677d"/>
      <animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="22 7" dur="2.2s" repeatCount="indefinite"/>
    </linearGradient>
  </defs>
  <path d="M1.5 1.5 9 4.8h18.7a3 3 0 0 1 3 3v18.4a3.5 3.5 0 0 1-3.5 3.5H16a3.5 3.5 0 0 1-3.5-3.5v-7.6H6.9a3 3 0 0 1-2.9-2.4Z" fill="#25243a" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/>
  <path d="m3.6 4 5.9 2.7h17.6q1.3 0 1.3 1.4v15.8q0 1.4-1.4 1.4h-10q-1.5 0-1.5-1.5v-8H7.6q-1.2 0-1.5-1.2Z" fill="url(#enter-spectrum)" stroke="#242338" stroke-width="1" stroke-linejoin="round"/>
  <path d="M23.3 9.1v3.4q0 1.6-1.6 1.6h-9.5m3.3-3.1-3.4 3.1 3.4 3" fill="none" stroke="#28243a" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M23.3 9.1v3.4q0 1.6-1.6 1.6h-9.5m3.3-3.1-3.4 3.1 3.4 3" fill="none" stroke="#fff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`);
function startEnterPointer() {
  const root = document.documentElement;
  const pointer = document.getElementById('enter-mouse-pointer');
  const motion = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
  const activeClass = 'enter-pointer-active';
  let target = null, active = false, positioned = false, frame = 0;
  let x = 0, y = 0;

  function hide() {
    if (active) root.classList.remove(activeClass);
    active = false;
    target = null;
  }

  function leave() {
    positioned = false;
    hide();
  }

  function paint(element) {
    if (!(element instanceof Element) || element.closest('iframe, object, embed')) {
      hide();
      return;
    }
    if (element !== target) {
      const cursor = getComputedStyle(element).cursor;
      const useEnter = cursor.includes('rainbow-enter') || (active && cursor === 'none');
      if (useEnter) {
        const host = element.closest('dialog[open]') || document.body;
        if (pointer.parentNode !== host) host.append(pointer);
        if (!active) root.classList.add(activeClass);
        active = true;
      } else {
        hide();
      }
      target = element;
    }
    if (active) pointer.style.transform = 'translate3d(' + (x - 2) + 'px,' + (y - 2) + 'px,0)';
  }

  function move(event) {
    if (event.pointerType !== 'mouse' || !motion.matches) {
      leave();
      return;
    }
    x = event.clientX;
    y = event.clientY;
    positioned = true;
    paint(event.target);
  }

  function refresh() {
    if (!positioned || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (positioned) {
        target = null;
        paint(document.elementFromPoint(x, y));
      }
    });
  }

  document.addEventListener('pointermove', move, {capture:true, passive:true});
  document.addEventListener('pointerover', move, {capture:true, passive:true});
  document.addEventListener('pointerout', event => {
    if (!event.relatedTarget || event.relatedTarget.closest?.('iframe, object, embed')) leave();
  }, true);
  document.addEventListener('pointercancel', leave, true);
  window.addEventListener('blur', leave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  document.addEventListener('dragstart', leave, true);
  document.addEventListener('scroll', refresh, {capture:true, passive:true});
  document.addEventListener('toggle', refresh, true);
  document.addEventListener('close', refresh, true);
  window.addEventListener('resize', refresh);
  motion.addEventListener('change', leave);
}
startEnterPointer();
})();
