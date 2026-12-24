// Het dorp volgt de echte tijd: dag, schemer of nacht, met de zon van vandaag. De uren schuiven dus mee met het seizoen
// Een gewoon script, geen module: de laadpagina heeft het nodig voor het dorp zelf geladen is. Zo volgen beide dezelfde klok
(() => {
const RAD = Math.PI / 180, glad = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// In onze tijdzone rekenen we met de zon boven Balen, elders met het midden van de tijdzone van het toestel. Een plaats vragen we nooit
function plaats(nu) { const winter = -new Date(nu.getFullYear(), 0, 1).getTimezoneOffset() / 60; return { breed: 51.2, lang: winter === 1 ? 5.2 : winter * 15 }; }
// zonsopgang en zonsondergang in minuten na middernacht, op de klok van het toestel
function zonTijden(nu) {
  const { breed, lang } = plaats(nu), dag = Math.round((new Date(nu.getFullYear(), nu.getMonth(), nu.getDate(), 12) - new Date(nu.getFullYear(), 0, 0, 12)) / 864e5), g = 360 / 365.24 * (dag - 81) * RAD;
  const verschil = 9.87 * Math.sin(2 * g) - 7.53 * Math.cos(g) - 1.5 * Math.sin(g), helling = 23.45 * Math.sin(g) * RAD, b = breed * RAD; // tijdsvereffening in minuten, en hoe hoog de zon staat
  const half = Math.acos((Math.sin(-.833 * RAD) - Math.sin(b) * Math.sin(helling)) / (Math.cos(b) * Math.cos(helling))) / RAD * 4, midden = 720 - lang * 4 - verschil - new Date(nu.getFullYear(), nu.getMonth(), nu.getDate(), 12).getTimezoneOffset();
  return { op: midden - half, onder: midden + half };
}
// twee sferen en hoe ver we ertussen zitten: het licht verschuift zo geleidelijk, zoals buiten
function dagdeel(nu = new Date()) {
  const m = nu.getHours() * 60 + nu.getMinutes() + nu.getSeconds() / 60, { op, onder } = zonTijden(nu); let van, naar, u;
  if (m < (op + onder) / 2) { if (m < op) [van, naar, u] = ['nacht', 'schemer', glad(op - 60, op - 10, m)]; else [van, naar, u] = ['schemer', 'dag', glad(op + 10, op + 65, m)]; }
  else if (m < onder) [van, naar, u] = ['dag', 'schemer', glad(onder - 65, onder - 10, m)]; else [van, naar, u] = ['schemer', 'nacht', glad(onder + 10, onder + 60, m)];
  return { van, naar, u, naam: u < .5 ? van : naar };
}
self.zonTijden = zonTijden; self.dagdeel = dagdeel; self.deel = dagdeel().naam;
document.documentElement.dataset.deel = self.deel;
})();
