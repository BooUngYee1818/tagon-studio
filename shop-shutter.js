(() => {
  'use strict';
  const landing = document.querySelector('[data-shop-landing]');
  const shopLink = document.querySelector('.shop-nav-link');
  if (!landing && !shopLink) return;

  const closedKey = 'tagon-shutter-arrival';
  const hit = 0.88;
  const total = 1.53;
  let audio, clip, source, overlay, navigateTimer;
  function soundEnabled() {
    try { return localStorage.getItem('keystudio-sound-enabled') !== 'false'; }
    catch { return true; }
  }
  function buildClip(context) {
    // Each slat gives a short mechanical knock. The bottom rail rings on impact.
    const rate = 32000;
    const buffer = context.createBuffer(1, Math.ceil(total * rate), rate);
    const out = buffer.getChannelData(0);
    const tau = Math.PI * 2;
    let phase = 0, lastNoise = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / rate;
      const noise = Math.random() * 2 - 1;
      if (t < hit) {
        const f = t / hit;
        phase += (12 + 14 * Math.min(1, f * 2)) / rate;
        const pulse = Math.exp(-6 * (phase % 1));
        const rasp = 0.36 * (noise - lastNoise) + 0.64 * Math.sin(tau * 247 * t);
        const edge = Math.min(1, t * 34, (hit - t) * 70);
        out[i] = edge * (0.19 * pulse * rasp + 0.022 * noise + 0.038 * Math.sin(tau * 76 * t));
      } else {
        const s = t - hit;
        const thud = Math.exp(-48 * s) * (0.27 * Math.sin(tau * 88 * s) + 0.11 * noise);
        const bell = 0.17 * Math.exp(-8 * s) * Math.sin(tau * 1390 * s)
          + 0.07 * Math.exp(-14 * s) * Math.sin(tau * 2965 * s);
        out[i] = (thud + bell) * Math.min(1, s * 750, (total - t) * 70);
      }
      lastNoise = noise;
    }
    return buffer;
  }
  function play() {
    if (!soundEnabled()) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      audio ||= new Audio();
      // Resume inside the initiating click, before leaving the typing page.
      if (audio.state !== 'running') audio.resume().catch(() => {});
      clip ||= buildClip(audio);
      if (source) source.stop();
      source = audio.createBufferSource();
      source.buffer = clip;
      source.connect(audio.destination);
      source.start();
    } catch { /* Navigation and animation also work without audio. */ }
  }
  function cleanUp() {
    clearTimeout(navigateTimer);
    overlay?.remove();
    overlay = null;
    if (source) { try { source.stop(); } catch {} source = null; }
  }
  window.addEventListener('pagehide', cleanUp);

  if (shopLink) {
    let entering = false, checking;
    // The publisher puts the open flag before the embedded product artwork.
    // Read just the start of the actual destination, including on hosts that ignore Range.
    function checkEntrance() {
      if (checking) return checking;
      checking = (async () => {
        const response = await fetch(shopLink.href, {headers:{Range:'bytes=0-1023'},cache:'no-cache',signal:AbortSignal.timeout(1800)});
        if (!response.ok || !response.body) return false;
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let head = '';
        try {
          while (head.length < 1024 && !head.includes('<title>')) {
            const {value,done} = await reader.read();
            if (done) break;
            head += decoder.decode(value.subarray(0,1024),{stream:true});
          }
          const state = head.match(/<meta name="tagon-shop-state" content="([^"]+)">/)?.[1];
          if (state === 'open') return true;
          const hour = 3600000;
          const now = Date.now();
          return now >= Date.parse(state + 'T08:00:00+09:00') &&
            (now + 9 * hour) % (24 * hour) >= 8 * hour;
        } finally { reader.cancel().catch(()=>{}); }
      })().catch(()=>false);
      const current = checking;
      current.finally(()=>setTimeout(()=>{if(checking===current) checking=null;},5000));
      return checking;
    }
    shopLink.addEventListener('pointerenter',checkEntrance);
    shopLink.addEventListener('focus',checkEntrance);
    window.addEventListener('pageshow',()=>{entering=false;});
    shopLink.addEventListener('click', async event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (entering || overlay) return;
      entering = true;
      const destination = shopLink.href;
      if (soundEnabled()) {
        try { const Audio=window.AudioContext||window.webkitAudioContext; audio ||= new Audio(); audio.resume().catch(()=>{}); } catch {}
      }
      if (await checkEntrance()) { location.assign(destination); return; }
      overlay = document.createElement('div');
      overlay.className = 'shop-departure';
      overlay.setAttribute('aria-hidden', 'true');
      const door = document.createElement('div');
      door.className = 'shop-door is-closing';
      if (Date.now() < Date.parse('2026-12-15T08:00:00+09:00')) {
        const notice = document.createElement('div');
        notice.className = 'lease-note';
        notice.innerHTML = '<strong>임대문의</strong><b class="lease-contact">010-2345-65780</b><span class="opening-date">2026년 12월 15일 안으로<br><b>오픈 예정</b></span>';
        door.insertAdjacentHTML("beforeend", "<div class=\"shop-graffiti\" aria-hidden=\"true\"><i class=\"graffiti-tag tag-large\">TAG<span>ON</span></i><i class=\"graffiti-tag tag-switch\">SW<span>ITCH</span></i><i class=\"graffiti-tag tag-keys\">KEY<span>S</span></i><i class=\"graffiti-tag tag-owl\">BOO<span>!</span></i><i class=\"graffiti-tag tag-studio\">STUDIO</i><i class=\"graffiti-tag tag-scratch\">tap tap</i></div>");
        door.append(notice);
      }
      const rails = document.createElement('div');
      rails.className = 'shop-rails';
      overlay.append(door, rails);
      document.body.append(overlay);
      play();
      navigateTimer = setTimeout(() => {
        try { sessionStorage.setItem(closedKey, String(Date.now())); } catch {}
        location.assign(destination);
      }, total * 1000);
    });
    return;
  }

  const door = landing.querySelector('.shop-door');
  let arrivingClosed = false;
  try {
    const age = Date.now() - Number(sessionStorage.getItem(closedKey));
    arrivingClosed = age >= 0 && age < 30000;
    sessionStorage.removeItem(closedKey);
  } catch {}
  if (!arrivingClosed) door.classList.add('is-closing');
  const replay = landing.querySelector('[data-replay]');
  replay.hidden = false;
  replay.addEventListener('click', () => {
    door.classList.remove('is-closing');
    void door.offsetWidth;
    door.classList.add('is-closing');
    play();
  });
})();

