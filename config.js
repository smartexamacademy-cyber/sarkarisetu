/* सरकारीसेतु — shared config (Firebase web config is public by design; security is in database rules) */
var BFS = {
  firebase: {
    apiKey: "AIzaSyAmBGqLzAyMyYgADKOOZIv8GQm6fxxNdw4",
    authDomain: "smart-exam-academy-b7101.firebaseapp.com",
    databaseURL: "https://smart-exam-academy-b7101-default-rtdb.firebaseio.com",
    projectId: "smart-exam-academy-b7101",
    storageBucket: "smart-exam-academy-b7101.firebasestorage.app",
    messagingSenderId: "894421555422",
    appId: "1:894421555422:web:116442b9bcad4d6eba0a4f"
  },
  ADMIN_UID: "pVswqBDmQ3YHH6BNMdIan2li55y1",
  WA: "917009466362",
  PAGE: "https://smartexamacademy-cyber.github.io/sarkarisetu/",
  CATS: [
    ["all", "सभी"], ["jobs", "नई नौकरी"], ["result", "रिज़ल्ट"], ["admit", "एडमिट कार्ड"],
    ["scholarship", "स्कॉलरशिप"], ["yojana", "सरकारी योजना"], ["admission", "एडमिशन"]
  ],
  PRICE_BY_CAT: { jobs: 50, scholarship: 50, admission: 70, yojana: 40, result: 20, admit: 20 },
  SERVICES: [
    ["सरकारी नौकरी फ़ॉर्म", 50, ""],
    ["स्कॉलरशिप फ़ॉर्म", 50, "PMS / NSP"],
    ["यूनिवर्सिटी रजिस्ट्रेशन / एडमिशन", 70, ""],
    ["प्रमाण पत्र आवेदन (जाति / आय / निवास)", 40, ""],
    ["आधार / पैन सुधार मार्गदर्शन", 30, ""],
    ["रिज़ल्ट / एडमिट कार्ड डाउनलोड", 20, ""]
  ],
  STATUSES: ["प्राप्त", "डॉक्यूमेंट जाँच", "फ़ॉर्म भरा गया", "रसीद भेजी गई", "रद्द"],
  MONTHS: ["जनवरी","फ़रवरी","मार्च","अप्रैल","मई","जून","जुलाई","अगस्त","सितंबर","अक्टूबर","नवंबर","दिसंबर"]
};
BFS.catName = function (c) { for (var i = 0; i < BFS.CATS.length; i++) if (BFS.CATS[i][0] === c) return BFS.CATS[i][1]; return c || ""; };
BFS.esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
BFS.safeUrl = function (u) { u = String(u || "").trim(); return /^https?:\/\//i.test(u) ? u : ""; };
BFS.hDate = function (iso) {
  if (!iso) return "";
  var d = new Date(iso.length <= 10 ? iso + "T00:00:00+05:30" : iso);
  if (isNaN(d)) return iso;
  // show in IST
  var ist = new Date(d.getTime() + (330 + d.getTimezoneOffset()) * 60000);
  var s = ist.getDate() + " " + BFS.MONTHS[ist.getMonth()] + " " + ist.getFullYear();
  if (iso.length > 10) {
    var h = ist.getHours(), m = ist.getMinutes();
    var ap = (h >= 20 || h < 4) ? "रात" : h < 12 ? "सुबह" : h < 17 ? "दोपहर" : "शाम";
    s += ", " + ap + " " + (h % 12 || 12) + ":" + (m < 10 ? "0" : "") + m + " बजे";
  }
  return s;
};
