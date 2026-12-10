// The three entrances use one fictional district and the same hourly bulletin.
window.owlWeather = {
  subscribe(render) {
    const hourMs = 3600000;
    let timer;
    function update() {
      clearTimeout(timer);
      const now = Date.now();
      const hour = Math.floor(now / hourMs);
      const month = new Date(now + 9 * hourMs).getUTCMonth();
      const winter = month === 11 || month < 2;
      let seed = Math.imul(hour ^ (hour >>> 16), 0x45d9f3b);
      seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
      const roll = (seed >>> 0) % 100;
      const changing = winter && roll >= 31 && roll < 46;
      const firstHalf = now % hourMs < hourMs / 2;
      const phase = firstHalf === (roll % 2 === 0) ? 'rain' : 'snow';
      const kind = changing ? phase : winter && roll < 23 ? 'snow' : roll < (winter ? 31 : 28) ? 'rain' : 'clear';
      const windRoll = (seed >>> 12) % 100;
      const wind = windRoll < 20 ? 0 : windRoll < 92 ? 3 : 9;
      const sky = {clear:'맑음', rain:'비', snow:'눈'}[kind];
      const breeze = wind === 0 ? '바람 잔잔' : wind === 3 ? '산들바람' : '강한 바람';
      render({kind, wind, label:'부엉이 가상기상청 · 부엉동  |  '+sky+' · '+breeze});
      timer = setTimeout(update, (changing && firstHalf ? hourMs / 2 : hourMs) - now % hourMs);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
    update();
  }
};
