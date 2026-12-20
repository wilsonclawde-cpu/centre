/* Kesteven Business Centre: shared extras (loaded on every page).
   - Mobile quick bar: "Book a viewing" + WhatsApp (shown only when a number is set
     in vacancies.json -> contact.whatsapp, e.g. "447700900123") + offer chip while
     vacancies.json -> offer is live.
   - Enquiry prefill: links with data-office="Office 7" or ?office=Office%207 select
     "Office space", fill the office into the form and the email.
   - Analytics: set UMAMI_ID below to switch on Umami (cookieless, free Hobby plan).
     Goals tracked: book-viewing, whatsapp, enquire-office, enquiry-submit. */
(function () {
  var UMAMI_ID = ""; // paste the Umami website ID here to enable analytics

  function track(name, data) {
    try { if (window.umami && window.umami.track) window.umami.track(name, data || {}); } catch (e) {}
  }
  if (UMAMI_ID) {
    var s = document.createElement("script");
    s.defer = true;
    s.src = "https://cloud.umami.is/script.js";
    s.setAttribute("data-website-id", UMAMI_ID);
    s.setAttribute("data-domains", "centre.tagsleaford.com");
    document.head.appendChild(s);
  }

  /* ---------- mobile quick bar ---------- */
  var pill = document.querySelector(".float-pill");
  var isMeeting = /meeting-room/.test(location.pathname);
  if (pill) {
    var css = document.createElement("style");
    css.textContent =
      ".float-pill{flex-wrap:nowrap}.float-pill .wa{background:#1F8A4C;color:#fff}" +
      ".float-pill .offer-chip{position:absolute;left:50%;top:-30px;transform:translateX(-50%);white-space:nowrap;" +
      "background:#FF5A1F;color:#0B0C10;font:700 .78rem/1 var(--display,sans-serif);padding:7px 12px;border-radius:999px;" +
      "box-shadow:0 8px 20px -8px rgba(0,0,0,.5)}" +
      ".float-pill.is-hidden{opacity:0;pointer-events:none;transform:translate(-50%,20px)}" +
      ".float-pill{transition:opacity .25s,transform .25s}";
    document.head.appendChild(css);
    var tel = pill.querySelector('a[href^="tel:"]');
    if (tel) tel.remove();
    var primary = pill.querySelector("a.primary");
    if (primary && !isMeeting) {
      primary.textContent = "Book a viewing";
      primary.setAttribute("data-umami-event", "book-viewing");
    }
    var enq = document.getElementById("enquire");
    if (enq && "IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        en.forEach(function (e) { pill.classList.toggle("is-hidden", e.isIntersecting); });
      }, { threshold: 0.15 }).observe(enq);
    }
  }

  fetch("/vacancies.json?v=" + Math.floor(Date.now() / 3.6e6))
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || !pill) return;
      var wa = d.contact && String(d.contact.whatsapp || "").replace(/\D/g, "");
      if (wa) {
        var a = document.createElement("a");
        a.className = "wa";
        a.href = "https://wa.me/" + wa + "?text=" + encodeURIComponent("Hi, I'm interested in an office at Kesteven Business Centre.");
        a.rel = "noopener";
        a.textContent = "WhatsApp";
        a.setAttribute("data-umami-event", "whatsapp");
        pill.insertBefore(a, pill.firstChild);
      }
      var of = d.offer;
      if (of && of.until && !isMeeting && new Date() <= new Date(of.until + "T23:59:59")) {
        var chip = document.createElement("span");
        chip.className = "offer-chip";
        chip.textContent = of.title || "Offer";
        pill.appendChild(chip);
      }
    })
    .catch(function () {});

  /* ---------- enquiry prefill ---------- */
  function setSelect(id, text) {
    var el = document.getElementById(id);
    if (!el) return;
    for (var i = 0; i < el.options.length; i++) {
      if (el.options[i].text === text) { el.selectedIndex = i; return; }
    }
  }
  function applyOffice(name) {
    if (!name) return;
    var form = document.querySelector("#enquire form");
    if (!form) return;
    setSelect("enquiry_type", "Office space");
    setSelect("service", "Office space to rent");
    var hid = document.getElementById("office_field");
    if (!hid) {
      hid = document.createElement("input");
      hid.type = "hidden"; hid.name = "office"; hid.id = "office_field";
      form.appendChild(hid);
    }
    hid.value = name;
    var msg = document.getElementById("message");
    var line = "I'm interested in " + name + ".";
    if (msg && msg.value.indexOf(line) < 0) msg.value = line + (msg.value ? " " + msg.value : " ");
    var sub = form.querySelector('input[name="subject"]');
    if (sub) sub.value = "Viewing request: " + name + " — Kesteven Business Centre";
  }
  function officeFromUrl() {
    var m = /[?&]office=([^&#]+)/.exec(location.search);
    try { return m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : ""; } catch (e) { return ""; }
  }
  var fromUrl = officeFromUrl();
  if (fromUrl) {
    applyOffice(fromUrl);
    var sec = document.getElementById("enquire");
    if (sec) setTimeout(function () { sec.scrollIntoView(); }, 60);
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[data-office]") : null;
    if (!a) return;
    var name = a.getAttribute("data-office");
    track("enquire-office", { office: name });
    if (a.getAttribute("href").charAt(0) === "#") applyOffice(name);
  });

  /* ---------- goal: enquiry submitted ---------- */
  var f = document.querySelector("#enquire form");
  if (f) {
    f.addEventListener("submit", function () {
      var t = document.getElementById("enquiry_type");
      var o = document.getElementById("office_field");
      track("enquiry-submit", { type: t ? t.value : "", office: o ? o.value : "" });
    });
  }
})();
