{
  // De kalender van het dorp: alles volgt de datum van de bezoeker, elk jaar opnieuw. De service worker leest dit bestand ook, vandaar self
  const twee = n => String(n).padStart(2, '0');
  // naar = waar de klok naartoe telt, groet = op het cadeau, lucht = de tekst van lichtpunten (in een of meer regels), slotlucht = de laatste tekst, bij zijn laatste zin, show = begin en einde van de show, slot = duur en lettergrepen van zijn laatste zin
  const PERIODES = {
    winter: { naar: 'Kerstmis', groet: 'Een cadeau voor jou!', lucht: [['Welkom in het kerstdorp'], ['Welkom in', 'het kerstdorp']], slotlucht: [['Nog even geduld'], ['Nog even', 'geduld']], show: ['De grote show begint', 'Nog even geduld tot Kerstmis'], naam: 'show', stempel: 'Winter', geluid: 'show-winter', slot: [1.64, 8] },
    kerst: { naar: 'Kerstmis', groet: 'Vrolijk kerstfeest!', lucht: [['Vrolijk kerstfeest'], ['Vrolijk', 'kerstfeest']], slotlucht: [['De mooiste\u2002tijd', 'van\u2002het\u2002jaar'], ['De mooiste', 'tijd\u2002van', 'het\u2002jaar']], show: ['De grote kerstshow begint', 'Tot de volgende show!'], naam: 'kerstshow', stempel: 'Kerstmis', geluid: 'show', slot: [1.96, 10] },
    eindejaar: { naar: 'Nieuwjaar', groet: 'Fijne feestdagen!', lucht: [['Fijne feestdagen'], ['Fijne', 'feestdagen']], slotlucht: [['De mooiste\u2002tijd', 'van\u2002het\u2002jaar'], ['De mooiste', 'tijd\u2002van', 'het\u2002jaar']], show: ['De grote show begint', 'Tot de volgende show!'], naam: 'show', stempel: 'Eindejaar', geluid: 'show-eindejaar', slot: [1.96, 10] },
    nieuwjaar: { naar: 'Kerstmis', groet: 'Gelukkig nieuwjaar!', lucht: [['Gelukkig nieuwjaar'], ['Gelukkig', 'nieuwjaar']], slotlucht: [['Een schitterend jaar'], ['Een schitterend', 'jaar']], show: ['De nieuwjaarsshow begint', 'Tot de volgende show!'], naam: 'nieuwjaarsshow', stempel: 'Nieuwjaar', geluid: 'show-nieuwjaar', slot: [1.47, 7] }
  };
  // 1 tot 6 januari (Driekoningen) nieuwjaar, dan winter tot en met 30 november, 1 tot 26 december kerst, daarna eindejaar. Op feestdagen staat er een wens in plaats van de klok
  self.periode = (nu = new Date()) => {
    const m = nu.getMonth(), d = nu.getDate(), jaar = nu.getFullYear(), soort = m === 0 && d <= 6 ? 'nieuwjaar' : m < 11 ? 'winter' : d <= 26 ? 'kerst' : 'eindejaar';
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
    window.toonKlok = () => {
      const nu = new Date(), k = self.aftellen(nu), p = self.periode(nu), stand = p.soort + p.feest;
      if (stand !== was) { was = stand; $('klok').style.display = k.feest ? 'none' : ''; $('klok').setAttribute('aria-label', `Aftelklok tot ${p.naar}`); $('aftellen').textContent = k.feest ? p.groet : `tot ${p.naar}`; }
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
