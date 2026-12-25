/* StreifenKompass – Web-App. Daten: data.js (window.SK) */
(function () {
  'use strict';
  var D = window.SK, TB = D.tb, UI = D.ui;
  var $view = document.getElementById('view');
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('sk_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('sk_' + k, JSON.stringify(v)); } catch (e) {} }
  };

  // ---------- helpers
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function eur(n) { return n.toLocaleString('de-DE') + ' €'; }
  function icon(name, color, size) {
    size = size || 40;
    var p = D.icons[name] || '';
    return '<span class="ico" style="background:' + color + ';width:' + size + 'px;height:' + size + 'px"><svg viewBox="0 0 24 24" width="' + Math.round(size * .6) + '" height="' + Math.round(size * .6) + '">' + p + '</svg></span>';
  }
  var CHEV_DOWN = '<svg width="14" height="9" viewBox="0 0 14 9"><path d="M1.5 1.5L7 7l5.5-5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var EXT = '<svg width="14" height="14" viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function badges(t) {
    var b = '';
    if (t.p) b += '<span class="bd pk">' + t.p + ' Pkt</span>';
    if (t.v) b += '<span class="bd fv">FV ' + esc(t.v) + '</span>';
    return '<div class="bds">' + b + '</div>';
  }
  function toast(msg) {
    var t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 1500);
  }
  function copy(txt) { copyText(txt, 'TB ' + txt + ' kopiert'); }
  // Variante aus dem amtlichen Text ableiten (für Steigerungen)
  function variant(t) {
    var s = t.t, v = [];
    if (/länger als 1 Stunde/.test(s)) v.push('> 1 Std.');
    if (/länger als 3 Stunden/.test(s)) v.push('> 3 Std.');
    if (/länger als 15 Minuten/.test(s)) v.push('> 15 Min.');
    if (/mehr als 2 bis zu 4 Monate/.test(s)) v.push('2–4 Monate');
    if (/mehr als 4 bis zu 8 Monate/.test(s)) v.push('4–8 Monate');
    if (/mehr als 8 Monate/.test(s)) v.push('> 8 Monate');
    if (/bereits einer Entscheidung/.test(s)) v.push('1 Voreintragung');
    if (/bereits mehreren Entscheidungen/.test(s)) v.push('mehrere Voreintragungen');
    if (/Fußgängerverkehr\/Fahrradverkehr/.test(s)) v.push('Fußgänger/Radfurt');
    if (/behinderten|behindert/.test(s)) v.push('Behinderung');
    if (/gefährdeten|gefährdet \+\)/.test(s)) v.push('Gefährdung');
    if (/belästigten/.test(s)) v.push('Belästigung');
    if (/wesentlich beeinträchtigt/.test(s) && /Fahrzeug, wodurch/.test(s)) v.push('Sicherheit wesentl. beeinträchtigt');
    if (/Es kam zum Unfall/.test(s)) v.push('Unfall');
    return v.join(' + ');
  }
  // Index: Kurztitel je TB
  var LABEL = {}, CATOF = {};
  D.cats.forEach(function (c) {
    (c.g || []).forEach(function (g) {
      if (!LABEL[g.m]) { LABEL[g.m] = g.l; CATOF[g.m] = c.id; }
      g.s.forEach(function (s) { if (!LABEL[s]) { LABEL[s] = g.l; CATOF[s] = c.id; } });
    });
  });
  // ---------- Gültigkeit nach Datum (automatische Umstellung, z. B. E-Scooter ab 01.03.2027)
  var HEUTE = (function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); })();
  function inRange(g) { return !g || ((!g[0] || HEUTE >= g[0]) && (!g[1] || HEUTE <= g[1])); }
  function valid(nr) { return inRange(D.gueltig && D.gueltig[nr]); }
  function neueRegelnGeladen(ab) { var G = D.gueltig || {}; return Object.keys(G).some(function (n) { return G[n][0] && G[n][0] >= ab; }); }
  D.cats.forEach(function (c) {
    if (c.h2 && HEUTE >= c.h2[0]) c.h = c.h2[1];
    if (!c.g) return;
    c.g = c.g.filter(function (g) { return valid(g.m); });
    c.g.forEach(function (g) { g.s = g.s.filter(valid); });
  });
  D.check.forEach(function (c) { c.items = c.items.filter(function (it) { return inRange(it[2]); }); });
  if (D.kab) D.kab.forEach(function (s) { s.i = s.i.filter(function (it) { return inRange(it[2]); }); });
  var tp = D.tempo;
  tp.io.forEach(function (pair, i) { LABEL[pair[0]] = 'Tempo innerorts ' + tp.bands[i] + ' km/h (Z. 274)'; LABEL[pair[1]] = 'Tempo innerorts ' + tp.bands[i] + ' km/h (§ 3 StVO)'; CATOF[pair[0]] = CATOF[pair[1]] = 'tempo'; });
  tp.ao.forEach(function (pair, i) { LABEL[pair[0]] = 'Tempo außerorts ' + tp.bands[i] + ' km/h (Z. 274)'; LABEL[pair[1]] = 'Tempo außerorts ' + tp.bands[i] + ' km/h (§ 3 StVO)'; CATOF[pair[0]] = CATOF[pair[1]] = 'tempo'; });
  function labelOf(nr) { return LABEL[nr] || (D.lbl && D.lbl[nr]) || TB[nr].t; }
  function fullLabel(nr) { var g = groupOf(nr); var v = g && g.g.m !== nr ? variant(TB[nr]) : ''; return labelOf(nr) + (v ? ' – ' + v : ''); }
  function shortOf(nr, isSub) {
    if (!isSub) return labelOf(nr);
    var v = variant(TB[nr]); return v ? v : labelOf(nr);
  }
  // Eltern-Gruppe eines TB
  function groupOf(nr) {
    for (var i = 0; i < D.cats.length; i++) { var c = D.cats[i]; if (!c.g) continue;
      for (var j = 0; j < c.g.length; j++) { var g = c.g[j]; if (g.m === nr || g.s.indexOf(nr) >= 0) return { c: c, g: g }; } }
    return null;
  }

  // ---------- favorites, recent
  function favs() { return LS.get('favs', ['137600', '123624', '112454']); }
  function isFav(nr) { return favs().indexOf(nr) >= 0; }
  function toggleFav(nr) { var f = favs(), i = f.indexOf(nr); if (i >= 0) f.splice(i, 1); else f.unshift(nr); LS.set('favs', f.slice(0, 12)); return i < 0; }

  // ---------- rows
  function row(nr, isSub, label) {
    var t = TB[nr];
    var lbl = label || shortOf(nr, isSub);
    return '<button class="row" data-go="#/tb/' + nr + '"><div class="rl"><div class="tb">' + nr + newTag('#/tb/' + nr) + '</div><div class="tt">' + (isSub ? '<span class="vtag">' + esc(lbl) + '</span>' : esc(lbl)) + '</div></div>' +
      '<div class="rr"><div class="eur">' + eur(t.e) + '</div>' + badges(t) + '</div></button>';
  }
  function groupRow(g, openSet) {
    var open = openSet[g.m];
    var h = '<div class="rowwrap' + (open ? ' isopen' : '') + '">' + row(g.m, false, g.l);
    if (g.s.length) h += '<button class="xb' + (open ? ' open' : '') + '" data-x="' + g.m + '" aria-label="Steigerungen ' + (open ? 'zuklappen' : 'aufklappen') + '">' + CHEV_DOWN + '<span class="xn">+' + g.s.length + '</span></button>';
    else h += '<span class="xsp"></span>';
    h += '</div>';
    if (g.s.length && open) h += '<div class="subs">' + g.s.map(function (s) { return row(s, true); }).join('') + '</div>';
    return h;
  }

  // ---------- views
  var openSets = {};
  var tabs = [
    ['Tatbestände', '#/'], ['Straftaten', '#/straf'], ['Spezialrecht', '#/sp'], ['Rechner', '#/rechner'], ['Mehr', '#/mehr']
  ];
  function renderTabbar(active) {
    document.getElementById('tabbar').innerHTML = tabs.map(function (t) {
      return '<button class="tab' + (t[0] === active ? ' on' : '') + '" data-go="' + t[1] + '"><svg width="26" height="26" viewBox="0 0 24 24">' + D.tab[t[0]] + '</svg>' + t[0] + '</button>';
    }).join('');
  }
  function nav(back, backHref, right) {
    return '<div class="nav">' + (back ? '<button class="back" data-back="' + (backHref || '#/') + '">' + UI.BACK + ' ' + esc(back) + '</button>' : '<span></span>') + (right || '') + '</div>';
  }

  function vHome(q) {
    var f = favs().filter(function (n) { return TB[n]; });
    var h = '<div class="big"><div class="bigtitle">Tatbestände</div><div class="stand">BKat · ' + esc(D.kba) + '</div></div>' +
      '<label class="search">' + UI.SEARCH + '<input id="q" type="search" inputmode="search" autocomplete="off" placeholder="TB-Nr., Stichwort, z. B. Handy" value="' + esc(q || '') + '"><button class="x" id="qx" ' + (q ? '' : 'hidden') + '>✕</button></label><div id="res"></div>';
    $view.innerHTML = h;
    var input = document.getElementById('q');
    input.addEventListener('input', function () { drawResults(input.value); document.getElementById('qx').hidden = !input.value; history.replaceState(null, '', input.value ? '#/?q=' + encodeURIComponent(input.value) : '#/'); });
    document.getElementById('qx').addEventListener('click', function (e) { e.preventDefault(); input.value = ''; input.dispatchEvent(new Event('input')); input.focus(); });
    drawResults(q || '');
    document.getElementById('res').addEventListener('click', function (e) { if (e.target.closest('[data-go]') && input.value.trim()) addRecent(input.value); });
    function drawResults(q) {
      var r = document.getElementById('res');
      if (!q.trim()) {
        var x = '';
        if (LS.get('seenVer', '') !== D.version) x += '<div class="newsbar"><button data-go="#/neu"><b>Neu in Version ' + esc(D.version) + '</b><small>' + D.log[0][2].length + ' Neuerungen – ansehen</small></button><button class="nx" id="nbx" aria-label="Ausblenden">✕</button></div>';
        x += '<div class="quick"><button data-go="#/kontrolle">' + icon('auto', '#0A63D9', 30) + '<span>Verkehrs&shy;kontrolle' + newTag('#/kontrolle') + '<small>Schritt für Schritt</small></span></button><button data-go="#/waffen">' + icon('messer', '#3A3A3C', 30) + '<span>Waffenrecht' + newTag('#/waffen') + '<small>Einstufung per Fragen</small></span></button></div>';
        var rc = recents();
        if (rc.length) x += '<div class="sect">Letzte Suchen</div><div class="chips">' + rc.map(function (r) { return '<button class="chip" data-q="' + esc(r) + '">' + esc(r) + '</button>'; }).join('') + '<button class="chip clr" id="rclr">Löschen</button></div>';
        if (f.length) x += '<div class="sect">Favoriten</div><div class="favs">' + f.map(function (n) { return '<button class="fav" data-go="#/tb/' + n + '"><div class="tb">' + n + '</div><div class="ft">' + esc(fullLabel(n)) + '</div><div class="fe">' + eur(TB[n].e) + '</div></button>'; }).join('') + '</div>';
        x += '<div class="sect">Kategorien</div><div class="grid">' + D.cats.map(function (c) {
          var n = c.tempo ? 20 : c.g.reduce(function (a, g) { return a + 1 + g.s.length; }, 0);
          return '<button class="cat" data-go="#/kat/' + c.id + '">' + icon(c.i, c.c, 34) + '<span>' + esc(c.n) + '<br><small>' + n + ' TB</small></span></button>';
        }).join('') + '</div>' + footer();
        r.innerHTML = x;
        r.querySelectorAll('[data-q]').forEach(function (b) { b.addEventListener('click', function () { input.value = b.getAttribute('data-q'); input.dispatchEvent(new Event('input')); }); });
        var rcl = document.getElementById('rclr'); if (rcl) rcl.addEventListener('click', function () { LS.set('recent', []); drawResults(''); });
        var nbx = document.getElementById('nbx'); if (nbx) nbx.addEventListener('click', function () { LS.set('seenVer', D.version); drawResults(''); });
        return;
      }
      var hits = search(q), topics = searchTopics(q), top = '', fix = null;
      if (!hits.length && !topics.length) { fix = correct(q); if (fix) { hits = search(fix); topics = searchTopics(fix); } }
      if (fix && (hits.length || topics.length)) top = '<div class="hint"><b>Ähnliche Treffer</b>Kein genauer Treffer für „' + esc(q) + '“ – Tippfehler berücksichtigt.</div>';
      if (topics.length) top += '<div class="grp">Spezialrecht &amp; Straftaten</div><div class="list">' + topics.slice(0, 8).map(function (x) { return '<button class="lk" data-go="' + x.href + '"><div><b>' + esc(x.t) + '</b><small>' + esc(x.s) + '</small></div><span class="chev">' + UI.CHEV + '</span></button>'; }).join('') + '</div>';
      r.innerHTML = top + (hits.length ? '<div class="grp">' + hits.length + ' Treffer</div><div class="list">' + hits.slice(0, 60).map(function (n) { return row(n, false, fullLabel(n)); }).join('') + '</div>' + (hits.length > 60 ? '<div class="foot">Nur die ersten 60 Treffer – Suche verfeinern.</div>' : '')
        : (topics.length ? '' : '<div class="empty">Kein Treffer in der App.<br><small>Die App enthält eine Auswahl häufiger Tatbestände. Vollständig: KBA-Tatbestandskatalog.</small></div>'));
    }
  }
  function norm(s) { return s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9,./ ]/g, ' '); }
  var IDX = null;
  function buildIdx() {
    IDX = Object.keys(TB).map(function (n) {
      var c = CATOF[n], cat = D.cats.filter(function (x) { return x.id === c; })[0];
      return { n: n, s: norm(n + ' ' + labelOf(n) + ' ' + TB[n].t + ' ' + (TB[n].b || '') + ' ' + (cat ? cat.n + ' ' + cat.s : '')) };
    });
  }
  function search(q) {
    if (!IDX) buildIdx();
    var words = norm(q).split(/\s+/).filter(Boolean);
    var res = IDX.filter(function (x) { return matchAll(words, x.s); });
    res.sort(function (a, b) { var p = function (x) { return (x.n.indexOf(q.trim()) === 0 ? 0 : 2) + (LABEL[x.n] && norm(LABEL[x.n]).indexOf(words[0]) >= 0 ? 0 : 1); }; return p(a) - p(b) || a.n.localeCompare(b.n); });
    return res.filter(function (x) { return valid(x.n) || x.n === q.trim(); }).map(function (x) { return x.n; });
  }
  var TIDX = null;
  function searchTopics(q) {
    if (!TIDX) {
      TIDX = D.sp.map(function (t) {
        var txt = [t.name, t.kurz, t.kurzref, t.merk].concat((t.begriffe || []).map(function (b) { return b.join(' '); }))
          .concat((t.faelle_list || []).map(function (f) { return f.join(' '); })).concat((t.recht || []).map(function (r) { return r[0] + ' ' + r[1]; }));
        if (t.faelle) Object.keys(t.faelle).forEach(function (k) { t.faelle[k].forEach(function (r) { txt.push(r.join(' ').replace(/<[^>]+>/g, '')); }); });
        return { t: t.name, s: 'Spezialrecht · ' + t.scope, href: '#/sp/' + t.id, x: norm(txt.join(' ')) };
      }).concat(D.skr.reduce(function (acc, sk) {
        var cur = null, n = -1;
        acc.push({ t: sk.title, s: 'Skript · ' + sk.thema + ' · ' + sk.art, href: '#/skript/' + sk.id, x: norm(sk.title + ' ' + sk.sub + ' ' + sk.thema) });
        sk.blocks.forEach(function (b) {
          if (b[0] === 'h') { n++; cur = { t: b[1].replace(/^\d+\.\s*/, ''), s: 'Skript · ' + sk.title, href: '#/skript/' + sk.id + '/' + n, x: norm(b[1]) }; acc.push(cur); return; }
          if (!cur) return;
          var txt = b[0] === 't' ? b[1].concat([].concat.apply([], b[2])).join(' ') : b[0] === 'ul' || b[0] === 'ol' ? b[1].join(' ') : b.slice(1).join(' ');
          cur.x += ' ' + norm(txt);
        });
        return acc;
      }, [])).concat(D.straf.map(function (st) {
        return { t: st.para + ' ' + st.title, s: 'Straftat · ' + st.strafe, href: '#/straf/' + st.id, x: norm(st.para + ' ' + st.title + ' ' + st.merk.join(' ') + ' ' + (st.hinweis || '')) };
      }));
    }
    var words = norm(q).split(/\s+/).filter(function (w) { return w.length > 1; });
    if (!words.length || /^\d+$/.test(q.trim())) return [];
    return TIDX.filter(function (x) { return matchAll(words, x.x); });
  }
  function footer() {
    return '<div class="foot">Datenstand ' + fmtDate(D.stand) + ' · Version ' + esc(D.version) + '<br>Private Nachschlagehilfe – keine amtliche Anwendung. Maßgeblich sind die amtlichen Texte und Weisungen. <a href="#/rechtsstand">Rechtsstand &amp; Quellen</a></div>';
  }
  function fmtDate(iso) { var p = iso.split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }

  function vCat(id) {
    var c = D.cats.filter(function (x) { return x.id === id; })[0];
    if (!c) return vHome();
    if (c.tempo) return vTempoCat(c);
    var os = openSets[id] || (openSets[id] = {});
    var h = nav('Tatbestände', '#/') + '<div class="htitle">' + icon(c.i, c.c, 34) + '<span class="t">' + esc(c.n) + '</span><span class="cnt">' + c.g.length + '</span></div>';
    if (c.h) h += '<div class="' + (id === 'eks' ? 'warn' : 'hint') + '"><b>' + (id === 'eks' ? 'Achtung – Rechtsänderung' : 'Hinweis') + '</b>' + esc(c.h) + '</div>';
    h += '<div class="list" id="catlist">' + c.g.map(function (g) { return groupRow(g, os); }).join('') + '</div>';
    h += '<div class="foot">Pfeil rechts = Steigerungen (Behinderung, Gefährdung, Unfall …). Tippen auf eine Zeile öffnet den amtlichen Tatbestandstext.</div>';
    $view.innerHTML = h;
    $view.querySelectorAll('[data-x]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); var m = b.getAttribute('data-x'); os[m] = !os[m]; var y = window.scrollY; vCat(id); window.scrollTo(0, y); });
    });
  }

  function vTempoCat(c) {
    var ort = LS.get('tempoOrt', 'io');
    var h = nav('Tatbestände', '#/') + '<div class="htitle">' + icon(c.i, c.c, 34) + '<span class="t">' + esc(c.n) + '</span><span class="cnt">Pkw</span></div>' +
      '<div class="seg ort"><button data-ort="io" class="' + (ort === 'io' ? 'on' : '') + '">Innerorts</button><button data-ort="ao" class="' + (ort === 'ao' ? 'on' : '') + '">Außerorts</button></div>' +
      '<div class="hint"><b>Hinweis</b>' + esc(c.h) + '</div>' +
      '<div class="list">' + tp[ort].map(function (pair, i) { return row(pair[0], false, tp.bands[i] + ' km/h zu schnell'); }).join('') + '</div>' +
      '<div class="btnrow"><button class="btn" data-go="#/rechner">Zum Tempo-Rechner</button></div>';
    $view.innerHTML = h;
    $view.querySelectorAll('[data-ort]').forEach(function (b) { b.addEventListener('click', function () { LS.set('tempoOrt', b.getAttribute('data-ort')); vTempoCat(c); }); });
  }

  function vTB(nr) {
    var t = TB[nr]; if (!t) return vHome(nr);
    var go = groupOf(nr), isSub = go && go.g.m !== nr;
    var back = go ? go.c.n : (CATOF[nr] === 'tempo' ? 'Geschwindigkeit' : 'Zurück');
    var right = '<button class="navbtn' + (isFav(nr) ? ' on' : '') + '" id="fav" aria-label="Favorit">' + UI.STAR + '</button>';
    var h = nav(back, go ? '#/kat/' + go.c.id : '#/kat/tempo', right) +
      '<div class="dhead"><div class="dlabel">Tatbestandsnummer</div><div class="dtb">' + nr + '<button class="copy" id="cp">' + UI.COPY + ' Kopieren</button></div>' +
      '<div style="font-weight:700;margin-top:4px">' + esc(labelOf(nr)) + (isSub ? ' · <span style="color:var(--blue)">' + esc(variant(t)) + '</span>' : '') + '</div>' +
      '<div class="dtext">' + esc(t.t) + '</div></div>' +
      '<div class="kpis"><div class="kpi"><div class="kv">' + eur(t.e) + '</div><div class="kl">Regelsatz</div></div>' +
      '<div class="kpi ' + (t.p ? 'pk' : 'no') + '"><div class="kv">' + t.p + '</div><div class="kl">Punkte</div></div>' +
      '<div class="kpi ' + (t.v ? 'fv' : 'no') + '"><div class="kv">' + (t.v ? esc(t.v) : '–') + '</div><div class="kl">Fahrverbot</div></div></div>' +
      '<div class="info">' +
      '<div><span class="il">BKat-Nr.</span><span class="iv">' + (t.b ? esc(t.b) : 'nicht im BKat (bundeseinheitlicher Regelsatz)') + '</span></div>' +
      '<div><span class="il">Probezeit</span><span class="iv">' + (t.f ? (t.f === 'A' ? 'A-Verstoß' : 'B-Verstoß') : 'kein Probezeitverstoß') + '</span></div>' +
      '<div><span class="il">Rechtsgrundlage</span><span class="iv">' + esc(t.r) + '</span></div></div>';
    if (go && go.g.s.length) {
      var all = [go.g.m].concat(go.g.s).filter(function (x) { return x !== nr; });
      h += '<div class="grp">' + (isSub ? 'Grundtatbestand & weitere Steigerungen' : 'Steigerungen') + '</div><div class="list">' + all.map(function (x) { return row(x, x !== go.g.m, x === go.g.m ? go.g.l : null); }).join('') + '</div>';
    }
    var gv = D.gueltig && D.gueltig[nr];
    if (gv && gv[1] && HEUTE > gv[1]) h += '<div class="warn"><b>Nicht mehr gültig</b>Diese TB-Nr. galt bis ' + fmtDate(gv[1]) + '.' + (D.ersatz && D.ersatz[nr] ? ' Neu: ' + D.ersatz[nr].map(function (n) { return '<a href="#/tb/' + n + '">' + n + '</a>'; }).join(', ') : '') + '</div>';
    if (gv && gv[0] && HEUTE < gv[0]) h += '<div class="hint"><b>Gilt erst ab ' + fmtDate(gv[0]) + '</b>Bis dahin die bisherige TB-Nr. verwenden. Die App stellt am ' + fmtDate(gv[0]) + ' automatisch um.</div>';
    if (D.tbn && D.tbn[nr] && !(gv && gv[1] && HEUTE > gv[1])) h += '<div class="hint"><b>Hinweis</b>' + esc(D.tbn[nr]) + '</div>';
    if (D.tbim && D.tbim[nr]) D.tbim[nr].forEach(function (gk) {
      var G = D.tbi[gk], VV = { ja: ['ow', 'Verstoß'], nein: ['ok', 'Kein Verstoß'], teils: ['pr', 'Kommt drauf an'], info: ['hi', 'Hinweis'] };
      h += '<div class="grp">' + esc(G.t) + '</div>' + G.i.map(function (x) {
        var v = VV[x.v] || VV.info;
        return '<div class="case"><div class="cah"><b>' + esc(x.q) + '</b><span class="tag ' + v[0] + '">' + v[1] + '</span></div><div class="cbody">' + esc(x.a) + '</div>' +
          '<a class="csrc" href="' + esc(x.s[1]) + '" target="_blank" rel="noopener">' + esc(x.s[0]) + ' ' + EXT + '</a></div>';
      }).join('');
    });
    var tps = topicsForTb(nr);
    if (tps.length) h += '<div class="grp">Passt auch zu</div>' + topicLinks(tps, 'Ahndung');
    if (t.p) h += '<div class="btnrow"><button class="btn ghost" data-go="#/rechner/punkte?tb=' + nr + '">Punkte-Assistent: ' + t.p + ' Punkt' + (t.p === 1 ? '' : 'e') + ' – was folgt?</button></div>';
    if (/\*\)|\+\)|#/.test(t.t)) h += '<div class="foot">Platzhalter im amtlichen Text: *) bzw. +) und #…# werden im Anzeigenvordruck konkretisiert (z. B. Gerät, behinderte Person, Messwert).</div>';
    h += '<div class="foot">Quelle: ' + esc(D.kba) + '. Regelsätze gelten für fahrlässige Begehung und gewöhnliche Tatumstände (§ 1 Abs. 2 BKatV).</div>';
    $view.innerHTML = h;
    document.getElementById('cp').addEventListener('click', function () { copy(nr); });
    document.getElementById('fav').addEventListener('click', function () { var on = toggleFav(nr); this.classList.toggle('on', on); toast(on ? 'Zu Favoriten hinzugefügt' : 'Aus Favoriten entfernt'); });
  }

  function vRechner() {
    var st = LS.get('rech', { ort: 'io', art: 'z', lim: 50, v: '', tol: 'auto' });
    var h = rechnerHead('tempo') + '<div class="stand2">Tempo-Rechner · Pkw und Krad · BKat Nr. 11.3</div>' +
      '<div class="seg ort"><button data-k="ort" data-v="io">Innerorts</button><button data-k="ort" data-v="ao">Außerorts</button></div>' +
      '<div class="seg"><button data-k="art" data-v="z">Schild (Z. 274)</button><button data-k="art" data-v="p">Ohne Schild (§ 3)</button></div>' +
      '<div id="rech" class="rech"><div class="inputs"><div class="inp"><label for="lim">Erlaubt km/h</label><input id="lim" type="number" inputmode="numeric" min="5" max="200" value="' + esc(st.lim) + '"></div>' +
      '<div class="inp"><label for="vv">Gemessen km/h</label><input id="vv" type="number" inputmode="numeric" min="0" max="400" placeholder="–" value="' + esc(st.v) + '"></div></div></div>' +
      '<div class="seg"><button data-k="tol" data-v="auto">Toleranz abziehen</button><button data-k="tol" data-v="none">Schon abgezogen</button></div>' +
      '<div id="out"></div>' +
      '<div class="foot">Toleranz hier: 3 km/h bis 100 km/h, darüber 3 % (aufgerundet). Maßgeblich ist der Abzug des konkreten Messverfahrens laut Bedienungsanleitung/Zulassung. Kfz über 3,5 t, Busse und Gespanne (BKat 11.1, 11.2) sind nicht im Rechner.</div>';
    $view.innerHTML = h;
    function upd() {
      $view.querySelectorAll('.seg button').forEach(function (b) { b.classList.toggle('on', st[b.getAttribute('data-k')] === b.getAttribute('data-v')); });
      LS.set('rech', st);
      var lim = parseInt(st.lim, 10), v = parseInt(st.v, 10), out = document.getElementById('out');
      document.getElementById('rech').className = 'rech ' + st.ort;
      if (!(lim > 0) || !(v > 0)) { out.innerHTML = '<div class="empty">Gemessene Geschwindigkeit eingeben</div>'; return; }
      var tol = st.tol === 'auto' ? (v <= 100 ? 3 : Math.ceil(v * 0.03)) : 0;
      var vw = v - tol, over = vw - lim;
      var x = '<div class="calc"><span>Gemessen</span><b>' + v + ' km/h</b></div><div class="calc"><span>Toleranz</span><b>− ' + tol + ' km/h</b></div><div class="calc"><span>Vorwerfbar</span><b>' + vw + ' km/h</b></div><div class="calc"><span>Überschreitung</span><b>' + Math.max(over, 0) + ' km/h</b></div>';
      if (over <= 0) { out.innerHTML = x + '<div class="empty">Keine Überschreitung nach Toleranzabzug.</div>'; return; }
      var idx = 0; while (over > tp.max[idx]) idx++;
      var nr = tp[st.ort][idx][st.art === 'z' ? 0 : 1], t = TB[nr];
      x += '<div class="result ' + st.ort + '"><div class="ortpill">' + (st.ort === 'io' ? 'Innerorts' : 'Außerorts') + '</div><div class="rtop"><span>TB-Nr.<b>' + nr + '</b></span><button class="copy" id="cp2">' + UI.COPY + ' Kopieren</button></div>' +
        '<div class="kpis"><div class="kpi"><div class="kv">' + eur(t.e) + '</div><div class="kl">Regelsatz</div></div><div class="kpi"><div class="kv">' + t.p + '</div><div class="kl">Punkte</div></div><div class="kpi"><div class="kv">' + (t.v || '–') + '</div><div class="kl">Fahrverbot</div></div></div>' +
        '<div class="rfoot">BKat ' + esc(t.b) + ' · Stufe ' + esc(tp.bands[idx]) + ' km/h · ' + (st.ort === 'io' ? 'innerorts' : 'außerorts') + (t.f ? ' · Probezeit: A-Verstoß' : '') + '</div></div>' +
        '<div class="btnrow"><button class="btn ghost" data-go="#/tb/' + nr + '">Amtlichen Text anzeigen</button></div>';
      if (over >= 26 && !t.v) x += '<div class="warn"><b>Wiederholungstäter?</b>Fahrverbot in der Regel, wenn innerhalb eines Jahres nach Rechtskraft einer Geldbuße wegen ≥ 26 km/h erneut ≥ 26 km/h (§ 4 Abs. 2 Satz 2 BKatV).</div>';
      out.innerHTML = x;
      document.getElementById('cp2').addEventListener('click', function () { copy(nr); });
    }
    $view.querySelectorAll('.seg button').forEach(function (b) { b.addEventListener('click', function () { st[b.getAttribute('data-k')] = b.getAttribute('data-v'); upd(); }); });
    document.getElementById('lim').addEventListener('input', function () { st.lim = this.value; upd(); });
    document.getElementById('vv').addEventListener('input', function () { st.v = this.value; upd(); });
    upd();
  }

  function vStrafList() {
    var h = '<div class="big"><div class="bigtitle">Straftaten</div><div class="stand">Strafrahmen &amp; Merkmale · geprüft ' + fmtDate(D.stand) + '</div></div><div class="list">' +
      D.straf.map(function (s) { return '<button class="lk" data-go="#/straf/' + s.id + '"><div><b>' + esc(s.para) + '</b> ' + esc(s.title) + newTag('#/straf/' + s.id) + '<small>' + esc(s.strafe) + '</small></div><span class="chev">' + UI.CHEV + '</span></button>'; }).join('') + '</div>' + footer();
    $view.innerHTML = h;
  }
  function vStraf(id) {
    var s = D.straf.filter(function (x) { return x.id === id; })[0]; if (!s) return vStrafList();
    var key = 'sm_' + id, chk = LS.get(key, {});
    var h = nav('Straftaten', '#/straf') + '<div class="sthead"><span class="para">' + esc(s.para) + '</span><div class="sttitle">' + esc(s.title) + '</div><div class="strafe">' + esc(s.strafe) + '</div></div>' +
      '<div class="grp">Merkmale zum Abhaken</div><div class="list">' + s.merk.map(function (m, i) { return '<button class="ck' + (chk[i] ? ' on' : '') + '" data-i="' + i + '"><i></i><span class="ckt">' + esc(m) + '</span></button>'; }).join('') + '</div>' +
      (s.hinweis ? '<div class="grp">Hinweis</div><div class="hint">' + esc(s.hinweis) + '</div>' : '') +
      (topicsForStraf(id).length ? '<div class="grp">Spezialrecht-Themen</div>' + topicLinks(topicsForStraf(id), 'Ahndung') : '') +
      '<div class="grp">Quelle</div><div class="list"><a class="lk" href="' + esc(s.url) + '" target="_blank" rel="noopener"><div><b>' + esc(s.para) + '</b><small>gesetze-im-internet.de</small></div><span class="ext">' + EXT + '</span></a></div>' +
      '<div class="btnrow"><button class="btn ghost" id="rs">Häkchen zurücksetzen</button></div>';
    $view.innerHTML = h;
    $view.querySelectorAll('.ck').forEach(function (b) { b.addEventListener('click', function () { var i = b.getAttribute('data-i'); chk[i] = !chk[i]; LS.set(key, chk); b.classList.toggle('on', !!chk[i]); }); });
    document.getElementById('rs').addEventListener('click', function () { LS.set(key, {}); vStraf(id); });
  }

  function vSpList() {
    var h = '<div class="big"><div class="bigtitle">Spezialrecht</div><div class="stand">' + D.sp.length + ' Themen zum Einlesen · Bund &amp; Bayern</div></div>';
    D.groups.forEach(function (gname, gi) {
      var ts = D.sp.filter(function (t) { return t.group === gname; });
      if (!ts.length) return;
      h += '<div class="sect"' + (gi ? ' style="margin-top:12px"' : '') + '>' + esc(gname) + '</div><div class="grid spgrid">' +
        ts.map(function (t) { return '<button class="cat" data-go="#/sp/' + t.id + '">' + icon(t.icon, t.color, 34) + '<span>' + esc(t.name) + newTag('#/sp/' + t.id) + '<br><small>' + esc(t.scope) + '</small></span></button>'; }).join('') + '</div>';
    });
    $view.innerHTML = h + footer();
  }
  var SPCH = ['Überblick', 'Häufige Fälle', 'Kontrolle', 'Erlaubt?', 'Recht', 'Ahndung'];
  function vSp(id, sec) {
    var t = D.sp.filter(function (x) { return x.id === id; })[0]; if (!t) return vSpList();
    sec = sec || 'Überblick';
    var h = nav('Spezialrecht', '#/sp') + '<div class="htitle">' + icon(t.icon, t.color, 34) + '<span class="t">' + esc(t.name) + '</span><span class="cnt' + (t.scope === 'Bayern' ? ' by' : '') + '">' + esc(t.scope) + '</span></div>' +
      '<div class="chipbar">' + SPCH.map(function (c) { return '<button class="' + (c === sec ? 'on' : '') + '" data-sec="' + c + '">' + c + '</button>'; }).join('') + '</div>';
    var tsk = { tuning: 'tuning-skript', spiel: 'gluecksspiel-skript' }[id];
    if (tsk) h += '<div class="btnrow" style="margin-top:0"><button class="btn ghost" data-go="#/skript/' + tsk + '">Skript lesen (Schulungsunterlage)' + newTag('#/skripte') + '</button></div>';
    if (id === 'waffen') h += '<div class="btnrow" style="margin-top:0"><button class="btn" data-go="#/waffen">Waffenrecht-Hilfe starten' + newTag('#/waffen') + '</button></div>';
    if (sec === 'Überblick') {
      h += '<div class="readcard"><div class="rch">In 30 Sekunden</div>' + esc(t.kurz) + '<div class="rcref">' + esc(t.kurzref) + '</div></div>' +
        '<div class="merk"><b>Merksatz</b>' + esc(t.merk) + '</div><div class="grp">Begriffe</div><div class="list">' +
        t.begriffe.map(function (b) { return '<div class="spl"><span class="ri i">i</span><div><b>' + esc(b[0]) + '</b><small>' + esc(b[1]) + '</small></div></div>'; }).join('') + '</div>';
    } else if (sec === 'Häufige Fälle') {
      if (t.faelle) {
        var keys = Object.keys(t.faelle), fk = LS.get('fk_' + id, keys[0]); if (keys.indexOf(fk) < 0) fk = keys[0];
        h += '<div class="seg">' + keys.map(function (k) { return '<button data-fk="' + esc(k) + '" class="' + (k === fk ? 'on' : '') + '">' + esc(k) + '</button>'; }).join('') + '</div>';
        h += t.faelle[fk].map(function (r) {
          var straf = /Straftat/.test(r[3]);
          return '<div class="case"><div class="cah"><b>' + r[0] + '</b><span class="tag ' + (straf ? 'st' : 'ow') + '">' + (straf ? 'Straftat' : 'OWi') + '</span></div>' +
            '<div class="cal"><span class="k k0">Erlaubt</span><span>' + r[1] + '</span></div>' +
            '<div class="cal"><span class="k k1">Erkennen</span><span>' + r[2] + '</span></div>' +
            '<div class="cal"><span class="k k3">Folge</span><span>' + r[3] + '</span></div></div>';
        }).join('');
        h += '<div class="foot">Grundregel: Die BE erlischt nicht, wenn das Teil eine ABE, Bauartgenehmigung oder EG-Genehmigung hat und Auflagen/Einbauanweisungen eingehalten sind bzw. die Abnahme erfolgt ist (§ 19 Abs. 3 StVZO). Nachweise mitführen, außer eingetragen (§ 19 Abs. 4 StVZO).</div>';
      } else {
        h += t.faelle_list.map(function (r) {
          return '<div class="case"><div class="cah"><b>' + esc(r[0]) + '</b><span class="tag ' + (r[4] === 'Straftat' ? 'st' : (r[4] === 'OWi' ? 'ow' : 'hi')) + '">' + esc(r[4]) + '</span></div>' +
            '<div class="cal"><span class="k k1">Erkennen</span><span>' + esc(r[1]) + '</span></div><div class="cal"><span class="k k2">Recht</span><span>' + esc(r[2]) + '</span></div><div class="cal"><span class="k k3">Folge</span><span>' + esc(r[3]) + '</span></div></div>';
        }).join('');
      }
    } else if (sec === 'Kontrolle') {
      h += '<div class="grp">Schritt für Schritt</div><div class="list">' + t.kontrolle.map(function (s, i) { return '<div class="stp"><span class="sn">' + (i + 1) + '</span><div><b>' + esc(s[0]) + '</b><small>' + esc(s[1]) + '</small></div></div>'; }).join('') + '</div>' +
        '<div class="grp">Mögliche Maßnahmen</div><div class="list">' + t.massnahmen.map(function (m) { return '<div class="spl"><span class="ri i">›</span><div>' + esc(m) + '</div></div>'; }).join('') + '</div>' +
        '<div class="foot">Dienstliche Vorgaben gehen vor.</div>' +
        '<div class="btnrow"><button class="btn ghost" data-go="#/check/' + (id === 'tuning' ? 'tuning' : 'sp-' + id) + '">Als Checkliste öffnen</button></div>';
    } else if (sec === 'Erlaubt?') {
      h += '<div class="list">' + t.erlaubt.map(function (e) { return '<div class="spl"><span class="ri ' + (e[0] ? 'ok' : 'no') + '">' + (e[0] ? '✓' : '✕') + '</span><div>' + esc(e[1]) + '<small>' + esc(e[2]) + '</small></div></div>'; }).join('') + '</div>';
    } else if (sec === 'Recht') {
      h += '<div class="list">' + t.recht.map(function (r) { return '<a class="lk" href="' + esc(r[2]) + '" target="_blank" rel="noopener"><div><b>' + esc(r[0]) + '</b><small>' + esc(r[1]) + '</small></div><span class="ext">' + EXT + '</span></a>'; }).join('') + '</div>' +
        '<div class="foot">Links führen zu gesetze-im-internet.de bzw. gesetze-bayern.de (amtliche Fassung).</div>';
    } else if (sec === 'Ahndung') {
      if (t.tb.length) h += '<div class="grp">Ordnungswidrigkeiten (TB-Nr.)</div><div class="list">' + t.tb.map(function (n) { return row(n, false, fullLabel(n)); }).join('') + '</div>';
      if (t.straf.length) h += '<div class="grp">Straftaten</div><div class="list">' + t.straf.map(function (sid) { var s = D.straf.filter(function (x) { return x.id === sid; })[0]; return '<button class="lk" data-go="#/straf/' + sid + '"><div><b>' + esc(s.para) + '</b> ' + esc(s.title) + '<small>' + esc(s.strafe) + '</small></div><span class="chev">' + UI.CHEV + '</span></button>'; }).join('') + '</div>';
      if (t.ahndung_hint) h += '<div class="hint"><b>Bußgeldrahmen</b>' + esc(t.ahndung_hint) + '</div>';
    }
    $view.innerHTML = h;
    $view.querySelectorAll('[data-sec]').forEach(function (b) { b.addEventListener('click', function () { location.replace('#/sp/' + id + '/' + encodeURIComponent(b.getAttribute('data-sec'))); }); });
    $view.querySelectorAll('[data-fk]').forEach(function (b) { b.addEventListener('click', function () { LS.set('fk_' + id, b.getAttribute('data-fk')); vSp(id, sec); }); });
  }
  function vMehr() {
    var dark = document.documentElement.classList.contains('dark');
    var helpers = [['#/kontrolle', 'Verkehrskontrolle', 'Schritt für Schritt'], ['#/waffen', 'Waffenrecht-Hilfe', 'Einstufung per Fragen'], ['#/rechner/punkte', 'Punkte-Assistent', 'Maßnahmen nach § 4 StVG']];
    var h = '<div class="big"><div class="bigtitle">Mehr</div></div><div class="grp">Hilfen</div><div class="list">' +
      helpers.map(function (x) { return '<button class="lk" data-go="' + x[0] + '"><div>' + esc(x[1]) + newTag(x[0]) + '<small>' + esc(x[2]) + '</small></div><span class="chev">' + UI.CHEV + '</span></button>'; }).join('') + '</div>' +
      '<div class="grp">Schulungsunterlagen</div><div class="list"><button class="lk" data-go="#/skripte"><div>Skripte Tuning &amp; Glücksspiel' + newTag('#/skripte') + '<small>' + D.skr.length + ' Skripte zum Lesen, mit Prüfhinweisen</small></div><span class="chev">' + UI.CHEV + '</span></button></div>' +
      '<div class="grp">Checklisten</div><div class="list">' +
      D.check.map(function (c) { return '<button class="lk" data-go="#/check/' + c.id + '"><div>' + esc(c.n) + newTag('#/check/' + c.id) + '<small>' + c.items.filter(function (it) { return it[1] !== '#'; }).length + ' Punkte</small></div><span class="chev">' + UI.CHEV + '</span></button>'; }).join('') + '</div>' +
      '<div class="grp">Einstellungen</div><div class="list"><button class="lk" id="dm"><div>Dunkelmodus<small>' + (LS.get('theme', 'auto') === 'auto' ? 'folgt dem iPhone' : 'manuell') + '</small></div><span class="toggle' + (dark ? ' on' : '') + '"></span></button>' +
      '<button class="lk" id="auto"><div>Wie iPhone-Einstellung</div><span class="toggle' + (LS.get('theme', 'auto') === 'auto' ? ' on' : '') + '"></span></button></div>' +
      '<div class="grp">Schriftgröße</div><div class="seg" id="fsz">' + ['Normal', 'Groß', 'Sehr groß'].map(function (l, i) { return '<button data-fs="' + i + '" class="' + (LS.get('fs', 0) === i ? 'on' : '') + '">' + l + '</button>'; }).join('') + '</div>' +
      '<div class="grp">Info</div><div class="list">' +
      '<button class="lk" data-go="#/neu"><div>Was ist neu<small>Version ' + esc(D.version) + '</small></div><span class="chev">' + UI.CHEV + '</span></button>' +
      '<button class="lk" data-go="#/rechtsstand"><div>Rechtsstand &amp; Quellen<small>Datenstand ' + fmtDate(D.stand) + '</small></div><span class="chev">' + UI.CHEV + '</span></button>' +
      '<button class="lk" data-go="#/hilfe"><div>Installieren &amp; Updates</div><span class="chev">' + UI.CHEV + '</span></button>' +
      '<button class="lk" data-go="#/haftung"><div>Hinweis zur Nutzung</div><span class="chev">' + UI.CHEV + '</span></button></div>' + footer();
    $view.innerHTML = h;
    $view.querySelectorAll('[data-fs]').forEach(function (b) { b.addEventListener('click', function () { LS.set('fs', +b.getAttribute('data-fs')); applyFont(); vMehr(); }); });
    document.getElementById('dm').addEventListener('click', function () { LS.set('theme', dark ? 'light' : 'dark'); applyTheme(); vMehr(); });
    document.getElementById('auto').addEventListener('click', function () { LS.set('theme', LS.get('theme', 'auto') === 'auto' ? (dark ? 'dark' : 'light') : 'auto'); applyTheme(); vMehr(); });
  }
  function vCheck(id) {
    var c = D.check.filter(function (x) { return x.id === id; })[0];
    var back = ['Mehr', '#/mehr'];
    if (!c && id.indexOf('sp-') === 0) {
      var t = D.sp.filter(function (x) { return x.id === id.slice(3); })[0];
      if (t) { c = { id: id, n: t.name + ' – Kontrolle', items: t.kontrolle }; back = [t.name, '#/sp/' + t.id + '/Kontrolle']; }
    }
    if (!c) return vMehr();
    if (c.skr) back = ['Unterlagen', '#/skripte'];
    var isH = function (it) { return it[1] === '#'; }, total = c.items.filter(function (it) { return !isH(it); }).length;
    var key = 'ck_' + id, st = LS.get(key, {});
    function draw() {
      var done = c.items.filter(function (it, i) { return !isH(it) && st[i]; }).length;
      $view.innerHTML = nav(back[0], back[1]) + '<div class="htitle"><span class="t">' + esc(c.n) + '</span><span class="cnt">' + done + '/' + total + '</span></div>' +
        '<div class="prog"><i style="width:' + Math.round(100 * done / total) + '%"></i></div>' + (c.skr ? '<div class="btnrow" style="margin-top:0"><button class="btn ghost" data-go="#/skript/' + c.skr + '">Skript dazu lesen</button></div>' : '') + '<div class="list">' +
        c.items.map(function (it, i) { if (isH(it)) return '<div class="ckh">' + esc(it[0]) + '</div>'; return '<button class="ck' + (st[i] ? ' on' : '') + '" data-i="' + i + '"><i></i><div><span class="ckt">' + esc(it[0]) + '</span><small>' + esc(it[1]) + '</small></div></button>'; }).join('') + '</div>' +
        '<div class="btnrow"><button class="btn" id="cpck">Als Text kopieren</button></div><div class="btnrow"><button class="btn ghost" id="rs">Neue Kontrolle (zurücksetzen)</button></div><div class="foot">Häkchen bleiben nur auf diesem Gerät gespeichert. Keine personenbezogenen Daten eingeben.</div>';
      $view.querySelectorAll('.ck').forEach(function (b) { b.addEventListener('click', function () { var i = b.getAttribute('data-i'); st[i] = !st[i]; LS.set(key, st); draw(); }); });
      document.getElementById('rs').addEventListener('click', function () { st = {}; LS.set(key, st); draw(); });
      document.getElementById('cpck').addEventListener('click', function () {
        copyText([c.n + ' (StreifenKompass ' + D.version + ')'].concat(c.items.map(function (it, i) { return isH(it) ? '\n' + it[0] : (st[i] ? '☑ ' : '☐ ') + it[0] + ' (' + it[1] + ')'; })).join('\n'), 'Checkliste kopiert');
      });
    }
    draw();
  }

  // ---------- Schulungsunterlagen (v1.3.5)
  var SKR_GRP = ['Tuning', 'Glücksspiel'];
  function skrText(x) {
    return esc(x).replace(/TB (\d{6})/g, function (m, nr) { return TB[nr] ? '<a class="tbl" href="#/tb/' + nr + '">TB ' + nr + '</a>' : m; });
  }
  function vSkripte() {
    var h = nav('Mehr', '#/mehr') + '<div class="htitle"><span class="t">Schulungsunterlagen</span><span class="cnt">' + D.skr.length + '</span></div>' +
      '<div class="hint"><b>Skripte der PI Füssen</b>Zum Nachlesen in Ruhe. Jedes Skript zeigt oben, was gegen Gesetz bzw. KBA-Datenbank geprüft wurde und wo die App korrigiert hat.</div>';
    SKR_GRP.forEach(function (g) {
      var ss = D.skr.filter(function (s) { return s.thema === g; });
      var cs = D.check.filter(function (c) { return c.skr && ss.some(function (s) { return s.id === c.skr; }); });
      h += '<div class="grp">' + esc(g) + '</div><div class="list">' +
        ss.map(function (s) { return '<button class="lk" data-go="#/skript/' + s.id + '"><div>' + esc(s.title) + '<small>' + esc(s.art) + ' · ' + s.seiten + ' Seiten' + (s.pruef.korr.length ? ' · ' + s.pruef.korr.length + ' Korrektur' + (s.pruef.korr.length > 1 ? 'en' : '') : '') + '</small></div><span class="chev">' + UI.CHEV + '</span></button>'; }).join('') +
        cs.map(function (c) { return '<button class="lk" data-go="#/check/' + c.id + '"><div>Checkliste: ' + esc(c.n.replace(/ \(Skript.*\)$/, '')) + newTag('#/check/' + c.id) + '<small>' + c.items.filter(function (it) { return it[1] !== '#'; }).length + ' Punkte zum Abhaken</small></div><span class="chev">' + UI.CHEV + '</span></button>'; }).join('') + '</div>';
    });
    $view.innerHTML = h + footer();
  }
  function skrBlock(b, hi) {
    switch (b[0]) {
      case 'h': return '<h2 class="sk-h" id="skh' + hi + '">' + esc(b[1]) + '</h2>';
      case 'h3': return '<h3 class="sk-h3">' + esc(b[1]) + '</h3>';
      case 'p': return '<p class="sk-p">' + skrText(b[1]) + '</p>';
      case 'ul': return '<ul class="sk-ul">' + b[1].map(function (x) { return '<li>' + skrText(x) + '</li>'; }).join('') + '</ul>';
      case 'ol': return '<ol class="sk-ol">' + b[1].map(function (x) { return '<li>' + skrText(x) + '</li>'; }).join('') + '</ol>';
      case 't': return '<div class="sk-tw"><table class="sk-t"><thead><tr>' + b[1].map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        b[2].map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + skrText(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
      case 'box': return '<div class="sk-box ' + b[1] + '"><b>' + esc(b[2]) + '</b>' + skrText(b[3]) + '</div>';
      case 'check': return '<div class="btnrow"><button class="btn" data-go="#/check/' + b[1] + '">' + esc(b[2]) + '</button></div>';
    }
    return '';
  }
  function vSkript(id, sec) {
    var s = D.skr.filter(function (x) { return x.id === id; })[0]; if (!s) return vSkripte();
    var heads = s.blocks.filter(function (b) { return b[0] === 'h'; });
    var hi = 0, pr = s.pruef;
    function plist(cls, title, arr) {
      return arr.length ? '<div class="sk-pg ' + cls + '"><div class="sk-pgt">' + title + '</div><ul>' + arr.map(function (x) { return '<li>' + skrText(x) + '</li>'; }).join('') + '</ul></div>' : '';
    }
    var h = nav('Unterlagen', '#/skripte') +
      '<div class="sk-head"><div class="sk-kind">' + esc(s.thema) + ' · ' + esc(s.art) + '</div><div class="sk-title">' + esc(s.title) + '</div><div class="sk-sub">' + esc(s.sub) + '</div>' +
      '<div class="sk-meta">Stand: ' + esc(s.stand) + '</div></div>' +
      '<details class="sk-pruef"' + (pr.korr.length ? ' open' : '') + '><summary>Prüfhinweise der App<span>' + pr.korr.length + ' korrigiert · ' + pr.offen.length + ' offen</span></summary>' +
      plist('korr', 'Korrigiert', pr.korr) + plist('offen', 'Nicht amtlich geprüft', pr.offen) + plist('ok', 'Geprüft (Gesetzestext / KBA)', pr.ok) +
      '<div class="sk-pnote">Geprüft am 25.12.2026 gegen gesetze-im-internet.de, gesetze-bayern.de und die KBA-Datenbank. Korrekturen sind im Text orange markiert.</div></details>' +
      '<details class="sk-toc"' + (sec == null ? ' open' : '') + '><summary>Inhalt<span>' + heads.length + ' Kapitel</span></summary><div class="list">' +
      heads.map(function (b, i) { return '<button class="lk sk-tl" data-h="' + i + '"><div>' + esc(b[1]) + '</div><span class="chev">' + UI.CHEV + '</span></button>'; }).join('') + '</div></details>' +
      '<div class="sk-body">' + s.blocks.map(function (b) { return skrBlock(b, b[0] === 'h' ? hi++ : hi); }).join('') + '</div>';
    if (s.links.length) h += '<div class="grp">Passt dazu</div><div class="list">' + s.links.map(function (l) { return '<button class="lk" data-go="' + l[1] + '"><div>' + esc(l[0]) + '</div><span class="chev">' + UI.CHEV + '</span></button>'; }).join('') + '</div>';
    h += '<div class="btnrow"><button class="btn ghost" id="sktop">Nach oben</button></div>' +
      '<div class="foot">Quelle: ' + esc(s.herkunft) + ' (' + s.seiten + ' Seiten, Stand ' + esc(s.stand) + '). Für die App aufbereitet und geprüft. Maßgeblich sind die amtlichen Texte und Weisungen.</div>' + footer();
    $view.innerHTML = h;
    function goH(i) { var el = document.getElementById('skh' + i); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.pageYOffset - 60); }
    $view.querySelectorAll('.sk-tl').forEach(function (b) { b.addEventListener('click', function () { goH(+b.getAttribute('data-h')); }); });
    document.getElementById('sktop').addEventListener('click', function () { window.scrollTo(0, 0); });
    if (sec != null) setTimeout(function () { goH(+sec); }, 30);
  }
  function vRechtsstand() {
    var h = nav('Mehr', '#/mehr') + '<div class="htitle"><span class="t">Rechtsstand &amp; Quellen</span></div>' +
      '<div class="hint"><b>Datenstand ' + fmtDate(D.stand) + ' · Version ' + esc(D.version) + '</b>Alle Tatbestände wurden 1:1 aus der amtlichen KBA-Datenbank übernommen und maschinell abgeglichen (Text, Rechtsgrundlage, Betrag, Punkte, Fahrverbot). Die Fassungen der Gesetze werden monatlich geprüft; bei Änderungen wird die App aktualisiert.</div>' +
      '<div class="list">' + D.src.map(function (s) { return '<a class="lk" href="' + esc(s[2]) + '" target="_blank" rel="noopener"><div><b>' + esc(s[0]) + '</b><small>' + esc(s[1]) + '</small></div><span class="ext">' + EXT + '</span></a>'; }).join('') + '</div>' +
      (neueRegelnGeladen('2027-03-01') ? '<div class="hint"><b>E-Scooter ab 01.03.2027</b>Die neuen TB-Nr. sind hinterlegt. Die App stellt am 01.03.2027 automatisch um.</div>' :
      '<div class="warn"><b>Bekannte Änderung</b>01.03.2027: E-Scooter-Regeln wandern in die StVO (BGBl. 2026 I Nr. 32). Die E-Scooter-TB-Nr. ändern sich dann. Neue TB-Nr. werden vorher geprüft und eingepflegt.</div>') + footer();
    $view.innerHTML = h;
  }
  function vHilfe() {
    $view.innerHTML = nav('Mehr', '#/mehr') + '<div class="htitle"><span class="t">Installieren &amp; Updates</span></div><div class="prose">' +
      '<p><b>Auf dem iPhone installieren</b></p><ol><li>Diese Seite in <b>Safari</b> öffnen.</li><li>Unten auf <b>Teilen</b> (Quadrat mit Pfeil) tippen.</li><li><b>„Zum Home-Bildschirm“</b> wählen → <b>Hinzufügen</b>.</li></ol>' +
      '<p><b>Offline</b>: Nach dem ersten Öffnen funktioniert die App ohne Netz.</p>' +
      '<p><b>Updates</b>: Bei jedem Start mit Internet prüft die App auf eine neue Version und lädt sie im Hintergrund. Beim nächsten Öffnen ist sie aktiv. Du siehst die Version unten auf jeder Seite.</p>' +
      '<p><b>Weitergeben</b>: Einfach den Link schicken.</p></div>';
  }
  function vHaftung() {
    $view.innerHTML = nav('Mehr', '#/mehr') + '<div class="htitle"><span class="t">Hinweis zur Nutzung</span></div><div class="prose">' +
      '<p>StreifenKompass ist eine <b>private Nachschlagehilfe</b>. Sie ist keine amtliche Anwendung der Bayerischen Polizei und ersetzt weder die amtlichen Gesetzestexte noch dienstliche Weisungen, Vordrucke oder Fachanwendungen.</p>' +
      '<p>Die Tatbestände stammen aus dem Bundeseinheitlichen Tatbestandskatalog des KBA; Regelsätze gelten für gewöhnliche Tatumstände (§ 1 Abs. 2 BKatV). Die App enthält eine Auswahl häufiger Tatbestände, nicht den vollständigen Katalog.</p>' +
      '<p>Die App speichert nur Favoriten, Häkchen und Einstellungen lokal auf dem Gerät. Es werden keine Daten übertragen. Bitte keine personenbezogenen Daten eingeben.</p></div>';
  }

  // ================================================================ v1.3.0
  function copyText(txt, okMsg) {
    var done = function () { toast(okMsg || 'Kopiert'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fallback); else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Kopieren nicht möglich'); } document.body.removeChild(ta);
    }
  }
  function isNew(href) {
    var d = D.neu && D.neu[href]; if (!d) return false;
    var age = (Date.now() - new Date(d + 'T00:00:00').getTime()) / 864e5; return age >= 0 && age <= 30;
  }
  function newTag(href) { return isNew(href) ? ' <span class="newtag">NEU</span>' : ''; }
  function params() {
    var h = location.hash, i = h.indexOf('?'), o = {}; if (i < 0) return o;
    h.slice(i + 1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) o[p[0]] = decodeURIComponent(p[1] || ''); });
    return o;
  }
  var LVL = { frei: [0, 'Erlaubt', 'ok'], pruef: [1, 'Prüfen', 'pr'], owi: [2, 'Ordnungswidrigkeit', 'ow'], straf: [3, 'Straftat', 'st'] };

  // ---------- Waffenrecht-Hilfe
  var WH = D.wh, whHist = [], whSt = null;
  function whStart() { whSt = { q: 'start', k: null, r: null, ort: null, extra: null, ausn: null, ans: [] }; whHist = []; }
  function whStep(st) {
    if (st.r) return { kind: 'res' };
    if (!st.k) return { kind: 'q', node: WH.q[st.q] };
    var k = WH.k[st.k];
    if (!st.ort) return { kind: 'ort', node: WH.ort };
    if (st.ort !== 'privat' && k.extra && !st.extra) return { kind: k.extra, node: WH[k.extra] };
    if (st.ort !== 'privat' && (k.f42a || st.ort !== 'oeff') && !st.ausn) return { kind: 'ausn', node: WH.ausn };
    return { kind: 'res' };
  }
  function whEval() {
    var st = whSt;
    if (st.r) { var r = WH.r[st.r]; return { title: r.t, lvl: r.l, desc: r.x, items: [[r.l, 'Rechtsfolge', r.f]], m: r.m, refs: r.r, note: null }; }
    var k = WH.k[st.k], T = WH.txt, out = [];
    var add = function (key, nr) { var x = T[key]; out.push([x[0], x[1], x[2].replace('{nr}', nr || '')]); };
    if (st.ort === 'privat') add('privat');
    else {
      if (k.f42a) {
        if (st.ausn === 'keine') add('42a', k.f42a);
        else if (k.typ === 'anschein' && st.ausn === 'ber') add('42a_ausn_nein');
        else add('42a_ausn');
      }
      if (st.extra) add((k.extra === 'kws' ? 'kws_' : 'erl_') + st.extra);
      var o = st.ort, just = (st.ausn && st.ausn !== 'keine') || st.extra === 'jagd';
      if (o === 'veranst') {
        if (k.typ === 'messer') add(just ? 'veranst_messer_ausn' : 'veranst_messer');
        else if (k.typ === 'waffe') add(st.ausn === 'film' ? 'veranst_waffe_ausn' : 'veranst_waffe');
        else add('anschein_ort');
      }
      if (o === 'fern' || o === 'zone') add(k.typ === 'anschein' ? 'anschein_ort' : o + (just ? '_ausn' : ''));
      if (o === 'oeff' && !out.some(function (x) { return x[0] === 'owi' || x[0] === 'straf'; })) add('oeff_frei');
    }
    var lvl = out.reduce(function (a, x) { return LVL[x[0]][0] > LVL[a][0] ? x[0] : a; }, 'frei');
    var m = lvl === 'straf' ? ['Strafanzeige', 'Gegenstand sicherstellen (Beweismittel, § 94 StPO)'] : (lvl === 'owi' ? ['Ordnungswidrigkeitenanzeige'] : []);
    return { title: k.t, lvl: lvl, desc: k.b, items: out, m: m, refs: [], note: k.typ === 'waffe' ? T.minder : null };
  }
  function whResultHtml() {
    var R = whEval(), L = LVL[R.lvl];
    var h = '<div class="verdict ' + L[2] + '"><div class="vl">' + (R.lvl === 'frei' ? 'Kein Verstoß erkennbar' : L[1]) + '</div><div class="vt">' + esc(R.title) + '</div></div>' +
      '<div class="readcard">' + esc(R.desc) + '</div>';
    h += R.items.map(function (x) { var l = LVL[x[0]]; return '<div class="case"><div class="cah"><b>' + esc(x[1]) + '</b><span class="tag ' + l[2] + '">' + l[1] + '</span></div><div class="cbody">' + esc(x[2]) + '</div></div>'; }).join('');
    if (R.note) h += '<div class="hint"><b>' + esc(R.note[1]) + '</b>' + esc(R.note[2]) + '</div>';
    if (R.m.length) h += '<div class="grp">Maßnahmen</div><div class="list">' + R.m.map(function (m) { return '<div class="spl"><span class="ri i">›</span><div>' + esc(m) + '</div></div>'; }).join('') + '</div>';
    if (R.refs.length) h += '<div class="grp">Rechtsgrundlagen</div><div class="list">' + R.refs.map(function (r) { return '<div class="spl"><span class="ri i">§</span><div>' + esc(r) + '</div></div>'; }).join('') + '</div>';
    h += '<div class="btnrow"><button class="btn" id="whc">Ergebnis als Text kopieren</button></div>';
    h += '<div class="grp">Gesetzestexte</div><div class="list">' + WH.src.map(function (s) { return '<a class="lk" href="' + esc(s[1]) + '" target="_blank" rel="noopener"><div><b>' + esc(s[0]) + '</b></div><span class="ext">' + EXT + '</span></a>'; }).join('') + '</div>';
    return h;
  }
  function whText() {
    var R = whEval();
    var t = ['Waffenrecht-Hilfe (StreifenKompass ' + D.version + ')', 'Antworten: ' + whSt.ans.join(' › '), '', 'Einstufung: ' + R.title, R.desc, ''];
    R.items.forEach(function (x) { t.push('[' + LVL[x[0]][1] + '] ' + x[1] + ': ' + x[2]); });
    if (R.note) t.push('Hinweis: ' + R.note[2]);
    if (R.m.length) t.push('', 'Maßnahmen: ' + R.m.join('; '));
    if (R.refs.length) t.push('Rechtsgrundlagen: ' + R.refs.join('; '));
    t.push('', 'Hilfe für häufige Fälle – ersetzt nicht die Prüfung im Einzelfall.');
    return t.join('\n');
  }
  function vWaffen() {
    if (!whSt) whStart();
    var s = whStep(whSt);
    var h = nav('Waffen & Messer', '#/sp/waffen') + '<div class="htitle">' + icon('messer', '#3A3A3C', 34) + '<span class="t">Waffenrecht-Hilfe</span></div>';
    if (whSt.ans.length) h += '<div class="trail">' + whSt.ans.map(function (a) { return '<span>' + esc(a) + '</span>'; }).join('') + '</div>';
    if (s.kind !== 'res') {
      var n = s.node;
      h += '<div class="qcard"><div class="qnum">Frage ' + (whSt.ans.length + 1) + '</div><div class="qq">' + esc(n.q) + '</div>' + (n.h ? '<div class="qh">' + esc(n.h) + '</div>' : '') + '</div><div class="list">' +
        n.o.map(function (o, i) { return '<button class="lk opt" data-o="' + i + '"><div><b>' + esc(o[0]) + '</b>' + (o[1] ? '<small>' + esc(o[1]) + '</small>' : '') + '</div><span class="chev">' + UI.CHEV + '</span></button>'; }).join('') + '</div>';
    } else h += whResultHtml();
    if (whSt.ans.length) h += '<div class="btnrow"><button class="btn ghost" id="whb">Schritt zurück</button><button class="btn ghost" id="whr">Neu beginnen</button></div>';
    h += '<div class="foot">Hilfe für häufige Fälle – ersetzt nicht die Prüfung im Einzelfall. In Zweifelsfällen entscheidet die zuständige Behörde verbindlich (§ 2 Abs. 5 WaffG). Antworten werden nicht gespeichert.</div>';
    $view.innerHTML = h;
    $view.querySelectorAll('[data-o]').forEach(function (b) {
      b.addEventListener('click', function () {
        var o = s.node.o[+b.getAttribute('data-o')];
        whHist.push(JSON.parse(JSON.stringify(whSt)));
        whSt.ans.push(o[0]);
        if (s.kind === 'q') { var p = o[2].split(':'); if (p[0] === 'q') whSt.q = p[1]; else if (p[0] === 'r') whSt.r = p[1]; else whSt.k = p[1]; }
        else if (s.kind === 'ort') whSt.ort = o[2];
        else if (s.kind === 'ausn') whSt.ausn = o[2];
        else whSt.extra = o[2];
        vWaffen(); window.scrollTo(0, 0);
      });
    });
    var bb = document.getElementById('whb'); if (bb) bb.addEventListener('click', function () { whSt = whHist.pop(); vWaffen(); });
    var br = document.getElementById('whr'); if (br) br.addEventListener('click', function () { whStart(); vWaffen(); });
    var bc = document.getElementById('whc'); if (bc) bc.addEventListener('click', function () { copyText(whText(), 'Ergebnis kopiert'); });
  }

  // ---------- Rechner-Kopf (Tempo | Punkte)
  function rechnerHead(active) {
    return '<div class="big"><div class="bigtitle">Rechner</div></div><div class="chipbar">' +
      '<button class="' + (active === 'tempo' ? 'on' : '') + '" data-go="#/rechner">Tempo</button>' +
      '<button class="' + (active === 'punkte' ? 'on' : '') + '" data-go="#/rechner/punkte">Punkte' + (isNew('#/rechner/punkte') ? ' ·&nbsp;neu' : '') + '</button></div>';
  }

  // ---------- Punkte-Assistent
  function vPunkte() {
    var P = D.pkt, pr = params(), st = LS.get('pkt', { cur: 0, add: 0 });
    var fromTb = pr.tb && TB[pr.tb] ? pr.tb : null;
    if (fromTb) st.add = Math.min(TB[fromTb].p || 0, 3);
    function stageOf(n) { for (var i = 0; i < P.stufen.length; i++) if (n >= P.stufen[i][0] && n <= P.stufen[i][1]) return i; return P.stufen.length - 1; }
    function draw() {
      LS.set('pkt', { cur: st.cur, add: st.add });
      var tot = st.cur + st.add, si = stageOf(tot), S = P.stufen[si], before = P.stufen[stageOf(st.cur)];
      var h = rechnerHead('punkte') + '<div class="stand2">Fahreignungs-Bewertungssystem · § 4 StVG</div>' +
        '<div class="grp">Punktestand bisher</div><div class="stepper"><button id="pm" aria-label="weniger">−</button><div class="sv"><b>' + st.cur + '</b><small>Punkte</small></div><button id="pp" aria-label="mehr">+</button></div>' +
        '<div class="grp">Neuer Verstoß</div><div class="seg">' + [0, 1, 2, 3].map(function (n) { return '<button data-add="' + n + '" class="' + (st.add === n ? 'on' : '') + '">' + (n ? n + ' Pkt' : 'keiner') + '</button>'; }).join('') + '</div>';
      if (fromTb) h += '<div class="hint"><b>Aus TB ' + fromTb + '</b>' + esc(fullLabel(fromTb)) + ' – ' + TB[fromTb].p + ' Punkt' + (TB[fromTb].p === 1 ? '' : 'e') + '</div>';
      h += '<div class="pres s' + si + '"><div class="pl">' + (st.add ? st.cur + ' + ' + st.add + ' = ' : '') + '<b>' + tot + ' Punkte</b></div><div class="pt">' + esc(S[2]) + '</div><div class="px">' + esc(S[3]) + '</div></div>';
      if (st.add && before[2] !== S[2]) h += '<div class="hint"><b>Stufe wechselt</b>Von „' + esc(before[2]) + '“ zu „' + esc(S[2]) + '“.</div>';
      if (st.cur < 4 && tot >= 6) h += '<div class="warn"><b>Stufe übersprungen?</b>Falls bisher keine Ermahnung erfolgt ist: Sie wird nachgeholt und der Stand sinkt auf höchstens 5 Punkte (§ 4 Abs. 6 StVG).</div>';
      else if (st.cur < 6 && tot >= 8) h += '<div class="warn"><b>Stufe übersprungen?</b>Falls bisher keine Verwarnung erfolgt ist: Sie wird nachgeholt und der Stand sinkt auf höchstens 7 Punkte (§ 4 Abs. 6 StVG).</div>';
      if (st.add) h += '<div class="info"><div><span class="il">Tilgung dieser Eintragung</span><span class="iv">' + esc(P.tilgung[String(st.add)]) + '</span></div></div><div class="foot" style="padding-top:0">' + esc(P.tilg_ref) + '</div>';
      h += '<div class="grp">Wie viele Punkte?</div><div class="list">' + P.bewertung.map(function (b) { return '<div class="spl"><span class="ri i">' + b[0] + '</span><div>' + esc(b[1]) + '</div></div>'; }).join('') + '</div>' +
        '<div class="foot" style="padding-top:6px">§ 4 Abs. 2 StVG · bei TB-Nummern stehen die Punkte direkt im Eintrag.</div>' +
        '<div class="grp">Regeln</div><div class="list">' + P.regeln.map(function (r) { return '<div class="spl"><span class="ri i">i</span><div><b>' + esc(r[0]) + '</b><small>' + esc(r[1]) + '</small></div></div>'; }).join('') + '</div>' +
        '<div class="hint" style="margin-top:12px"><b>Hinweis</b>' + esc(P.hinweis) + '</div>' +
        '<div class="list">' + P.src.map(function (s) { return '<a class="lk" href="' + esc(s[1]) + '" target="_blank" rel="noopener"><div><b>' + esc(s[0]) + '</b><small>gesetze-im-internet.de</small></div><span class="ext">' + EXT + '</span></a>'; }).join('') + '</div>' + footer();
      $view.innerHTML = h;
      document.getElementById('pm').addEventListener('click', function () { if (st.cur > 0) { st.cur--; draw(); } });
      document.getElementById('pp').addEventListener('click', function () { if (st.cur < 20) { st.cur++; draw(); } });
      $view.querySelectorAll('[data-add]').forEach(function (b) { b.addEventListener('click', function () { st.add = +b.getAttribute('data-add'); fromTb = null; draw(); }); });
    }
    draw();
  }

  // ---------- Verkehrskontrolle Schritt für Schritt
  function vKontrolle() {
    var K = D.kab, st = LS.get('kab', { s: 0, c: {} });
    if (st.s >= K.length) st.s = 0;
    function stepDone(i) { return K[i].i.every(function (_, j) { return st.c[i + '_' + j]; }); }
    function draw() {
      LS.set('kab', st);
      var s = K[st.s], total = 0, done = 0;
      K.forEach(function (x, i) { x.i.forEach(function (_, j) { total++; if (st.c[i + '_' + j]) done++; }); });
      var h = nav('Tatbestände', '#/') + '<div class="htitle">' + icon('auto', '#0A63D9', 34) + '<span class="t">Verkehrskontrolle</span><span class="cnt">' + done + '/' + total + '</span></div>' +
        '<div class="prog"><i style="width:' + Math.round(100 * done / total) + '%"></i></div>' +
        '<div class="chipbar">' + K.map(function (x, i) { return '<button data-s="' + i + '" class="' + (i === st.s ? 'on' : '') + '">' + (i + 1) + ' ' + esc(x.t) + (stepDone(i) ? ' ✓' : '') + '</button>'; }).join('') + '</div>' +
        '<div class="grp">Schritt ' + (st.s + 1) + ' von ' + K.length + ': ' + esc(s.t) + '</div><div class="list">' +
        s.i.map(function (it, j) { var on = st.c[st.s + '_' + j]; return '<button class="ck' + (on ? ' on' : '') + '" data-j="' + j + '"><i></i><div><span class="ckt">' + esc(it[0]) + '</span><small>' + esc(it[1]) + '</small></div></button>'; }).join('') + '</div>';
      if (s.l.length) h += '<div class="grp">Passende Themen</div><div class="list">' + s.l.map(function (l) { return '<button class="lk" data-go="' + esc(l[1]) + '"><div>' + esc(l[0]) + newTag(l[1]) + '</div><span class="chev">' + UI.CHEV + '</span></button>'; }).join('') + '</div>';
      h += '<div class="btnrow">' + (st.s > 0 ? '<button class="btn ghost" id="kprev">Zurück</button>' : '') +
        (st.s < K.length - 1 ? '<button class="btn" id="knext">Weiter: ' + esc(K[st.s + 1].t) + '</button>' : '<button class="btn" id="kcopy">Als Text kopieren</button>') + '</div>' +
        '<div class="btnrow"><button class="btn ghost" id="kreset">Neue Kontrolle (zurücksetzen)</button></div>' +
        '<div class="foot">Häkchen bleiben nur auf diesem Gerät. Keine personenbezogenen Daten eingeben. Dienstliche Vorgaben gehen vor.</div>';
      $view.innerHTML = h;
      $view.querySelectorAll('[data-s]').forEach(function (b) { b.addEventListener('click', function () { st.s = +b.getAttribute('data-s'); draw(); }); });
      $view.querySelectorAll('[data-j]').forEach(function (b) { b.addEventListener('click', function () { var k = st.s + '_' + b.getAttribute('data-j'); st.c[k] = !st.c[k]; draw(); }); });
      var p = document.getElementById('kprev'); if (p) p.addEventListener('click', function () { st.s--; draw(); window.scrollTo(0, 0); });
      var n = document.getElementById('knext'); if (n) n.addEventListener('click', function () { st.s++; draw(); window.scrollTo(0, 0); });
      var c = document.getElementById('kcopy'); if (c) c.addEventListener('click', function () { copyText(kText(), 'Kontrolle kopiert'); });
      document.getElementById('kreset').addEventListener('click', function () { st = { s: 0, c: {} }; draw(); window.scrollTo(0, 0); });
    }
    function kText() {
      var t = ['Verkehrskontrolle (StreifenKompass ' + D.version + ')'];
      K.forEach(function (x, i) { t.push('', (i + 1) + '. ' + x.t); x.i.forEach(function (it, j) { t.push((st.c[i + '_' + j] ? '☑ ' : '☐ ') + it[0] + ' (' + it[1] + ')'); }); });
      return t.join('\n');
    }
    draw();
  }

  // ---------- Was ist neu
  function vNeu() {
    LS.set('seenVer', D.version);
    var h = nav('Mehr', '#/mehr') + '<div class="htitle"><span class="t">Was ist neu</span></div>';
    D.log.forEach(function (v) {
      h += '<div class="grp">Version ' + esc(v[0]) + ' · ' + fmtDate(v[1]) + '</div><div class="list">' + v[2].map(function (x) { return '<div class="spl"><span class="ri ok">✓</span><div>' + esc(x) + '</div></div>'; }).join('') + '</div>';
    });
    $view.innerHTML = h + '<div class="foot">Neue Einträge tragen 30 Tage lang die Markierung NEU.</div>' + footer();
  }

  // ---------- Schriftgröße
  function applyFont() {
    var f = LS.get('fs', 0);
    document.documentElement.classList.toggle('fs1', f === 1);
    document.documentElement.classList.toggle('fs2', f === 2);
  }
  applyFont();

  // ---------- Suche: Alltagswörter, Tippfehler, letzte Suchen
  function alts(w) { var a = [w]; if (D.alias && D.alias[w]) a = a.concat(D.alias[w].split(/\s+/)); return a; }
  function matchAll(words, s) { return words.every(function (w) { return alts(w).some(function (a) { return s.indexOf(a) >= 0; }); }); }
  var VOCAB = null;
  function vocab() {
    if (VOCAB) return VOCAB;
    if (!IDX) buildIdx(); searchTopics('xx');
    var set = {};
    IDX.concat(TIDX.map(function (x) { return { s: x.x }; })).forEach(function (x) { x.s.split(/[\s,./]+/).forEach(function (t) { if (t.length >= 4 && !/^\d+$/.test(t)) set[t] = 1; }); });
    Object.keys(D.alias || {}).forEach(function (k) { if (k.indexOf(' ') < 0) set[k] = 1; });
    VOCAB = Object.keys(set); return VOCAB;
  }
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i]; var rowMin = i;
      for (j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (cur[j] < rowMin) rowMin = cur[j]; }
      if (rowMin > max) return max + 1; prev = cur;
    }
    return prev[b.length];
  }
  function correct(q) {
    var words = norm(q).split(/\s+/).filter(Boolean), changed = false, V = vocab();
    var out = words.map(function (w) {
      if (w.length < 4 || /^\d+$/.test(w) || V.some(function (t) { return t.indexOf(w) >= 0; })) return w;
      var max = w.length >= 8 ? 2 : 1, best = null, bd = 99;
      V.forEach(function (t) { var d = lev(w, t.slice(0, w.length + 2), max); if (d < bd || (d === bd && best && t.length < best.length)) { bd = d; best = t; } });
      if (best && bd <= max) { changed = true; return best; }
      return w;
    });
    return changed ? out.join(' ') : null;
  }
  function recents() { return LS.get('recent', []); }
  function addRecent(q) {
    q = q.trim(); if (q.length < 2) return;
    var r = recents().filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); }); r.unshift(q); LS.set('recent', r.slice(0, 6));
  }

  // ---------- Querverweise
  function topicsForTb(nr) { return D.sp.filter(function (t) { return t.tb.indexOf(nr) >= 0; }); }
  function topicsForStraf(id) { return D.sp.filter(function (t) { return t.straf.indexOf(id) >= 0; }); }
  function topicLinks(ts, sec) {
    return '<div class="list">' + ts.map(function (t) { return '<button class="lk" data-go="#/sp/' + t.id + (sec ? '/' + encodeURIComponent(sec) : '') + '"><div class="lkic">' + icon(t.icon, t.color, 28) + '<div>' + esc(t.name) + '<small>Spezialrecht · ' + esc(t.scope) + '</small></div></div><span class="chev">' + UI.CHEV + '</span></button>'; }).join('') + '</div>';
  }

  // ---------- routing
  function route() {
    var h = location.hash || '#/';
    var m, tab = 'Tatbestände';
    var path = h.replace(/^#/, ''), q = '';
    var qi = path.indexOf('?'); if (qi >= 0) { q = decodeURIComponent((path.slice(qi + 1).match(/q=([^&]*)/) || [])[1] || ''); path = path.slice(0, qi); }
    var p = path.split('/').filter(Boolean).map(decodeURIComponent);
    if (!p.length) vHome(q);
    else if (p[0] === 'kat') vCat(p[1]);
    else if (p[0] === 'tb') vTB(p[1]);
    else if (p[0] === 'rechner') { tab = 'Rechner'; p[1] === 'punkte' ? vPunkte() : vRechner(); }
    else if (p[0] === 'waffen') { tab = 'Spezialrecht'; if (lastPath.indexOf('#/waffen') !== 0) whStart(); vWaffen(); }
    else if (p[0] === 'kontrolle') { vKontrolle(); }
    else if (p[0] === 'neu') { tab = 'Mehr'; vNeu(); }
    else if (p[0] === 'straf') { tab = 'Straftaten'; p[1] ? vStraf(p[1]) : vStrafList(); }
    else if (p[0] === 'sp') { tab = 'Spezialrecht'; p[1] ? vSp(p[1], p[2]) : vSpList(); }
    else if (p[0] === 'kp') { tab = 'Spezialrecht'; vSp(p[1]); }
    else if (p[0] === 'check') { tab = 'Mehr'; vCheck(p[1]); }
    else if (p[0] === 'skripte') { tab = 'Mehr'; vSkripte(); }
    else if (p[0] === 'skript') { tab = 'Mehr'; vSkript(p[1], p[2]); }
    else if (p[0] === 'mehr') { tab = 'Mehr'; vMehr(); }
    else if (p[0] === 'rechtsstand') { tab = 'Mehr'; vRechtsstand(); }
    else if (p[0] === 'hilfe') { tab = 'Mehr'; vHilfe(); }
    else if (p[0] === 'haftung') { tab = 'Mehr'; vHaftung(); }
    else vHome();
    renderTabbar(tab);
  }
  var lastPath = '';
  window.addEventListener('hashchange', function () {
    var cur = location.hash.split('?')[0];
    var keepScroll = cur.indexOf('#/sp/') === 0 && lastPath.indexOf('#/sp/') === 0 && cur.split('/')[2] === lastPath.split('/')[2];
    route(); if (!keepScroll) window.scrollTo(0, 0); lastPath = cur;
  });
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-go],[data-back]'); if (!el) return;
    location.hash = el.getAttribute(el.hasAttribute('data-back') ? 'data-back' : 'data-go');
  });

  // ---------- theme
  function applyTheme() {
    var t = LS.get('theme', 'auto');
    var dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
  }
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  applyTheme();

  // ---------- Aktualitäts-Warnung
  (function () {
    var age = (Date.now() - new Date(D.stand + 'T00:00:00').getTime()) / 864e5;
    var b = document.getElementById('banner');
    if (age > 90) b.innerHTML = 'Datenstand ' + fmtDate(D.stand) + ' ist älter als 90 Tage – Rechtslage kann sich geändert haben. <a href="#/rechtsstand">Details</a>';
    if (HEUTE >= '2027-03-01' && !neueRegelnGeladen('2027-03-01')) b.innerHTML = (b.innerHTML ? b.innerHTML + '<br>' : '') + 'Seit 01.03.2027 gelten neue E-Scooter-Regeln – E-Scooter-TB-Nr. prüfen!';
  })();

  // ---------- Service Worker (Offline + Updates)
  /* Zoom sperren (iOS Safari ignoriert user-scalable=no teilweise) */
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false });
  });
  document.addEventListener('touchmove', function (e) { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      reg.update();
      reg.addEventListener('updatefound', function () {
        var nw = reg.installing; if (!nw) return;
        nw.addEventListener('statechange', function () { if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('Update geladen – beim nächsten Start aktiv'); });
      });
    }).catch(function () {});
  }

  route();
})();
