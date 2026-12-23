// Tests für Formklau mit Profil (../formklau/index.html?demo, lädt ../rikoschett/profil.js)
const ROBIN = (farbe = 'rot') => G(`localStorage.setItem('spiele-profil', JSON.stringify({id:'aaaaaaaaaaaa',name:'Robin',farbe:'${farbe}'}))`);
test('Speicher leeren', () => { speicherLeeren(); G(`net = null`); });
test('Formklau: ohne Profil wie heute', () => {
  G(`startMatch('2p')`);
  eq(G(`players[0].name`), 'Spieler 1'); eq(G(`players[0].color`), G(`COLORS[0].c`)); eq(G(`players[1].color`), G(`COLORS[1].c`));
});
test('Formklau: auch ohne Demo gilt das Profil', () => {
  ROBIN('lila');
  try {
    G(`DEMO = false; demoOn = false; startMatch('2p')`);
    eq(G(`players[0].name`), 'Robin');
  } finally { G(`DEMO = true; demoOn = true`); }
});
test('Formklau: Profil – Name und Farbe, Bot in anderer Farbe', () => {
  ROBIN('blau');
  G(`startMatch('bot')`);
  eq(G(`players[0].name`), 'Robin'); eq(G(`players[0].color`), G(`COLORS[0].c`));
  ROBIN('rot');
  G(`startMatch('bot')`);
  eq(G(`players[0].name`), 'Robin'); eq(G(`players[0].color`), G(`PF_TOENE[themeName].rot.c`));
  ok(G(`players[0].color !== players[1].color`), 'gleiche Farbe');
  eq(G(`players[1].color`), G(`PF_TOENE[themeName].blau.c`));
  ok(G(`players[1].name.startsWith('Bot · ')`));
});
test('Formklau: Hell/Dunkel nimmt den passenden Ton der Profilfarbe', () => {
  ROBIN('pink'); G(`startMatch('2p')`);
  const t0 = G(`themeName`), t1 = t0 === 'dark' ? 'light' : 'dark';
  try { G(`applyTheme('${t1}')`); eq(G(`players[0].color`), G(`PF_TOENE['${t1}'].pink.c`)); eq(G(`players[0].ink`), G(`PF_TOENE['${t1}'].pink.ink`)); }
  finally { G(`applyTheme('${t0}')`); }
  eq(G(`players[0].color`), G(`PF_TOENE['${t0}'].pink.c`));
  eq(G(`players[1].color`), G(`COLORS[1].c`), 'Spieler 2 behält Rot');
});
test('Formklau online: heißt der Freund mit Namen, man selbst bleibt „Du“', () => {
  G(`net = { role: 'client', code: 'ABCDE', connected: true, gotSnap: true }; players = [makePlayer(0, false), makePlayer(1, false)]; mode = 'online'; setOnlineNames();
     onNetData({ t: 'pf', l: [['Max', 'gruen'], ['Robin', 'rot']] })`);
  eq(G(`players[0].name`), 'Max'); eq(G(`players[1].name`), 'Du');
  eq(G(`players[0].color`), G(`PF_TOENE[themeName].gruen.c`));
  winnerTest();
  G(`onNetData({ t: 'pf', l: [['X', 'tuerkis'], 7] })`);
  eq(G(`players[0].name`), 'Freund'); eq(G(`players[0].color`), G(`COLORS[0].c`));
  G(`net = null`);
});
// in der Demo (einheitliche Oberfläche) stehen die Ansagen ohne Ausrufezeichen, sonst wie bisher
function winnerTest() {
  const bang = G(`typeof UI_NEU !== 'undefined' && UI_NEU`) ? '' : '!';
  G(`winner = players[1]`); eq(G(`winLine(true)`), 'Du gewinnst' + bang); G(`winner = players[0]`); eq(G(`winLine(true)`), 'Max gewinnt' + bang); G(`winner = null`);
}
test('Formklau online: Gastgeber verteilt die Farben (doppelt → frei)', () => {
  ROBIN('lila');
  G(`window.__out = []; net = { role: 'host', code: 'ABCDE', connected: true, conn: { open: true, send: m => __out.push(m) } }; startMatch('online');
     onNetData({ t: 'pf', p: { id: 'bbbbbbbbbbbb', name: 'Max', farbe: 'lila' } })`);
  eq(G(`__out.filter(m => m.t === 'pf').pop().l`), [['Robin', 'lila'], ['Max', 'rot']]);
  eq(G(`players.map(p => p.name)`), ['Du', 'Max']);
  ok(G(`players[0].color !== players[1].color`));
});
test('Formklau online: Sieg nur mit Sitz, mit Namen; Abbruch nur ohne Meldung', () => {
  G(`winRound(Object.assign(players[0], { wins: 2 }))`);
  eq(G(`Profil.ergebnisseHolen('ABCDE').length`), 0, 'ohne Sitz keine Meldung');
  G(`Profil.setzeSitz('ABCDE', Profil.laden()); startMatch('online'); players[1].wins = 2; winRound(players[1])`);
  const e = G(`Profil.ergebnisseHolen('ABCDE')`);
  eq(e.map(x => x.text), ['Max']); eq(e[0].sieger, ['bbbbbbbbbbbb']); eq(e[0].spiel, 'formklau');
  G(`profilAbbruch()`); eq(G(`Profil.ergebnisseHolen('ABCDE').length`), 0);
  G(`net.gemeldet = false; profilAbbruch(); profilAbbruch()`);
  eq(G(`Profil.ergebnisseHolen('ABCDE').map(x => x.text)`), ['–']);
  G(`net = null; state = 'menu'`);
});
test('Formklau: ohne profil.js läuft das Spiel', () => {
  try {
    G(`PF = null; startMatch('2p')`);
    eq(G(`players[0].name`), 'Spieler 1'); eq(G(`players[0].color`), G(`COLORS[0].c`));
  } finally { G(`PF = window.Profil`); }
});
test('Formklau: Farbtöne aus Apfel, lesbar, unterscheidbar', () => {
  for (const th of ['light', 'dark']) {
    const t = G(`PF_TOENE.${th}`), p = G(`THEMES.${th}.p`), bg = G(`THEMES.${th}.flaeche`);
    eq([t.blau, t.rot], p);
    eq(bg, G(`Apfel.FARBEN.${th}.flaeche`), th + ' Fläche');
    const ks = G('Profil.FARBEN');
    for (const k of ks) {
      eq(t[k].c, G(`Apfel.TOENE.${th}.${k}`), th + ' ' + k + ' wie Apfel.TOENE');
      ok(kontrast(t[k].c, bg) >= 2.2, th + ' ' + k); ok(kontrast(t[k].ink, bg) >= 3, th + ' ' + k + ' ink'); eq(t[k].rgb, G(`Profil.hexRgb('${t[k].c}')`));
    }
    for (const a of ks) for (const b of ks) if (a < b) ok(abstand(t[a].c, t[b].c) >= 20, th + ' ' + a + '/' + b);
  }
});
test('Formklau: Apple-Look (Apfel), nichts mehr vom Rummel', () => {
  const quellen = G(`[...document.querySelectorAll('link[href],script[src]')].map(e => e.getAttribute('href') || e.getAttribute('src'))`);
  ok(!quellen.some(q => /rummel/i.test(q)), 'lädt noch aus rummel/: ' + quellen.join(', '));
  for (const q of ['../rikoschett/thema.js', '../rikoschett/schriften/schriften.css', '../rikoschett/apfel/apfel.css', '../rikoschett/apfel/apfel.js'])
    ok(quellen.includes(q), 'fehlt: ' + q);
  ok(!G(`performance.getEntriesByType('resource').some(r => /rummel|caveat|mali|kalam|permanent-marker/i.test(r.name))`), 'Anfrage an Rummel oder alte Schriften');
  eq(G(`typeof window.Rummel`), 'undefined');
  ok(G(`document.documentElement.classList.contains('apfel')`), 'html.apfel fehlt');
  eq(G(`[...document.querySelectorAll('*')].filter(e => [...e.classList].some(c => /^r-/.test(c))).length`), 0, 'r-*-Klassen');
  eq(G(`[...document.fonts].map(f => f.family).filter(f => /caveat|mali|kalam|permanent/i.test(f))`), [], 'alte Schriften');
  ok(G(`/spiele\.html$/.test(document.querySelector('.a-leiste .a-zurueck').getAttribute('href'))`), 'Zurück zu allen Spielen');
  ok(G(`!!document.querySelector('.a-los #planLos') && !!document.querySelector('#lobby.a-abdunkeln > .a-sheet') && !!document.querySelector('#ende.a-abdunkeln > .a-sheet')`), 'Los-Leiste oder Sheets fehlen');
  eq(G(`UI`), G(`Apfel.SCHRIFT`), 'Schrift auf der Zeichenfläche');
});
test('Formklau: Ende als Sheet, Leiste im Spiel weg, kein Hell/Dunkel-Knopf', () => {
  speicherLeeren();
  G(`startMatch('2p'); menu.hidden = true; players[0].wins = WINS_NEEDED - 1; winRound(players[0]); stateT = 1; syncUi()`);
  ok(!G(`$('ende').hidden`), 'Sheet nicht da');
  eq(G(`$('endeTitel').textContent`), G(`winLine(true)`));
  ok(G(`$('btnZurLobby').hidden`), 'Zur Lobby ohne Online');
  G(`state = 'play'; syncUi()`);
  ok(G(`$('ende').hidden`), 'Sheet bleibt im Spiel');
  ok(G(`$('leiste').classList.contains('away')`), 'Leiste im Spiel nicht weg');
  G(`showMenu(); syncUi()`);
  ok(G(`!$('leiste').classList.contains('away')`), 'Leiste im Menü weg');
  eq(G(`document.querySelectorAll('.theme-toggle').length`), 0, 'Hell/Dunkel-Knopf noch da');
});
// ---- Finger ----
const zeiger = (typ, id, x, y) => G(`cv.dispatchEvent(new PointerEvent('${typ}', { pointerId: ${id}, clientX: ${x}, clientY: ${y}, bubbles: true, cancelable: true, pointerType: 'touch' }))`);
const ab = (id, [x, y]) => zeiger('pointerdown', id, x, y), zug = (id, [x, y]) => zeiger('pointermove', id, x, y), auf = (id, [x, y]) => zeiger('pointerup', id, x, y);
// laufendes Spiel mit festem Pool (Quadrat, T, Linie, L); w × h = Fenstergröße
const mitFinger = (modus, w, h, fn) => {
  const alt = [frame.style.width, frame.style.height];
  frame.style.width = w + 'px'; frame.style.height = h + 'px';
  try {
    G(`net = null; window.__aktiv = Finger.aktiv; Finger.aktiv = () => true; startMatch('${modus}'); menu.hidden = true; lageSync(); fest()`);
    fn();
  } finally {
    G(`for (const id of [...finger.keys()]) fingerAuf(id, 0, 0, true); Finger.aktiv = __aktiv; net = null; showMenu(); fingerT = -Infinity; lageSync(); syncUi()`);
    [frame.style.width, frame.style.height] = alt;
    G(`resize()`);
  }
};
const karteM = i => G(`[L.karten[${i}].x + L.karten[${i}].s / 2, L.karten[${i}].y + L.karten[${i}].s / 2]`);
const mitteVon = q => G(`[L.${q}.x + L.${q}.w / 2, L.${q}.y + L.${q}.h / 2]`);
// Fingerpunkt, bei dem die schwebende Form von Spieler i mit w × h Kästchen auf x, y liegt
const ziel = (i, x, y, w, h) => G(`[L.feld[${i}].x + (${x} + ${w} / 2) * L.feld[${i}].c, L.feld[${i}].y + (${y} + ${h} / 2) * L.feld[${i}].c + (L.kopfueber === ${i} ? -1 : 1) * (HEBEN + ${h} * L.feld[${i}].c / 2)]`);
const feldVon = i => G(`players[${i}].board.join('')`);
test('Finger: Hilfen', () => {
  G(`window.fest = () => { state = 'play'; stateT = 0; poolT = 1e9; pool.forEach((s, i) => { s.p = TETROS[[0, 4, 1, 2][i]].piece; s.t = 0; }); for (const p of players) { p.stealCd = 0; if (p.bot) p.bot.t = 1e9; } }`);
});
test('Finger: Lage passt auf alle Größen, nichts überlappt, Tippflächen mindestens 44, Drehen mindestens 60', () => {
  for (const [w, h] of [[844, 390], [667, 375], [390, 844], [320, 568], [1024, 768], [768, 1024], [932, 430], [568, 320]])
    for (const rand of [{ o: 0, r: 0, u: 0, l: 0 }, w > h ? { o: 0, r: 47, u: 21, l: 47 } : { o: 47, r: 0, u: 34, l: 0 }])
      for (const [zwei, ich] of [[true, 0], [false, 0], [false, 1]]) {
        if (w === 568 && rand.l) continue;   // so kleine Handys haben keine Kamera im Bild
        const L = G(`lageFinger(${w}, ${h}, ${JSON.stringify(rand)}, ${zwei}, ${ich})`), wo = `${w}×${h} ${zwei ? 'zu zweit' : 'Platz ' + ich}`;
        const q = [['pause', { ...L.pause, w: 44, h: 44 }], ['timer', { ...L.timer, h: 5 }]];
        L.feld.forEach((f, i) => q.push(['feld' + i, { x: f.x, y: f.y, w: 4 * f.c, h: 4 * f.c }]));
        L.karten.forEach((k, i) => q.push(['karte' + i, { x: k.x, y: k.y, w: k.s, h: k.s }]));
        for (const k of ['kopf', 'klau', 'leer', 'hand', 'status']) L[k].forEach((r, i) => r && q.push([k + i, r]));
        for (const [n, a] of q) {
          ok(a.x >= rand.l - 0.1 && a.y >= rand.o - 0.1 && a.x + a.w <= w - rand.r + 0.1 && a.y + a.h <= h - rand.u + 0.1, wo + ': ' + n + ' außerhalb');
          if (/klau|leer|karte/.test(n)) ok(a.w >= 44 && a.h >= 44, wo + ': ' + n + ' zu klein');
          if (/hand/.test(n)) ok(a.w >= 60 && a.h >= 60, wo + ': ' + n + ' zu klein');
          for (const [m, b] of q) if (n < m) ok(a.x >= b.x + b.w - 0.1 || b.x >= a.x + a.w - 0.1 || a.y >= b.y + b.h - 0.1 || b.y >= a.y + a.h - 0.1, wo + ': ' + n + ' über ' + m);
        }
        eq(L.hand.filter(Boolean).length, zwei ? 2 : 1, wo);
        if (zwei) eq(L.feld[0].c, L.feld[1].c, wo + ' Felder gleich groß');
      }
});
test('Finger: ziehen, mit zweitem Finger drehen, loslassen setzt', () => {
  for (const [w, h] of [[844, 390], [390, 844]]) mitFinger('bot', w, h, () => {
    const k = karteM(1), z = ziel(0, 0, 1, 2, 3);
    ab(1, k); ok(G(`!!players[0].hand`), 'nimmt nicht sofort');
    zug(1, z); ab(2, [w - 5, 5]); auf(2, [w - 5, 5]);
    eq(G(`[players[0].hand.w, players[0].cx, players[0].cy]`), [2, 0, 1]);
    auf(1, z);
    eq(feldVon(0), '0000010011000100', 'landet nicht, wo die Form schwebt'); eq(G(`players[0].hand`), null);
  });
});
test('Finger: antippen nimmt, Drehknopf dreht, Tipp aufs Feld setzt; daneben bleibt die Form in der Hand', () => mitFinger('bot', 844, 390, () => {
  const tipp = p => { ab(1, p); auf(1, p); };
  tipp(karteM(2)); eq(G(`[players[0].hand.w, players[0].filled]`), [4, 0]);
  tipp(mitteVon('hand[0]')); eq(G(`players[0].hand.w`), 1);
  tipp(G(`[L.feld[0].x + L.feld[0].c * 3.5, L.feld[0].y + L.feld[0].c * 2]`)); eq(feldVon(0), '0001000100010001');
  G(`fest()`); const k = karteM(0); ab(1, k); zug(1, [k[0] + 40, k[1] + 40]); auf(1, [k[0] + 40, k[1] + 40]);
  eq(G(`[players[0].filled, !!players[0].hand]`), [4, true], 'daneben losgelassen');
  tipp(mitteVon('leer[0]')); eq(G(`players[0].filled`), 0, 'Feld leeren');
  G(`players[1].hand = TETROS[0].piece`); tipp(mitteVon('klau[0]')); ok(G(`players[0].hand.stolen && !players[1].hand`), 'Klauen');
}));
test('Finger: Abbruch, Pause und Drehen des Geräts setzen nichts', () => mitFinger('bot', 844, 390, () => {
  const z = ziel(0, 0, 0, 3, 2);
  ab(1, karteM(1)); zug(1, z); zeiger('pointercancel', 1, ...z); eq(G(`[players[0].filled, !!players[0].hand, finger.size]`), [0, true, 0], 'Abbruch');
  G(`players[0].hand = null; fest()`); ab(1, karteM(1)); zug(1, z); G(`pauseZeigen(); syncUi()`);
  ok(!G(`$('pause').hidden`) && G(`pausiert() && $('touch').hidden`), 'Pause nicht da'); auf(1, z); eq(G(`players[0].filled`), 0, 'Pause');
  G(`$('btnWeiter').click(); syncUi()`); ok(G(`$('pause').hidden && !pausiert() && !$('touch').hidden`), 'Weiter');
  G(`players[0].hand = null; fest()`); ab(1, karteM(1)); zug(1, z); frame.style.width = '390px'; frame.style.height = '844px'; G(`lageSync()`); ok(G(`L.hoch`)); auf(1, z); eq(G(`[players[0].filled, !!players[0].hand]`), [0, true], 'Gerät gedreht');
}));
test('Finger zu zweit: Zugrichtung entscheidet, beide gleichzeitig, jeder dreht nur seine Form', () => {
  for (const [w, h] of [[1024, 768], [390, 844]]) mitFinger('2p', w, h, () => {
    const a = karteM(1), b = karteM(2), z0 = ziel(0, 0, 3, 4, 1), z1 = ziel(1, 1, 0, 2, 3);
    ab(1, a); ab(2, b); ab(3, a);
    eq(G(`players.map(p => !!p.hand)`), [false, false], 'nur aufgelegt gehört noch niemandem');
    eq(G(`finger.get(3).art`), 'tot', 'Form ist für den ersten Finger reserviert'); auf(3, a);
    zug(1, z1); zug(2, z0); eq(G(`players.map(p => p.hand.w)`), [4, 3]);
    const d = mitteVon('hand[1]'); ab(3, d); auf(3, d); eq(G(`players.map(p => p.hand.w)`), [4, 2], 'Drehen');
    auf(2, z0); eq(feldVon(0), '0000000000001111'); ok(G(`!!players[1].hand`), 'Spieler 2 zieht nicht weiter');
    auf(1, z1); eq(feldVon(1), G(`players[1].filled`) === 4 ? '0010011000100000' : '', 'Spieler 2 setzt');
    G(`fest()`); const c = karteM(0); ab(1, c); auf(1, c); eq(G(`players.map(p => !!p.hand)`), [false, false], 'Tipp im Pool nimmt zu zweit nichts');
  });
});
test('Finger online: Gast schickt dieselben Nachrichten wie die Maus, auch bevor der Gastgeber antwortet', () => mitFinger('online', 844, 390, () => {
  G(`window.__out = []; net = { role: 'client', code: 'ABCDE', connected: true, gotSnap: true, seq: 0, pending: [], ack: 0, ping: 0, conn: { send: m => __out.push(m), close() {} } }; lageSync(); fest()`);
  ok(G(`L.hand[1] && !L.hand[0]`), 'eigener Platz ist rechts');
  const z = ziel(1, 1, 1, 2, 3);
  ab(1, karteM(1)); ok(!G(`players[1].hand`), 'Gast nimmt erst beim Gastgeber'); zug(1, z); ab(2, [5, 5]); auf(2, [5, 5]); auf(1, z);
  const m = G(`__out.filter(m => m.t === 'a').map(m => m.a)`);
  eq([m[0], m.some(x => x[0] === 'rot'), m[m.length - 2], m[m.length - 1]], [['gr', 1], true, ['to', 1, 2], ['pl']]);
  ok(m.every(x => G(`JSON.stringify(sanitizeAction(${JSON.stringify(x)}))`) === JSON.stringify(x)), 'Gastgeber ließe etwas nicht durch');
  // der Gastgeber rechnet daraus genau das gezeigte Ziel
  G(`net = null; mode = 'online'; fest(); for (const a of ${JSON.stringify(m)}) applyAction(players[1], a)`);
  eq(feldVon(1), '0000001001100010');
}));
test('Finger online: Klau-Punkt geht in der Lage der Maus übers Netz', () => mitFinger('bot', 390, 844, () => {
  const p = G(`insNetz(1, cellCenter(players[1], 2, 1))`).map(Math.round);
  eq(p, G(`[BX[1] + 2.5 * CELL, BOARD_Y + 1.5 * CELL]`));
  eq(G(`ausNetz(1, insNetz(1, [50, 60]))`).map(Math.round), [50, 60]);
}));
test('Finger: nachgemachte Maus nach einer Berührung zählt nicht, Ende nimmt den ersten Tipp nicht an', () => mitFinger('bot', 844, 390, () => {
  const k = karteM(0); ab(1, k); auf(1, k); const hand = G(`JSON.stringify(players[0].hand)`);
  G(`cv.dispatchEvent(new MouseEvent('mousedown', { clientX: ${karteM(1)[0]}, clientY: ${karteM(1)[1]}, button: 0, bubbles: true }))`);
  eq(G(`JSON.stringify(players[0].hand)`), hand); ok(G(`L.finger`), 'Lage springt');
  G(`players[0].wins = WINS_NEEDED - 1; winRound(players[0]); stateT = 1; syncUi(); $('btnNochmal').click()`); eq(G(`state`), 'matchEnd', 'zu früh');
  G(`endeT = -Infinity; $('btnNochmal').click()`); eq(G(`state`), 'count');
}));
test('Finger: danach gilt wieder die Lage der Maus', () => { ok(G(`L === LAGE_MAUS && scale === Math.min(innerWidth / W, innerHeight / H) && $('touch').hidden`)); });
test('Spielabend an einem Gerät: Namen, Farben und Sieger zu zweit; gegen den Bot zählt nicht', () => {
  G(`net = null; Profil.geraetEnde(); Profil.geraetLeute([{ name: 'Anna', farbe: 'lila' }, { name: 'Max', farbe: 'gelb' }])`);
  try {
    G(`startMatch('2p')`); eq(G(`players.map(p => p.name + ' ' + p.farbe)`), ['Anna lila', 'Max gelb']);
    G(`winRound(players[1])`); eq(G(`Profil.geraetLaden().liste.length`), 0, 'eine Runde ist noch kein Sieg');
    G(`players[1].wins = WINS_NEEDED - 1; winRound(players[1])`);
    eq(G(`Profil.geraetStand(Profil.geraetLaden()).map(x => x.name + ' ' + x.punkte)`), ['Max 1', 'Anna 0']);
    G(`startMatch('bot'); players[0].wins = WINS_NEEDED - 1; winRound(players[0])`); eq(G(`Profil.geraetLaden().liste.length`), 1);
  } finally { G(`Profil.geraetEnde(); state = 'menu'`); }
});
test('Maus: „Feld leeren“ beim Gegner leert nicht das eigene Feld', () => {
  try { G(`net = null; startMatch('bot'); state = 'play'; players.forEach(p => { p.board[0] = 1; p.filled = 1; })`);
    const klick = s => G(`(() => { const [x, y] = resetPos(${s}), h = hitTest(x + 5, y + 5); return [h.kind, hitPlayer(h) && hitPlayer(h).i]; })()`);
    eq(klick(1), ['reset', null]); eq(klick(0), ['reset', 0]);
    G(`startMatch('2p'); state = 'play'; mouseSide = 0`); eq(klick(1), ['reset', 1]); } finally { G(`state = 'menu'`); }
});
test('Maus: Rechtsklick beim Ziehen bricht das Ziehen nicht ab', () => {
  try { G(`startMatch('bot'); drag = { pl: players[0], x: 0, y: 0 }; dispatchEvent(new MouseEvent('mouseup', { button: 2 }))`); ok(G(`!!drag`)); G(`dispatchEvent(new MouseEvent('mouseup', { button: 0 }))`); ok(G(`!drag`)); } finally { G(`drag = null; state = 'menu'`); }
});
test('Pool: eine zurückgelegte geklaute Form ist nicht mehr „geklaut“', () => {
  try { G(`startMatch('2p'); state = 'play'; const f = 0; players[0].hand = { ...pool.find(s => s.p).p, stolen: true }; window.__i = pool.findIndex(s => s.p); grab(players[0], __i)`); eq(G(`pool[__i].p.stolen`), false); } finally { G(`state = 'menu'`); }
});
test('Gastgeber im Hintergrund: eine Sekunde Pause ist auch im Spiel eine Sekunde', () => {
  try { G(`startMatch('2p'); state = 'play'; pool.forEach(s => { s.t = 0; }); players[0].stealCd = 3; last = 1000; step(2000, false)`); ok(Math.abs(G(`players[0].stealCd`) - 2) < 0.01, G(`players[0].stealCd`)); } finally { G(`state = 'menu'; last = performance.now()`); }
});
// ---- Bewegung: die Darstellung (O) holt nach, Regeln und Lage gelten sofort ----
// fester Pool, Bild für Bild gezeichnet (ms Millisekunden lang, 120 Bilder/s)
const bewegt = (modus, fn) => {
  try {
    G(`net = null; window.__mm = window.__mm || ruhig; startMatch('${modus}'); menu.hidden = true; lageSync(); state = 'play'; stateT = 0; poolT = 1e9; pool.forEach((s, i) => { s.p = TETROS[[0, 4, 1, 2][i]].piece; s.t = 0; }); players.forEach(p => { p.stealCd = 0; if (p.bot) p.bot.t = 1e9; });
      window.bilder = ms => { for (let t = 0; t < ms; t += 1000 / 120) { update(1 / 120); bildDt = 1 / 120; draw(); } }; O = optikNeu(); bilder(20)`);
    fn();
  } finally { G(`net = null; showMenu(); syncUi()`); }
};
const mitte = i => G(`(() => { const p = players[${i}], q = p.hand || EINS, F = L.feld[${i}]; return [F.x + (p.cx + q.w / 2) * F.c, F.y + (p.cy + q.h / 2) * F.c]; })()`);
const gezeigt = i => G(`[O.pl[${i}].x, O.pl[${i}].y]`), weg = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
test('Bewegung: Nehmen, Bewegen und Drehen gelten sofort, die gezeigte Form kommt nach und liegt dann genau dort', () => bewegt('2p', () => {
  G(`applyAction(players[0], ['gr', 1])`);
  ok(G(`!!players[0].hand`), 'nimmt nicht sofort'); eq(gezeigt(0), G(`[platz(1).x, platz(1).y]`), 'startet nicht auf ihrem Platz im Pool');
  G(`applyAction(players[0], ['to', 0, 3]); applyAction(players[0], ['rot', 1])`);
  eq(G(`[players[0].cx, players[0].cy, players[0].hand.w]`), [0, 1, 2]);
  G(`bilder(16)`); ok(weg(gezeigt(0), mitte(0)) > 40, 'springt'); ok(G(`Math.abs(O.pl[0].w) > 0.5`), 'dreht sich nicht sichtbar');
  G(`bilder(600)`); ok(weg(gezeigt(0), mitte(0)) < 0.5, 'kommt nicht an'); ok(G(`Math.abs(O.pl[0].w) < 0.01 && O.pl[0].fest < 0.01`), 'steht noch schief');
}));
test('Bewegung: geklaute Form gleitet vom Feld des Gegners, geleertes Feld blendet aus, Mischen blendet um', () => bewegt('2p', () => {
  G(`players[1].hand = TETROS[2].piece; bilder(300); steal(players[0]); bilder(16)`);
  ok(G(`!!players[0].hand && !!O.pl[0].flug && O.pl[0].x > W / 2`), 'startet nicht beim Gegner'); G(`bilder(700)`); ok(G(`!O.pl[0].flug`)); ok(weg(gezeigt(0), mitte(0)) < 0.5);
  G(`players[1].board[0] = players[1].board[5] = 1; players[1].filled = 2; bilder(16); resetBoard(players[1])`); eq(feldVon(1), '0'.repeat(16), 'Feld nicht sofort leer');
  G(`bilder(16)`); eq(G(`O.krumen.length`), 2); G(`bilder(1200)`); eq(G(`O.krumen.length`), 0, 'Reste bleiben liegen');
  G(`poolT = 0.012; bilder(24)`); eq(G(`O.slot.map(q => q.art)`), Array(4).fill('wechsel')); G(`bilder(1200)`); ok(G(`O.slot.every(q => q.t >= 1)`));
}));
test('Bewegung: nichts wackelt – kein Überschießen, kein Schütteln, ruhendes Spiel ändert kein Bild', () => bewegt('2p', () => {
  // Bewegen und Drehen: geradewegs ans Ziel, nie darüber hinaus und nie schräg
  G(`applyAction(players[0], ['gr', 1]); applyAction(players[0], ['to', 0, 0]); bilder(900); applyAction(players[0], ['to', 3, 0]); window.zx = L.feld[0].x + (players[0].cx + players[0].hand.w / 2) * L.feld[0].c`);
  const x = [], w = [];
  for (let i = 0; i < 60; i++) { G(`bilder(8)`); x.push(G(`O.pl[0].x - zx`)); w.push(G(`O.pl[0].w`)); }
  ok(x.every(v => v < 0.05), 'schießt über das Ziel: ' + Math.max(...x)); ok(w.every(v => v === 0), 'kippt beim Bewegen');
  G(`applyAction(players[0], ['rot', 1])`); const d = [];
  for (let i = 0; i < 60; i++) { G(`bilder(8)`); d.push(G(`O.pl[0].w`)); }
  ok(d.every(v => v < 0.002), 'schwingt beim Drehen nach: ' + Math.max(...d));
  // Klauen, Leeren, vergebliches Setzen und Setzen: die Felder stehen still (Feld-Stempel immer an derselben Stelle)
  G(`Apfel.guete.fest = true; window.__orte = new Set(); window.__druck = druck; druck = (s, dx = 0, dy = 0, a = 1, z = 1, ...r) => { for (const i of [0, 1]) if (s && s === STEMPEL.get('feld' + i)) __orte.add(dx + ',' + dy + ',' + z); return __druck(s, dx, dy, a, z, ...r); }`);
  try {
    G(`players[1].hand = TETROS[2].piece; bilder(50); steal(players[0]); bilder(300); players[0].board.fill(1); place(players[0]); bilder(300); players[0].board.fill(0); players[1].board[0] = 1; players[1].filled = 1; bilder(16); resetBoard(players[1]); bilder(300); players[0].cx = players[0].cy = 0; place(players[0]); bilder(300)`);
    eq(G(`[...__orte]`), ['0,0,1'], 'Feld bewegt sich');
  } finally { G(`druck = __druck; Apfel.guete.fest = false`); }
  // Ruhe: Klauen bereit, leere Hand, nichts passiert -> zwei Bilder im Abstand einer halben Sekunde sind gleich
  G(`players.forEach(p => { p.hand = null; p.stealCd = 0; }); floats = []; bilder(1200); window.__a = cv.toDataURL(); bilder(130); window.__b = cv.toDataURL(); bilder(370); window.__c = cv.toDataURL()`);
  ok(G(`__a === __b && __b === __c`), 'etwas pulsiert noch');
}));
test('Bewegung: kein Aufblitzen – Bot-Form nie rot, Quadrat dreht nicht, blasse Pool-Form bleibt blass, Menü steht still', () => bewegt('bot', () => {
  G(`window.__rot = 0; window.__pn = drawPasstNicht; drawPasstNicht = (...a) => { __rot++; return __pn(...a); }; window.__hell = []; window.__df = drawFormUm; drawFormUm = (p, x, y, c, w, f, a = 1, ...r) => { __hell.push([p, y, a]); return __df(p, x, y, c, w, f, a, ...r); }`);
  try {
    G(`players[1].board.fill(1); players[1].hand = TETROS[0].piece; bilder(300)`); eq(G(`__rot`), 0, 'Bot-Form rot');
    G(`players[0].board.fill(1); players[0].hand = TETROS[0].piece; bilder(50)`); ok(G(`__rot > 0`), 'beim Menschen fehlt das Rot');
    G(`players[0].hand = players[1].hand = TETROS[0].piece; bilder(50); rotate(players[1], 1)`); eq(G(`O.pl[1].w`), 0, 'Quadrat kreiselt');
    G(`pool.forEach(s => { s.dead = 1; }); bilder(50); window.__alt = pool.map(s => s.p); __hell.length = 0; poolT = 0.012; bilder(200)`);
    const h = G(`__hell.filter(z => __alt.includes(z[0])).map(z => [z[2], z[1]])`); ok(h.length > 0 && h.every(z => z[0] <= 0.31), 'blitzt auf: ' + Math.max(...h.map(z => z[0])));
  } finally { G(`drawPasstNicht = __pn; drawFormUm = __df`); }
  G(`showMenu()`); eq(G(`document.getAnimations().filter(a => a.effect.getTiming().iterations === Infinity).map(a => a.animationName)`), [], 'im Menü läuft etwas endlos');
}));
test('Bewegung: der Finger hält die Form genau dort, wo sie landet', () => mitFinger('bot', 844, 390, () => {
  const z = ziel(0, 0, 0, 3, 2); G(`draw()`); ab(1, karteM(1)); G(`bildDt = 0.008; draw()`); zug(1, z); G(`for (let i = 0; i < 90; i++) draw()`);
  ok(weg(gezeigt(0), mitte(0)) < 1, 'Form schwebt neben ihrem Ziel'); auf(1, z); eq(feldVon(0), '1110010000000000');
}));
test('Bewegung online: der Gegner gleitet beim Gast zwischen den Schnappschüssen, die eigene Form gilt sofort', () => bewegt('online', () => {
  G(`net = { role: 'client', code: 'ABCDE', connected: true, gotSnap: true, seq: 0, pending: [], ping: 0, conn: { send() {}, close() {} } }; lageSync();
    window.snap = (cx, hand, pool0) => ({ t: 's', st: 'play', T: 0, pt: 3, rd: round, ar: 0, wn: -1, ack: 0, P: [['0'.repeat(16), 0, 16, cx, 0, hand, 0, 0], ['0'.repeat(16), 0, 16, 0, 0, ser(TETROS[0].piece), 0, 0]],
      Q: [[pool0, 0], ...[4, 1, 2].map(i => [ser(TETROS[i].piece), 0])], E: [] });
    const f = ser(TETROS[1].piece.w === 4 ? TETROS[0].piece : TETROS[1].piece); applySnap(snap(0, 0, f)); bilder(300); window.vorher = pool[1].p; applySnap(snap(0, f, 0))`);
  eq(gezeigt(0), G(`[platz(0).x, platz(0).y]`), 'Form des Gegners kommt nicht aus dem Pool'); ok(G(`pool[1].p === vorher`), 'unveränderte Form wird jedes Mal neu gebaut');
  G(`bilder(600); applySnap(snap(2, ser(TETROS[0].piece), 0))`); const wege = [];
  for (let i = 0, a = gezeigt(0); i < 24; i++) { G(`bilder(8)`); const b = gezeigt(0); wege.push(weg(a, b)); a = b; }
  ok(Math.max(...wege) < 60 && wege.filter(w => w > 1).length > 6, 'springt: ' + wege.map(w => w.toFixed(0)));
  G(`doAction(players[1], ['mv', 1, 0])`); eq(G(`players[1].cx`), 1, 'eigenes Bewegen wartet');
}));
test('Bewegung reduzieren: alles steht sofort im Endzustand', () => bewegt('2p', () => {
  const alt = G(`window.__r = [ruhigQuery.matches, Apfel.ruhig]; Object.defineProperty(ruhigQuery, 'matches', { value: true, configurable: true }); Apfel.ruhig = () => true; 1`);
  try {
    G(`applyAction(players[0], ['gr', 1]); applyAction(players[0], ['rot', 1]); players[1].board[3] = 1; bilder(8); resetBoard(players[1]); poolT = 0.001; bilder(16)`);
    ok(weg(gezeigt(0), mitte(0)) < 0.01); eq(G(`[O.pl[0].w, O.pl[0].fest, O.krumen.length]`), [0, 0, 0]); ok(G(`O.slot.every(q => q.t >= 1)`), 'Pool blendet noch um');
  } finally { G(`delete ruhigQuery.matches; Apfel.ruhig = __r[1]`); }
}));
// ---- Wechselnde Felder ----
// Runde rd auf Feld a beginnen (0 = 4×4, 1 = Breit, 2 = Winkel, 3 = Ring, 4 = Zacke)
const aufFeld = (a, rd = 2) => G(`(() => { round = ${rd}; do { arenaIdx = -1; startRound(); } while (arenaIdx !== ${a}); })()`);
// Zufall mit festem Anfang: jeder Lauf spielt dieselben Runden
const festerZufall = fn => {
  G(`window.__zufall = Math.random; { let s = 12345; Math.random = () => ((s = Math.imul(s, 1664525) + 1013904223 | 0) >>> 0) / 4294967296; }`);
  try { fn(); } finally { G(`Math.random = __zufall`); }
};
test('Felder: Runde 1 immer 4×4, danach eins der vier anderen, nie zweimal hintereinander, für beide dasselbe', () => {
  const alle = new Set();
  for (let m = 0; m < 12; m++) {
    G(`startMatch('2p')`); eq(G(`[arenaIdx, players[0].open]`), [0, 16], 'Runde 1');
    for (let r = 2, vor = 0; r <= 8; r++) {
      G(`round++; startRound()`);
      const a = G(`arenaIdx`); ok(a >= 1 && a <= 4, 'Runde ' + r + ': Feld ' + a); ok(a !== vor, 'zweimal hintereinander'); vor = a; alle.add(a);
      eq(feldVon(0), feldVon(1)); eq(G(`players.map(p => [p.open, p.filled])`), [[12, 0], [12, 0]]);
    }
  }
  eq(alle.size, 4, 'nicht alle Felder kommen vor'); eq(G(`ARENAS.map(a => a.name)`), ['4×4', 'Breit', 'Winkel', 'Ring', 'Zacke']);
  G(`startMatch('bot')`); eq(G(`arenaIdx`), 0, 'neues Match'); G(`state = 'menu'`);
});
test('Felder: jedes geht auf, und die Tipps stimmen', () => {
  // je Formart [passt hinein, danach geht der Rest noch auf]
  const lagen = G(`ARENAS.map(a => { const m = boardMask([...a.rows.join('')].map(c => c === '#' ? 0 : -1)), o = { auf: solvable(m), tipp: !!a.tipp };
    for (const n of ['Quadrat', 'Linie', 'L', 'T']) { const da = PLACEMENTS.filter(p => TETROS[p.ti].name === n && !(p.mask & m)); o[n] = [da.length > 0, da.some(p => solvable(m | p.mask))]; } return o; })`);
  lagen.forEach((o, a) => {
    ok(o.auf, 'Feld ' + a + ' geht nicht auf');
    const schlecht = ['Quadrat', 'Linie', 'L', 'T'].filter(n => !o[n][1]);
    eq(schlecht, { 2: ['T'], 3: ['Quadrat', 'T'] }[a] || [], 'Feld ' + a); eq(o.tipp, schlecht.length > 0, 'Tipp auf Feld ' + a);
  });
  eq([lagen[2].T[0], lagen[3].T[0], lagen[3].Quadrat[0]], [true, false, false]);
});
test('Felder: gesperrte Kästchen bleiben gesperrt, auch beim Leeren; darauf setzen geht nicht', () => {
  try {
    G(`startMatch('2p')`); aufFeld(3); G(`state = 'play'; players[0].hand = TETROS[0].piece; players[0].cx = players[0].cy = 1; place(players[0])`);
    eq(G(`[players[0].filled, !!players[0].hand]`), [0, true], 'ins Loch gesetzt');
    G(`players[0].hand = TETROS[1].piece.w === 4 ? TETROS[1].piece : rotCW(TETROS[1].piece); players[0].cx = players[0].cy = 0; place(players[0])`);
    eq(G(`players[0].filled`), 4); G(`resetBoard(players[0])`); eq(G(`players[0].board.map(v => v < 0 ? '.' : v).join('')`), '00000..00..00000');
    G(`players[0].board = players[0].board.map(v => v < 0 ? v : 1); players[0].filled = 11; players[0].board[0] = 0; players[0].hand = { cells: [[0, 0]], w: 1, h: 1 }; players[0].cx = players[0].cy = 0; place(players[0])`);
    eq(G(`[state, winner.i]`), ['roundEnd', 0], '12 Kästchen sind ein volles Feld');
  } finally { G(`state = 'menu'`); }
});
test('Felder: Bots aller Stufen bringen jedes Feld zu Ende', () => festerZufall(() => {
  try {
    for (const st of ['leicht', 'mittel', 'schwer', 'experte']) for (let a = 0; a < 5; a++) for (let n = 0; n < 2; n++) {
      G(`mode = 'bot'; players = [makePlayer(0, '${st}'), makePlayer(1, '${st}')]`); aufFeld(a, a ? 2 : 1);
      const t = G(`(() => { state = 'play'; let t = 0; for (; t < 600 && state === 'play'; t += 1 / 30) update(1 / 30); return t; })()`);
      ok(G(`state`) === 'roundEnd', st + ' hängt auf ' + G(`ARENAS[${a}].name`)); eq(G(`winner.board.filter(v => v === 1).length`), a ? 12 : 16);
    }
  } finally { G(`state = 'menu'`); }
}));
test('Felder online: der Gast sieht Feld, Namen und Kästchen des Gastgebers; Unsinn bleibt ohne Folgen', () => {
  try {
    for (const a of [1, 2, 3, 4]) {
      G(`window.__out = []; net = { role: 'host', code: 'ABCDE', connected: true, ack: 0, conn: { open: true, send: m => __out.push(JSON.parse(JSON.stringify(m))) } }; startMatch('online')`); aufFeld(a);
      G(`state = 'play'; sendSnap(); window.__s = __out.filter(m => m.t === 's').pop()`);
      const soll = G(`players.map(p => p.board.join())`);
      G(`net = { role: 'client', code: 'ABCDE', connected: true, seq: 0, pending: [], conn: { send() {}, close() {} } }; players = []; pool = []; arenaIdx = -1; round = 1; onNetData(__s)`);
      eq(G(`players.map(p => p.board.join())`), soll); eq(G(`[arenaIdx, round, players[1].open]`), [a, 2, 12]);
    }
    for (const x of ['99', '-3', '"x"', 'null', '{}']) { G(`onNetData({ ...__s, ar: ${x} }); draw()`); ok(G(`!!ARENAS[arenaIdx]`), 'ar ' + x); }
  } finally { G(`net = null; players = []; pool = []; arenaIdx = -1; showMenu(); syncUi()`); }
});
test('Felder: beim Zählen steht der Tipp auf Winkel und Ring, hochkant zu zweit für beide, und er passt aufs kleinste Handy', () => {
  // alles, was beim Zählen geschrieben wird: [Text, linker und rechter Rand im Fenster, auf dem Kopf]
  const zaehlen = a => {
    aufFeld(a); G(`STEMPEL.clear(); stempelZeit = 0; window.__txt = []; window.__t = text; text = (s, x, y, ...r) => { __t(s, x, y, ...r); const w = ctx.measureText(s).width / 2; __txt.push([s, x === 0 ? L.mx - w : x - w, x === 0 ? L.mx + w : x + w, ctx.getTransform().a < 0]); }`);
    try { G(`lageSync(); drawZaehlen()`); return G(`__txt`); } finally { G(`text = __t`); }
  };
  const da = (a, s) => zaehlen(a).filter(z => z[0] === s);
  try { G(`net = null; startMatch('bot')`); for (const a of [1, 2, 3, 4]) { const t = G(`ARENAS[${a}].tipp || ''`), z = zaehlen(a).map(z => z[0]); ok(z.includes('Runde 2 · ' + G(`ARENAS[${a}].name`)), z.join()); eq(z.length - z.filter(s => /^(\d|Los!|Runde .*)$/.test(s)).length, t ? 1 : 0, z.join()); if (t) ok(z.includes(t)); } } finally { G(`state = 'menu'`); }
  for (const [w, h] of [[320, 568], [390, 844], [844, 390]]) mitFinger('2p', w, h, () => {
    for (const a of [2, 3]) {
      const z = da(a, G(`ARENAS[${a}].tipp`)); eq(z.map(q => q[3]), h > w ? [false, true] : [false], w + '×' + h);
      ok(z.every(q => q[1] >= 16 && q[2] <= w - 16), 'Tipp zu breit: ' + z.map(q => q.slice(1, 3)));
    }
    eq(da(1, G(`FINGER_HILFE[0]`)).length, h > w ? 2 : 1, 'ohne Tipp bleibt die Hilfe');
  });
});
test('Felder: beim Wechsel blenden auch die Kästchen aus, die es im neuen Feld nicht gibt', () => bewegt('2p', () => {
  G(`players[0].board.fill(1); players[0].filled = 16; bilder(50); round = 1`); aufFeld(3); G(`bilder(10)`); eq(G(`O.krumen.length`), 16); G(`bilder(400)`); eq(G(`O.krumen.length`), 0);
}));
test('Stempel: ruhendes Spiel zeichnet nichts neu, ein gesetztes Kästchen nur, was sich ändert', () => bewegt('bot', () => {
  G(`Apfel.guete.fest = true; bilder(800); window.__neu = []; window.__st = stempel; stempel = (n, k, ...r) => { const s = STEMPEL.get(n); if (!s || s.key !== k) __neu.push(n); return __st(n, k, ...r); }`);
  try {
    G(`bilder(200)`); eq(G(`__neu`), []);
    G(`applyAction(players[0], ['gr', 0]); applyAction(players[0], ['to', 0, 0]); applyAction(players[0], ['pl']); bilder(700)`);
    ok(!G(`__neu.includes('grund')`), 'Grund neu gezeichnet'); ok(G(`__neu.includes('feld0') && __neu.includes('kopf0') && !__neu.includes('feld1')`), G(`__neu.join()`));
  } finally { G(`stempel = __st; Apfel.guete.fest = false`); }
}));
test('Stempel: gröber zeichnen mitten im Spiel lässt nie ein Feld fehlen; neue Profilfarbe gilt sofort im Kopf', () => bewegt('bot', () => {
  const da = `['feld0', 'feld1', 'kopf0', 'karte0'].filter(n => STEMPEL.has(n) && !STEMPEL.get(n).da)`;
  try {
    G(`Object.defineProperty(window, 'devicePixelRatio', { value: 2, configurable: true }); resize(); menueBis = -1e9; stempelZeit = 99; draw()`); eq(G(da), [], 'nach neuer Größe fehlt etwas');
    G(`bilder(100); Apfel.guete.stufe = 2; neueAufloesung()`); eq(G(`dpr`), 1); eq(G(da), [], 'umgerechnete Stempel leer'); ok(G(`STEMPEL.get('feld0').cv.width > 50 && STEMPEL.get('feld0').key === null`));
    G(`bilder(300)`); ok(G(`STEMPEL.get('feld0').key !== null`), 'wird nicht nachgezeichnet');
    const k = G(`STEMPEL.get('kopf0').key`); G(`players[0].farbe = 'blau'; bilder(16)`); ok(G(`STEMPEL.get('kopf0').key`) !== k, 'Kopf behält das alte Bild');
  } finally { G(`Apfel.guete.stufe = 0; delete window.devicePixelRatio; resize()`); }
}));
test('Schleife ruht im stillen Menü und wacht bei einer Taste sofort auf', async () => {
  const warte = ms => new Promise(r => setTimeout(r, ms)), zahl = async ms => { G(`__n = 0`); await warte(ms); return G(`__n`); };
  G(`net = null; state = 'menu'; window.__n = 0; window.__step = step; step = (...a) => { __n++; return __step(...a); }`);
  try {
    await warte(300); G(`wach = 0`); await warte(300);   // das Einblenden des Menüs weckt selbst noch einmal
    const still = await zahl(800); ok(still > 0 && still <= 5, 'in 0,8 s ruhend: ' + still);
    G(`dispatchEvent(new KeyboardEvent('keydown', { key: 'F13', code: 'F13' }))`); const wach = await zahl(400); ok(wach > still * 2, 'nach der Taste: ' + wach);
    G(`net = { connected: true }; wach = 0`); const online = await zahl(400); ok(online > still * 2, 'mit Freund: ' + online);
  } finally { G(`net = null; step = __step`); }
});
test('aufräumen', () => { G(`net = null; state = 'menu'`); speicherLeeren(); });
test('Formklau: Menü liegt auf dem Grund mit den Farbflächen', () => {
  ok(G(`getComputedStyle(document.getElementById('menu')).backgroundImage.includes('radial-gradient')`), 'Menü ohne Farbflächen');
});
