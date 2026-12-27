{
  // De kalender van het dorp: alles volgt de datum van de bezoeker, elk jaar opnieuw. De service worker leest dit bestand ook, vandaar self
  const twee = n => String(n).padStart(2, '0');
  // naar = waar de klok naartoe telt, groet = op het cadeau, lucht = de tekst van lichtpunten (in een of meer regels), slotlucht = de laatste tekst, bij zijn laatste zin, show = begin en einde van de show, slot = duur en lettergrepen van zijn laatste zin
  const PERIODES = {
    winter: { naar: 'Kerstmis', groet: 'Een cadeau voor jou!', lucht: [['Welkom in het kerstdorp'], ['Welkom in', 'het kerstdorp']], slotlucht: [['Nog even geduld', 'tot Kerstmis'], ['Nog even', 'geduld tot', 'Kerstmis']], show: ['Een dag in het dorp', 'Nog even geduld tot Kerstmis'], naam: 'show', stempel: 'Winter', geluid: 'film-winter', slot: [1.73, 8] },
    kerst: { naar: 'Kerstmis', groet: 'Vrolijk kerstfeest!', lucht: [['Vrolijk kerstfeest'], ['Vrolijk', 'kerstfeest']], slotlucht: [['De mooiste\u2002tijd', 'van\u2002het\u2002jaar'], ['De mooiste', 'tijd\u2002van', 'het\u2002jaar']], show: ['De grote kerstshow', 'Tot de volgende show!'], naam: 'kerstshow', stempel: 'Kerstmis', geluid: 'film-kerst', slot: [2.13, 10] },
    eindejaar: { naar: 'Nieuwjaar', groet: 'Fijne feestdagen!', lucht: [['Fijne feestdagen'], ['Fijne', 'feestdagen']], slotlucht: [['De mooiste\u2002tijd', 'van\u2002het\u2002jaar'], ['De mooiste', 'tijd\u2002van', 'het\u2002jaar']], show: ['De grote eindejaarsshow', 'Tot de volgende show!'], naam: 'show', stempel: 'Eindejaar', geluid: 'film-eindejaar', slot: [2.13, 10] },
    nieuwjaar: { naar: 'Kerstmis', groet: 'Gelukkig nieuwjaar!', lucht: [['Gelukkig nieuwjaar'], ['Gelukkig', 'nieuwjaar']], slotlucht: [['Een schitterend jaar'], ['Een schitterend', 'jaar']], show: ['De nieuwjaarsshow', 'Tot de volgende show!'], naam: 'nieuwjaarsshow', stempel: 'Nieuwjaar', geluid: 'film-nieuwjaar', slot: [1.65, 7] }
  };
  // 1 tot 6 januari (Driekoningen) nieuwjaar, dan winter tot en met 6 december, 7 tot 26 december kerst, daarna eindejaar. Op feestdagen staat er een wens in plaats van de klok
  self.periode = (nu = new Date()) => {
    const m = nu.getMonth(), d = nu.getDate(), jaar = nu.getFullYear(), soort = m === 0 && d <= 6 ? 'nieuwjaar' : m < 11 || d <= 6 ? 'winter' : d <= 26 ? 'kerst' : 'eindejaar';
    return { soort, jaar, feest: soort === 'nieuwjaar' || soort === 'kerst' && d >= 25, doel: soort === 'eindejaar' ? [jaar + 1, 0, 1] : [jaar, 11, 25], ...PERIODES[soort], ...soort === 'nieuwjaar' && { lucht: PERIODES.nieuwjaar.lucht.map(r => [...r, String(jaar)]) } };
  };
  // Seconden tot nieuwjaar, enkel op 31 december. Anders oneindig ver weg
  self.totMiddernacht = (nu = new Date()) => nu.getMonth() === 11 && nu.getDate() === 31 ? (new Date(nu.getFullYear() + 1, 0, 1) - nu) / 1000 : Infinity;
  self.aftellen = (nu = new Date()) => {
    const p = self.periode(nu), d = p.feest ? 0 : Math.floor((Date.UTC(...p.doel) - Date.UTC(nu.getFullYear(), nu.getMonth(), nu.getDate(), nu.getHours(), nu.getMinutes(), nu.getSeconds())) / 1000); // dagen op de kalender tellen, zodat de overgang naar zomeruur niets verschuift
    return { feest: p.feest, d: Math.floor(d / 86400), u: twee(Math.floor(d / 3600) % 24), m: twee(Math.floor(d / 60) % 60), s: twee(d % 60) };
  };
  if (self.document) {
    const $ = id => document.getElementById(id); let was = '';
    // De wens op een feestdag: twee sierlijke regels, een krul met hulst, met Nieuwjaar het jaartal groot eronder, en sterretjes die fonkelen
    const wens = p => {
      const [een, twee_] = p.groet.replace('!', '').split(' '), nieuw = p.soort === 'nieuwjaar', ster = (x, y, g, w) => `<i style="left:${x}%;top:${y}%;--g:${g}px;--w:-${w}s"></i>`;
      const krul = '<svg class="sier" viewBox="0 0 150 22" aria-hidden="true"><g fill="none" stroke="#ffdc93" stroke-width="1.5" stroke-linecap="round"><path d="M55 12C42 3 28 5 20 11c-5 4-12 3-12-1 0-3 4-4 6-1M95 12c13-9 27-7 35-1 5 4 12 3 12-1 0-3-4-4-6-1"/><path d="M50 14c-9 5-18 5-25 2M100 14c9 5 18 5 25 2" opacity=".7"/></g><path fill="#2a9a5c" stroke="#0c4a2c" stroke-width=".7" d="M74 12c-4-2-5 1-8-1-1-2-4-1-6-4 2-1 2-3 4-4 2 1 4 0 5 2 2 0 4 2 4 4zM76 12c4-2 5 1 8-1 1-2 4-1 6-4-2-1-2-3-4-4-2 1-4 0-5 2-2 0-4 2-4 4z"/><g fill="#d3203a" stroke="#7d1022" stroke-width=".6"><circle cx="71.500" cy="14.500" r="3.200"/><circle cx="78.500" cy="14.500" r="3.200"/><circle cx="75" cy="10" r="3.200"/></g></svg>';
      return `<span class="r">${een}</span> <span class="r">${twee_}</span>${krul}${nieuw ? `<span class="r jaar">${p.jaar}</span>` : ''}${ster(4, 6, 13, 0)}${ster(88, 12, 10, 1.1)}${ster(95, nieuw ? 48 : 58, 13, 2.1)}${ster(0, nieuw ? 52 : 66, 9, 1.6)}${nieuw ? ster(12, 80, 14, .6) + ster(84, 86, 11, 2.7) : ''}`;
    };
    window.toonKlok = () => {
      const nu = new Date(), k = self.aftellen(nu), p = self.periode(nu), stand = p.soort + p.feest;
      if (stand !== was) { was = stand; $('paneel').classList.toggle('wens', k.feest); $('klok').setAttribute('aria-label', `Aftelklok tot ${p.naar}`); $('aftellen').textContent = `tot ${p.naar}`; $('wens').hidden = !k.feest; $('wens').innerHTML = k.feest ? wens(p) : ''; }
      for (const n of 'dums') { const e = $('k-' + n); if (e.textContent !== String(k[n])) e.textContent = k[n]; }
      return k;
    };
    window.toonKlok(); setInterval(window.toonKlok, 250);
    // Melding als de 3D-bibliotheek niet geladen raakt
    window.laadTimer = setTimeout(() => {
      $('melding').textContent = 'De 3D-weergave laadt niet. Controleer je verbinding en herlaad de pagina.';
    }, 20000);
  }
}
