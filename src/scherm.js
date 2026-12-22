// Als app op een iPhone: de volledige schermhoogte gebruiken, ook als iOS die te laag meet
{
  const app = navigator.standalone || matchMedia('(display-mode: standalone)').matches, iPhone = /iPhone/.test(navigator.userAgent);
  const wortel = document.documentElement;
  const meet = () => {
    const staand = innerHeight >= innerWidth, a = Math.max(screen.width, screen.height), b = Math.min(screen.width, screen.height), vol = Math.max(innerHeight, staand ? a : b);
    wortel.style.setProperty('--vol', vol + 'px'); wortel.style.setProperty('--tekort', vol - innerHeight + 'px');
  };
  if (app && iPhone) {
    wortel.classList.add('app'); meet(); addEventListener('resize', meet);
    addEventListener('orientationchange', () => setTimeout(meet, 300)); addEventListener('pageshow', () => setTimeout(meet, 100));
  }
}
