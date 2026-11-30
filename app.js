(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var esc = BFS.esc;
  var DISTRICTS = ["आंध्र प्रदेश", "अरुणाचल प्रदेश", "असम", "बिहार", "छत्तीसगढ़", "गोवा", "गुजरात", "हरियाणा", "हिमाचल प्रदेश", "झारखंड", "कर्नाटक", "केरल", "मध्य प्रदेश", "महाराष्ट्र", "मणिपुर", "मेघालय", "मिज़ोरम", "नागालैंड", "ओडिशा", "पंजाब", "राजस्थान", "सिक्किम", "तमिलनाडु", "तेलंगाना", "त्रिपुरा", "उत्तर प्रदेश", "उत्तराखंड", "पश्चिम बंगाल", "अंडमान और निकोबार", "चंडीगढ़", "दादरा नगर हवेली और दमन दीव", "दिल्ली", "जम्मू-कश्मीर", "लद्दाख", "लक्षद्वीप", "पुडुचेरी"];
  var POSTS = [], state = { cat: "all", q: "" }, loaded = false;
  $("yr").textContent = new Date().getFullYear();

  var db = null;
  try { firebase.initializeApp(BFS.firebase); db = firebase.database(); } catch (e) { console.error(e); }

  function price(p) { return BFS.PRICE_BY_CAT[p.category] || 50; }
  function lastMs(p) { if (!p.lastDate) return 0; var t = Date.parse(p.lastDate); return isNaN(t) ? 0 : t; }
  function isOpen(p) { return lastMs(p) > Date.now(); }
  function byId(id) { for (var i = 0; i < POSTS.length; i++) if (POSTS[i].id === id) return POSTS[i]; return null; }
  function lines(s) { return String(s || "").split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean); }

  // tabs
  $("tabs").innerHTML = BFS.CATS.map(function (c) {
    return '<button type="button" class="x-tab" data-cat="' + c[0] + '" aria-pressed="' + (c[0] === "all") + '">' + esc(c[1]) + "</button>";
  }).join("");
  $("tabs").addEventListener("click", function (e) {
    var b = e.target.closest(".x-tab"); if (!b) return;
    state.cat = b.dataset.cat;
    [].forEach.call(this.children, function (t) { t.setAttribute("aria-pressed", t === b); });
    render();
  });
  $("q").addEventListener("input", function () { state.q = this.value.trim().toLowerCase(); render(); });

  function actions(p) {
    return '<div class="x-actions"><button type="button" class="x-btn" data-info="' + esc(p.id) + '">पूरी जानकारी</button>' +
      '<button type="button" class="x-cta" data-order="' + esc(p.id) + '">फ़ॉर्म हमसे भरवाएँ ₹' + price(p) + "</button>" +
      '<button type="button" class="x-btn" data-share="' + esc(p.id) + '" aria-label="WhatsApp पर शेयर करें">शेयर ↗</button></div>';
  }
  function card(p) {
    var chip = isOpen(p) ? '<span class="chip chip--solid">आवेदन जारी</span> ' : "";
    return '<article class="x-post" id="post-' + esc(p.id) + '">' +
      "<p>" + chip + '<span class="chip">' + esc(BFS.catName(p.category)) + "</span></p>" +
      "<h3>" + esc(p.title) + "</h3>" +
      '<p class="x-meta">' + (p.postDate ? "<span>अपडेट: " + esc(BFS.hDate(p.postDate)) + "</span>" : "") +
      (lastMs(p) ? "<span>अंतिम तिथि: <strong>" + esc(BFS.hDate(p.lastDate)) + "</strong></span>" : "<span>अंतिम तिथि: आधिकारिक नोटिस देखें</span>") + "</p>" +
      actions(p) + "</article>";
  }
  function render() {
    if (!loaded) return;
    var list = POSTS.filter(function (p) {
      var hay = (p.title + " " + (p.desc || "") + " " + BFS.catName(p.category)).toLowerCase();
      return (state.cat === "all" || p.category === state.cat) && (!state.q || hay.indexOf(state.q) !== -1);
    });
    $("list").innerHTML = list.length ? list.map(card).join("") :
      '<p class="x-empty">' + (POSTS.length ? "कोई पोस्ट नहीं मिली। दूसरा शब्द या “सभी” टैब आज़माएँ।" : "अभी कोई पोस्ट नहीं है। जल्द नई अपडेट आएँगी।") + "</p>";
    $("count").textContent = list.length + " पोस्ट" + (state.cat !== "all" ? " · " + BFS.catName(state.cat) : "");
  }
  function renderDue() {
    var due = POSTS.filter(isOpen).sort(function (a, b) { return lastMs(a) - lastMs(b); });
    $("due-sec").hidden = !due.length;
    $("strip").innerHTML = due.map(function (p) {
      return '<article class="x-due"><p><span class="chip">' + esc(BFS.catName(p.category)) + "</span></p><h3>" + esc(p.title) + "</h3>" +
        '<div class="x-count" data-until="' + esc(p.lastDate) + '" role="timer" aria-label="अंतिम तिथि तक बचा समय"></div>' +
        '<p class="x-meta"><span>अंतिम तिथि: <strong>' + esc(BFS.hDate(p.lastDate)) + "</strong></span>" + (p.fee ? "<span>फ़ीस: " + esc(p.fee) + "</span>" : "") + "</p>" +
        actions(p) + "</article>";
    }).join("");
    tick();
  }
  function tick() {
    [].forEach.call(document.querySelectorAll("[data-until]"), function (el) {
      var ms = Date.parse(el.dataset.until) - Date.now();
      if (ms <= 0) { el.innerHTML = '<span class="chip">अंतिम तिथि निकल गई</span>'; return; }
      var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60;
      el.innerHTML = "<div><b>" + d + "</b><span>दिन</span></div><div><b>" + h + "</b><span>घंटे</span></div><div><b>" + m + "</b><span>मिनट</span></div>";
    });
  }
  setInterval(tick, 20000);

  function loadFail() {
    loaded = true; POSTS = [];
    $("list").innerHTML = '<p class="x-empty">अपडेट लोड नहीं हो पाईं। इंटरनेट जाँचें और पेज रीफ़्रेश करें, या WhatsApp पर पूछें।</p>';
    $("count").textContent = "";
  }
  if (db) {
    var to = setTimeout(function () { if (!loaded) loadFail(); }, 15000);
    db.ref("form_seva/posts").on("value", function (snap) {
      clearTimeout(to);
      var v = snap.val() || {};
      POSTS = Object.keys(v).map(function (k) { var p = v[k] || {}; p.id = k; p.title = p.title || ""; return p; })
        .filter(function (p) { return p.title; })
        .sort(function (a, b) {
          var A = a.postDate || "", B = b.postDate || "";
          if (A !== B) return A < B ? 1 : -1;
          return (b.createdAt || 0) - (a.createdAt || 0);
        });
      loaded = true; render(); renderDue(); openFromHash();
    }, function (err) { console.error(err); clearTimeout(to); loadFail(); });

    db.ref("form_seva/settings").on("value", function (snap) {
      var s = snap.val() || {}, out = [];
      var wa = String(s.whatsapp || "").trim();
      if (wa) out.push('<a class="btn" href="' + esc(/^https?:\/\//i.test(wa) ? wa : "https://wa.me/" + wa.replace(/\D/g, "")) + '" target="_blank" rel="noopener">WhatsApp चैनल ↗</a>');
      if (BFS.safeUrl(s.telegram)) out.push('<a class="btn" href="' + esc(BFS.safeUrl(s.telegram)) + '" target="_blank" rel="noopener">Telegram ↗</a>');
      if (BFS.safeUrl(s.youtube)) out.push('<a class="btn" href="' + esc(BFS.safeUrl(s.youtube)) + '" target="_blank" rel="noopener">YouTube ↗</a>');
      if (String(s.upi || "").trim()) out.push('<p class="fineprint" style="width:100%">UPI से भुगतान: <strong>' + esc(String(s.upi).trim()) + "</strong> (भुगतान से पहले WhatsApp पर रकम पक्की कर लें)</p>");
      $("social").innerHTML = out.join("");
      $("join").hidden = !out.length;
    }, function () { $("join").hidden = true; });
  } else loadFail();

  // services
  $("svc").innerHTML = BFS.SERVICES.map(function (s, i) {
    return '<tr><th scope="row">' + esc(s[0]) + (s[2] ? "<small>" + esc(s[2]) + "</small>" : "") + '</th><td class="num">₹' + s[1] +
      '</td><td><button type="button" class="x-cta" data-svc="' + i + '">बुक करें</button></td></tr>';
  }).join("");

  // details
  function openInfo(p) {
    if (!p) return;
    var docs = lines(p.documents), steps = lines(p.steps), link = BFS.safeUrl(p.officialLink);
    $("info-cat").innerHTML = '<span class="chip">' + esc(BFS.catName(p.category)) + "</span>";
    $("info-title").textContent = p.title;
    $("info-body").innerHTML =
      (p.desc ? '<div><h3>यह क्या है</h3><p class="x-pre">' + esc(p.desc) + "</p></div>" : "") +
      '<dl class="x-facts">' + (p.postDate ? "<dt>अपडेट</dt><dd>" + esc(BFS.hDate(p.postDate)) + "</dd>" : "") +
      "<dt>अंतिम तिथि</dt><dd>" + (lastMs(p) ? esc(BFS.hDate(p.lastDate)) + (isOpen(p) ? "" : " (निकल गई)") : "आधिकारिक नोटिस देखें") +
      "</dd><dt>फ़ीस</dt><dd>" + esc(p.fee || "आधिकारिक नोटिस देखें") + "</dd></dl>" +
      (docs.length ? "<div><h3>ज़रूरी डॉक्यूमेंट</h3><ul>" + docs.map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("") + "</ul></div>" : "") +
      (steps.length ? "<div><h3>आवेदन के स्टेप</h3><ol>" + steps.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol></div>" : "") +
      '<p class="fineprint">आवेदन से पहले आधिकारिक वेबसाइट पर जानकारी ज़रूर जाँचें।</p>' +
      '<div class="x-actions">' + (link ? '<a class="x-btn" href="' + esc(link) + '" target="_blank" rel="noopener">आधिकारिक वेबसाइट ↗</a>' : "") +
      '<button type="button" class="x-cta" data-order="' + esc(p.id) + '">फ़ॉर्म हमसे भरवाएँ ₹' + price(p) + "</button>" +
      '<button type="button" class="x-btn" data-share="' + esc(p.id) + '">WhatsApp पर शेयर करें</button></div>';
    if (!$("dlg-info").open) $("dlg-info").showModal();
    if (location.hash !== "#post-" + p.id) history.replaceState(null, "", "#post-" + p.id);
  }
  $("dlg-info").addEventListener("close", function () {
    if (/^#post-/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);
  });
  function openFromHash() {
    var m = /^#post-(.+)$/.exec(location.hash);
    if (!m) return;
    var p = byId(decodeURIComponent(m[1]));
    if (p && !$("dlg-info").open && !$("dlg-order").open) openInfo(p);
  }
  window.addEventListener("hashchange", openFromHash);

  function share(p) {
    var url = BFS.PAGE + "#post-" + encodeURIComponent(p.id);
    var t = "📢 " + p.title + (lastMs(p) && isOpen(p) ? "\nअंतिम तिथि: " + BFS.hDate(p.lastDate) : "") +
      "\nपूरी जानकारी और फ़ॉर्म भरवाने के लिए देखें:\n" + url + "\n— सरकारीसेतु";
    window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank", "noopener");
  }

  // order
  $("district").insertAdjacentHTML("beforeend", DISTRICTS.map(function (d) { return "<option>" + d + "</option>"; }).join(""));
  var form = $("oform"), cur = { price: 50, category: "" }, busy = false;
  function openOrder(name, amt) {
    if ($("dlg-info").open) $("dlg-info").close();
    form.reset(); form.hidden = false; $("odone").hidden = true; $("oerr").hidden = true; $("copied").hidden = true;
    form.elements.form.value = name || "";
    cur.price = amt;
    $("order-price").textContent = "हमारा चार्ज ₹" + amt + " · सरकारी फ़ीस अलग से";
    $("dlg-order").showModal();
    setTimeout(function () { form.elements.name.focus(); }, 30);
  }
  function newId() {
    var A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", b = new Uint8Array(8), s = "";
    (window.crypto || window.msCrypto).getRandomValues(b);
    for (var i = 0; i < 8; i++) s += A[b[i] % A.length];
    return "BFS-" + s;
  }
  function saveOrder(data, tries) {
    var id = newId();
    return db.ref("form_seva/orders/" + id).set(data).then(function () { return id; }, function (e) {
      if (tries > 0) return saveOrder(data, tries - 1);
      throw e;
    });
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy) return;
    var f = form.elements, err = [];
    var mob = f.mobile.value.replace(/\D/g, "").replace(/^(91|0)(?=[6-9]\d{9}$)/, "");
    if (!f.name.value.trim()) err.push("नाम");
    if (!/^[6-9]\d{9}$/.test(mob)) err.push("सही 10 अंकों का मोबाइल नंबर");
    if (!f.form.value.trim()) err.push("फ़ॉर्म का नाम");
    if (!f.district.value) err.push("राज्य");
    if (!f.cat.value) err.push("कैटेगरी");
    if (err.length) { $("oerr").textContent = "कृपया भरें: " + err.join(", "); $("oerr").hidden = false; return; }
    if (!db) { $("oerr").textContent = "सर्वर से कनेक्ट नहीं हो पाया। सीधे WhatsApp पर मैसेज करें।"; $("oerr").hidden = false; return; }
    busy = true; $("osubmit").disabled = true; $("osubmit").textContent = "सेव हो रहा है…"; $("oerr").hidden = true;
    var data = {
      name: f.name.value.trim().slice(0, 80), mobile: mob, form: f.form.value.trim().slice(0, 180),
      district: f.district.value, category: f.cat.value, message: f.msg.value.trim().slice(0, 900),
      status: "प्राप्त", price: cur.price, createdAt: firebase.database.ServerValue.TIMESTAMP
    };
    // open a window now (user gesture) so popup blockers allow WhatsApp after the save finishes
    var win = null;
    try { win = window.open("", "_blank"); } catch (x) {}
    saveOrder(data, 2).then(function (id) {
      var text = "नमस्ते सरकारीसेतु,\nमुझे फ़ॉर्म भरवाना है।\n\n" +
        "ऑर्डर ID: " + id + "\nनाम: " + data.name + "\nमोबाइल: " + mob + "\nफ़ॉर्म: " + data.form +
        "\nराज्य: " + data.district + "\nकैटेगरी: " + data.category + "\nसर्विस चार्ज: ₹" + data.price +
        (data.message ? "\nसंदेश: " + data.message : "") + "\n\nमैं डॉक्यूमेंट यहीं भेज रहा/रही हूँ।";
      var url = "https://wa.me/" + BFS.WA + "?text=" + encodeURIComponent(text);
      if (win && !win.closed) { try { win.location.href = url; } catch (x) { window.open(url, "_blank"); } }
      else window.open(url, "_blank");
      $("oid").textContent = id; $("wa-again").href = url; $("sid").value = id;
      try { localStorage.setItem("bfs_last_order", id); } catch (x) {}
      form.hidden = true; $("odone").hidden = false;
    }).catch(function (e2) {
      console.error(e2);
      if (win && !win.closed) win.close();
      $("oerr").textContent = "ऑर्डर सेव नहीं हो पाया। इंटरनेट जाँचकर दोबारा दबाएँ, या सीधे WhatsApp (+91 70094 66362) पर मैसेज करें।";
      $("oerr").hidden = false;
    }).then(function () { busy = false; $("osubmit").disabled = false; $("osubmit").textContent = "ऑर्डर करें और WhatsApp पर भेजें"; });
  });
  $("copy-id").addEventListener("click", function () {
    var id = $("oid").textContent;
    function ok() { $("copied").hidden = false; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(id).then(ok, fallback); else fallback();
    function fallback() { var t = document.createElement("textarea"); t.value = id; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); ok(); } catch (x) {} t.remove(); }
  });
  $("see-status").addEventListener("click", function () {
    $("dlg-order").close(); lookup($("oid").textContent); $("status").scrollIntoView({ behavior: "smooth" });
  });

  // global clicks
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-info],[data-order],[data-svc],[data-close],[data-share]");
    if (!t) return;
    if (t.hasAttribute("data-close")) { t.closest("dialog").close(); return; }
    if (t.dataset.info) openInfo(byId(t.dataset.info));
    else if (t.dataset.share) { var ps = byId(t.dataset.share); if (ps) share(ps); }
    else if (t.dataset.order) { var p = byId(t.dataset.order); if (p) openOrder(p.title, price(p)); }
    else if (t.dataset.svc) { var s = BFS.SERVICES[+t.dataset.svc]; openOrder(s[0] + (s[2] ? " (" + s[2] + ")" : ""), s[1]); }
  });
  [].forEach.call(document.querySelectorAll("dialog"), function (d) {
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
  });

  // status (live)
  var STAGES = [["प्राप्त", "ऑर्डर मिल गया है।"], ["डॉक्यूमेंट जाँच", "आपके भेजे डॉक्यूमेंट जाँचे जा रहे हैं।"], ["फ़ॉर्म भरा गया", "फ़ॉर्म आधिकारिक पोर्टल पर भरा गया।"], ["रसीद भेजी गई", "फ़ॉर्म और रसीद PDF WhatsApp पर भेजी गई।"]];
  var watching = null;
  function fmtTime(ms) { return ms ? BFS.hDate(new Date(ms).toISOString()) : ""; }
  function lookup(raw) {
    var id = String(raw || "").trim().toUpperCase().replace(/\s+/g, "");
    if (/^[A-Z0-9]{8}$/.test(id)) id = "BFS-" + id;
    $("sid").value = id;
    if (!/^BFS-[A-Z0-9]{8}$/.test(id)) { $("serr").textContent = "ऑर्डर ID ऐसे लिखें: BFS- और उसके बाद 8 अक्षर/अंक (जैसे BFS-7KQ2M9XA)"; $("serr").hidden = false; $("sout").innerHTML = ""; return; }
    $("serr").hidden = true;
    if (!db) { $("sout").innerHTML = '<p class="x-empty">सर्वर से कनेक्ट नहीं हो पाया।</p>'; return; }
    if (watching) watching.off();
    watching = db.ref("form_seva/orders/" + id);
    $("sout").innerHTML = '<div class="x-skel" style="height:120px"></div>';
    watching.on("value", function (snap) {
      var o = snap.val();
      if (!o) { $("sout").innerHTML = '<p class="x-empty">इस ID का कोई ऑर्डर नहीं मिला। ID दोबारा जाँचें, या WhatsApp पर पूछें।</p>'; return; }
      var head = '<p class="fineprint" style="margin-bottom:12px"><strong>' + esc(id) + "</strong> · " + esc(o.form || "") +
        (o.createdAt ? " · ऑर्डर: " + esc(fmtTime(o.createdAt)) : "") + "</p>";
      var note = o.adminNote ? '<p class="x-note" style="margin-top:12px"><strong>हमारा संदेश:</strong> <span class="x-pre">' + esc(o.adminNote) + "</span></p>" : "";
      if (o.status === "रद्द") { $("sout").innerHTML = head + '<p class="x-empty">यह ऑर्डर रद्द कर दिया गया है।</p>' + note; return; }
      var n = 0; for (var i = 0; i < STAGES.length; i++) if (STAGES[i][0] === o.status) n = i;
      $("sout").innerHTML = head + '<ol class="timeline">' + STAGES.map(function (s, i) {
        return "<li" + (i === n ? ' class="is-current"' : "") + '><p class="timeline__when">' + s[0] + '</p><div class="timeline__what">' + s[1] + "</div>" +
          (i < n || (i === n && n === STAGES.length - 1) ? '<p><span class="chip">पूरा</span></p>' : i === n ? '<p><span class="chip chip--solid">अभी</span></p>' : '<p><span class="chip">बाकी</span></p>') + "</li>";
      }).join("") + "</ol>" + note;
    }, function () { $("sout").innerHTML = '<p class="x-empty">स्टेटस लोड नहीं हो पाया। ID जाँचें और दोबारा कोशिश करें।</p>'; });
  }
  $("sform").addEventListener("submit", function (e) { e.preventDefault(); lookup($("sid").value); });
  try { var last = localStorage.getItem("bfs_last_order"); if (last && !$("sid").value) $("sid").value = last; } catch (x) {}
  var qm = /[?&]order=(BFS-[A-Za-z0-9]{8})/.exec(location.search);
  if (qm) { lookup(qm[1]); }
})();
