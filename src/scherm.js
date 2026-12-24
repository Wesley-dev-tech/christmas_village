// Als app op een iPhone: de volledige schermhoogte gebruiken, ook als iOS die te laag meet
{
  const app = navigator.standalone || matchMedia('(display-mode: standalone)').matches, iPhone = /iPhone/.test(navigator.userAgent);
  const wortel = document.documentElement;
  // Tekent de app onder de statusbalk? Dan is de veilige rand bovenaan hoog, en legt iOS 26 er zijn waas over (zie bovenlucht.js). Anders begint het scherm al onder de statusbalk en klopt innerHeight
  const veilig = () => { const e = document.createElement('i'); e.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top,0px)'; (document.body || wortel).append(e); const h = parseFloat(getComputedStyle(e).paddingTop) || 0; e.remove(); return h; };
  const meet = () => {
    const onder = veilig() > 20; wortel.classList.toggle('waas', onder);
    if (!onder && innerHeight >= innerWidth) { wortel.style.setProperty('--vol', innerHeight + 'px'); wortel.style.setProperty('--tekort', '0px'); return; }
    const staand = innerHeight >= innerWidth, a = Math.max(screen.width, screen.height), b = Math.min(screen.width, screen.height), vol = Math.max(innerHeight, staand ? a : b);
    wortel.style.setProperty('--vol', vol + 'px'); wortel.style.setProperty('--tekort', vol - innerHeight + 'px');
  };
  if (app && iPhone) {
    wortel.classList.add('app'); meet(); addEventListener('resize', meet);
    addEventListener('orientationchange', () => setTimeout(meet, 300)); addEventListener('pageshow', () => setTimeout(meet, 100));
  }
}
