{
  // Live aftelklok naar 25 december, 0 uur lokale tijd
  const twee = n => String(n).padStart(2, '0');
  window.aftellen = (nu = new Date()) => {
    const feest = nu.getMonth() === 11 && (nu.getDate() === 25 || nu.getDate() === 26);
    let kerst = new Date(nu.getFullYear(), 11, 25);
    if (nu > kerst) kerst = new Date(nu.getFullYear() + 1, 11, 25);
    // dagen op de kalender tellen, zodat de overgang naar zomeruur niets verschuift
    let d = Math.floor((Date.UTC(kerst.getFullYear(), 11, 25) - Date.UTC(nu.getFullYear(), nu.getMonth(), nu.getDate(), nu.getHours(), nu.getMinutes(), nu.getSeconds())) / 1000);
    return { feest, d: Math.floor(d / 86400), u: twee(Math.floor(d / 3600) % 24), m: twee(Math.floor(d / 60) % 60), s: twee(d % 60) };
  };
  window.toonKlok = () => {
    const k = window.aftellen();
    document.getElementById('klok').style.display = k.feest ? 'none' : '';
    document.getElementById('aftellen').textContent = k.feest ? 'Vrolijk kerstfeest!' : 'tot Kerstmis';
    for (const n of 'dums') { const e = document.getElementById('k-' + n); if (e.textContent !== String(k[n])) e.textContent = k[n]; }
    return k;
  };
  window.toonKlok(); setInterval(window.toonKlok, 250);
  // Melding als de 3D-bibliotheek niet geladen raakt
  window.laadTimer = setTimeout(() => {
    document.getElementById('melding').textContent = 'De 3D-weergave laadt niet. Controleer je verbinding en herlaad de pagina.';
  }, 20000);
}
