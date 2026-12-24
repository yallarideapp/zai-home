// Opening screen: once per visit, and only when the first page is the home page.
// This small file loads before the page is drawn, so the splash is there from the
// first frame. It only adds a class: without scripts, or with reduced motion,
// #zai-splash stays hidden and nothing on the page is covered.
// The exit and the banner entrance after it are in src/motion.js.
(function () {
  var root = document.documentElement;
  try {
    var hash = location.hash;
    var home = !hash || hash === '#' || hash === '#/';
    if (!home || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var seen = false;
    // Storage can be blocked (private modes, some frames): then the splash simply shows again.
    try { seen = sessionStorage.getItem('zaihome.splash') === '1'; sessionStorage.setItem('zaihome.splash', '1'); } catch (error) { seen = false; }
    if (seen) return;
    root.classList.add('zai-splashing');
    window.zaiSplashStart = Date.now();
    // Safety: never keep the splash if the shop script fails to start.
    setTimeout(function () {
      if (window.zaiSplashEnd) { window.zaiSplashEnd(true); return; }
      var splash = document.getElementById('zai-splash');
      if (splash) splash.remove();
      root.classList.remove('zai-splashing');
    }, 4500);
  } catch (error) {
    root.classList.remove('zai-splashing');
  }
})();
