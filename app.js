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
  function copy(txt) {
    var done = function () { toast('TB ' + txt + ' kopiert'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fallback); else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Kopieren nicht möglich'); } document.body.removeChild(ta);
    }
  }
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
    return '<button class="row" data-go="#/tb/' + nr + '"><div class="rl"><div class="tb">' + nr + '</div><div class="tt">' + (isSub ? '<span class="vtag">' + esc(lbl) + '</span>' : esc(lbl)) + '</div></div>' +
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
    function drawResults(q) {
      var r = document.getElementById('res');
      if (!q.trim()) {
        var x = '';
        if (f.length) x += '<div class="sect">Favoriten</div><div class="favs">' + f.map(function (n) { return '<button class="fav" data-go="#/tb/' + n + '"><div class="tb">' + n + '</div><div class="ft">' + esc(fullLabel(n)) + '</div><div class="fe">' + eur(TB[n].e) + '</div></button>'; }).join('') + '</div>';
        x += '<div class="sect">Kategorien</div><div class="grid">' + D.cats.map(function (c) {
          var n = c.tempo ? 20 : c.g.reduce(function (a, g) { return a + 1 + g.s.length; }, 0);
          return '<button class="cat" data-go="#/kat/' + c.id + '">' + icon(c.i, c.c, 34) + '<span>' + esc(c.n) + '<br><small>' + n + ' TB</small></span></button>';
        }).join('') + '</div>' + footer();
        r.innerHTML = x; return;
      }
      var hits = search(q), topics = searchTopics(q), top = '';
      if (topics.length) top = '<div class="grp">Spezialrecht &amp; Straftaten</div><div class="list">' + topics.slice(0, 8).map(function (x) { return '<button class="lk" data-go="' + x.href + '"><div><b>' + esc(x.t) + '</b><small>' + esc(x.s) + '</small></div><span class="chev">' + UI.CHEV + '</span></button>'; }).join('') + '</div>';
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
    var res = IDX.filter(function (x) { return words.every(function (w) { return x.s.indexOf(w) >= 0; }); });
    res.sort(function (a, b) { var p = function (x) { return (x.n.indexOf(q.trim()) === 0 ? 0 : 2) + (LABEL[x.n] && norm(LABEL[x.n]).indexOf(words[0]) >= 0 ? 0 : 1); }; return p(a) - p(b) || a.n.localeCompare(b.n); });
    return res.map(function (x) { return x.n; });
  }
  var TIDX = null;
  function searchTopics(q) {
    if (!TIDX) {
      TIDX = D.sp.map(function (t) {
        var txt = [t.name, t.kurz, t.kurzref, t.merk].concat((t.begriffe || []).map(function (b) { return b.join(' '); }))
          .concat((t.faelle_list || []).map(function (f) { return f.join(' '); })).concat((t.recht || []).map(function (r) { return r[0] + ' ' + r[1]; }));
        if (t.faelle) Object.keys(t.faelle).forEach(function (k) { t.faelle[k].forEach(function (r) { txt.push(r.join(' ').replace(/<[^>]+>/g, '')); }); });
        return { t: t.name, s: 'Spezialrecht · ' + t.scope, href: '#/sp/' + t.id, x: norm(txt.join(' ')) };
      }).concat(D.straf.map(function (st) {
        return { t: st.para + ' ' + st.title, s: 'Straftat · ' + st.strafe, href: '#/straf/' + st.id, x: norm(st.para + ' ' + st.title + ' ' + st.merk.join(' ') + ' ' + (st.hinweis || '')) };
      }));
    }
    var words = norm(q).split(/\s+/).filter(function (w) { return w.length > 1; });
    if (!words.length || /^\d+$/.test(q.trim())) return [];
    return TIDX.filter(function (x) { return words.every(function (w) { return x.x.indexOf(w) >= 0; }); });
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
    if (/\*\)|\+\)|#/.test(t.t)) h += '<div class="foot">Platzhalter im amtlichen Text: *) bzw. +) und #…# werden im Anzeigenvordruck konkretisiert (z. B. Gerät, behinderte Person, Messwert).</div>';
    h += '<div class="foot">Quelle: ' + esc(D.kba) + '. Regelsätze gelten für fahrlässige Begehung und gewöhnliche Tatumstände (§ 1 Abs. 2 BKatV).</div>';
    $view.innerHTML = h;
    document.getElementById('cp').addEventListener('click', function () { copy(nr); });
    document.getElementById('fav').addEventListener('click', function () { var on = toggleFav(nr); this.classList.toggle('on', on); toast(on ? 'Zu Favoriten hinzugefügt' : 'Aus Favoriten entfernt'); });
  }

  function vRechner() {
    var st = LS.get('rech', { ort: 'io', art: 'z', lim: 50, v: '', tol: 'auto' });
    var h = '<div class="big"><div class="bigtitle">Tempo-Rechner</div><div class="stand">Pkw und Krad · BKat Nr. 11.3</div></div>' +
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
      D.straf.map(function (s) { return '<button class="lk" data-go="#/straf/' + s.id + '"><div><b>' + esc(s.para) + '</b> ' + esc(s.title) + '<small>' + esc(s.strafe) + '</small></div><span class="chev">' + UI.CHEV + '</span></button>'; }).join('') + '</div>' + footer();
    $view.innerHTML = h;
  }
  function vStraf(id) {
    var s = D.straf.filter(function (x) { return x.id === id; })[0]; if (!s) return vStrafList();
    var key = 'sm_' + id, chk = LS.get(key, {});
    var h = nav('Straftaten', '#/straf') + '<div class="sthead"><span class="para">' + esc(s.para) + '</span><div class="sttitle">' + esc(s.title) + '</div><div class="strafe">' + esc(s.strafe) + '</div></div>' +
      '<div class="grp">Merkmale zum Abhaken</div><div class="list">' + s.merk.map(function (m, i) { return '<button class="ck' + (chk[i] ? ' on' : '') + '" data-i="' + i + '"><i></i><span class="ckt">' + esc(m) + '</span></button>'; }).join('') + '</div>' +
      (s.hinweis ? '<div class="grp">Hinweis</div><div class="hint">' + esc(s.hinweis) + '</div>' : '') +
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
        ts.map(function (t) { return '<button class="cat" data-go="#/sp/' + t.id + '">' + icon(t.icon, t.color, 34) + '<span>' + esc(t.name) + '<br><small>' + esc(t.scope) + '</small></span></button>'; }).join('') + '</div>';
    });
    $view.innerHTML = h + footer();
  }
  var SPCH = ['Überblick', 'Häufige Fälle', 'Kontrolle', 'Erlaubt?', 'Recht', 'Ahndung'];
  function vSp(id, sec) {
    var t = D.sp.filter(function (x) { return x.id === id; })[0]; if (!t) return vSpList();
    sec = sec || 'Überblick';
    var h = nav('Spezialrecht', '#/sp') + '<div class="htitle">' + icon(t.icon, t.color, 34) + '<span class="t">' + esc(t.name) + '</span><span class="cnt' + (t.scope === 'Bayern' ? ' by' : '') + '">' + esc(t.scope) + '</span></div>' +
      '<div class="chipbar">' + SPCH.map(function (c) { return '<button class="' + (c === sec ? 'on' : '') + '" data-sec="' + c + '">' + c + '</button>'; }).join('') + '</div>';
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
    var h = '<div class="big"><div class="bigtitle">Mehr</div></div><div class="grp">Checklisten</div><div class="list">' +
      D.check.map(function (c) { return '<button class="lk" data-go="#/check/' + c.id + '"><div>' + esc(c.n) + '<small>' + c.items.length + ' Punkte</small></div><span class="chev">' + UI.CHEV + '</span></button>'; }).join('') + '</div>' +
      '<div class="grp">Einstellungen</div><div class="list"><button class="lk" id="dm"><div>Dunkelmodus<small>' + (LS.get('theme', 'auto') === 'auto' ? 'folgt dem iPhone' : 'manuell') + '</small></div><span class="toggle' + (dark ? ' on' : '') + '"></span></button>' +
      '<button class="lk" id="auto"><div>Wie iPhone-Einstellung</div><span class="toggle' + (LS.get('theme', 'auto') === 'auto' ? ' on' : '') + '"></span></button></div>' +
      '<div class="grp">Info</div><div class="list">' +
      '<button class="lk" data-go="#/rechtsstand"><div>Rechtsstand &amp; Quellen<small>Datenstand ' + fmtDate(D.stand) + '</small></div><span class="chev">' + UI.CHEV + '</span></button>' +
      '<button class="lk" data-go="#/hilfe"><div>Installieren &amp; Updates</div><span class="chev">' + UI.CHEV + '</span></button>' +
      '<button class="lk" data-go="#/haftung"><div>Hinweis zur Nutzung</div><span class="chev">' + UI.CHEV + '</span></button></div>' + footer();
    $view.innerHTML = h;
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
    var key = 'ck_' + id, st = LS.get(key, {});
    function draw() {
      var done = c.items.filter(function (_, i) { return st[i]; }).length;
      $view.innerHTML = nav(back[0], back[1]) + '<div class="htitle"><span class="t">' + esc(c.n) + '</span><span class="cnt">' + done + '/' + c.items.length + '</span></div>' +
        '<div class="prog"><i style="width:' + Math.round(100 * done / c.items.length) + '%"></i></div><div class="list">' +
        c.items.map(function (it, i) { return '<button class="ck' + (st[i] ? ' on' : '') + '" data-i="' + i + '"><i></i><div><span class="ckt">' + esc(it[0]) + '</span><small>' + esc(it[1]) + '</small></div></button>'; }).join('') + '</div>' +
        '<div class="btnrow"><button class="btn ghost" id="rs">Neue Kontrolle (zurücksetzen)</button></div><div class="foot">Häkchen bleiben nur auf diesem Gerät gespeichert. Keine personenbezogenen Daten eingeben.</div>';
      $view.querySelectorAll('.ck').forEach(function (b) { b.addEventListener('click', function () { var i = b.getAttribute('data-i'); st[i] = !st[i]; LS.set(key, st); draw(); }); });
      document.getElementById('rs').addEventListener('click', function () { st = {}; LS.set(key, st); draw(); });
    }
    draw();
  }
  function vRechtsstand() {
    var h = nav('Mehr', '#/mehr') + '<div class="htitle"><span class="t">Rechtsstand &amp; Quellen</span></div>' +
      '<div class="hint"><b>Datenstand ' + fmtDate(D.stand) + ' · Version ' + esc(D.version) + '</b>Alle Tatbestände wurden 1:1 aus der amtlichen KBA-Datenbank übernommen und maschinell abgeglichen (Text, Rechtsgrundlage, Betrag, Punkte, Fahrverbot). Die Fassungen der Gesetze werden monatlich geprüft; bei Änderungen wird die App aktualisiert.</div>' +
      '<div class="list">' + D.src.map(function (s) { return '<a class="lk" href="' + esc(s[2]) + '" target="_blank" rel="noopener"><div><b>' + esc(s[0]) + '</b><small>' + esc(s[1]) + '</small></div><span class="ext">' + EXT + '</span></a>'; }).join('') + '</div>' +
      '<div class="warn"><b>Bekannte Änderung</b>01.03.2027: E-Scooter-Regeln wandern in die StVO (BGBl. 2026 I Nr. 32). Die E-Scooter-TB-Nr. ändern sich dann.</div>' + footer();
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
    else if (p[0] === 'rechner') { tab = 'Rechner'; vRechner(); }
    else if (p[0] === 'straf') { tab = 'Straftaten'; p[1] ? vStraf(p[1]) : vStrafList(); }
    else if (p[0] === 'sp') { tab = 'Spezialrecht'; p[1] ? vSp(p[1], p[2]) : vSpList(); }
    else if (p[0] === 'kp') { tab = 'Spezialrecht'; vSp(p[1]); }
    else if (p[0] === 'check') { tab = 'Mehr'; vCheck(p[1]); }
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
    if (new Date() >= new Date('2027-03-01T00:00:00')) b.innerHTML = (b.innerHTML ? b.innerHTML + '<br>' : '') + 'Seit 01.03.2027 gelten neue E-Scooter-Regeln – E-Scooter-TB-Nr. prüfen!';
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
