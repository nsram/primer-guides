/* Field Guides reading progress. Saves page and guide marks in this browser's
   localStorage under "primer-guides-progress", keyed by guide file stem.
   Example: {"sql-from-zero-to-pro": {"done": false, "pages": [2, 3],
              "ratings": {"2": {"difficulty": 3, "explained": 4}}}}
   Page ratings: difficulty (shown as "Level") 1 (easy) to 5 (hard), explained
   (shown as "Quality") 1 (low) to 5 (high). Ratings are always saved under the
   keys "difficulty" and "explained"; older "level" / "quality" keys are read too. */
(function () {
  "use strict";
  var KEY = "primer-guides-progress";

  function load() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY) || "{}");
      return data && typeof data === "object" ? data : {};
    } catch (e) {
      return {};
    }
  }
  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }
  function entry(data, stem) {
    var g = data[stem];
    if (!g || typeof g !== "object") g = {};
    if (!Array.isArray(g.pages)) g.pages = [];
    g.pages = g.pages.map(Number).filter(function (n) { return n > 0; });
    return g;
  }
  // Read a page rating: the stored "difficulty"/"explained" key first, then a
  // "level"/"quality" alias if one is ever present.
  var ALIAS = { difficulty: "level", explained: "quality" };
  function ratingOf(r, field) {
    if (!r || typeof r !== "object") return 0;
    var v = Number(r[field]);
    if (!(v >= 1 && v <= 5)) v = Number(r[ALIAS[field]]);
    return v >= 1 && v <= 5 ? v : 0;
  }
  function ratings(g) {
    if (!g.ratings || typeof g.ratings !== "object") g.ratings = {};
    return g.ratings;
  }
  function pageRating(g, n) {
    var r = ratings(g)[String(n)];
    return r && typeof r === "object" ? r : {};
  }
  function hasRatings(g) {
    var rs = ratings(g);
    return Object.keys(rs).some(function (k) {
      var r = rs[k];
      return r && typeof r === "object" && (ratingOf(r, "difficulty") || ratingOf(r, "explained"));
    });
  }
  function prune(data, stem) {
    var g = data[stem];
    if (!g) return;
    var rs = ratings(g);
    Object.keys(rs).forEach(function (k) {
      var r = rs[k];
      if (!r || typeof r !== "object") { delete rs[k]; return; }
      var d = ratingOf(r, "difficulty"), q = ratingOf(r, "explained");
      delete r.level; delete r.quality;
      if (d) r.difficulty = d; else delete r.difficulty;
      if (q) r.explained = q; else delete r.explained;
      if (!d && !q) delete rs[k];
    });
    if (!Object.keys(rs).length) delete g.ratings;
    if (!g.done && !g.pages.length && !g.ratings) delete data[stem];
  }
  // Average of one rating across the pages that have it, or null if none do.
  function average(g, field) {
    var rs = ratings(g), sum = 0, n = 0;
    Object.keys(rs).forEach(function (k) {
      var v = ratingOf(rs[k], field);
      if (v >= 1 && v <= 5) { sum += v; n++; }
    });
    return n ? sum / n : null;
  }
  function averagesText(g) {
    var d = average(g, "difficulty"), e = average(g, "explained");
    if (d === null && e === null) return "";
    return "Level " + (d === null ? "–" : d.toFixed(1)) + " · Quality " + (e === null ? "–" : e.toFixed(1));
  }
  var RATING_ROWS = [
    ["difficulty", "Level", "1 easy to 5 hard"],
    ["explained", "Quality", "1 low to 5 high"]
  ];
  function stemOf(href) {
    var name = (href || "").split("#")[0].split("?")[0].split("/").pop() || "";
    try { name = decodeURIComponent(name); } catch (e) {}
    return name.replace(/\.html?$/i, "");
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    if (tag === "button") n.type = "button";
    return n;
  }
  function bar(cls) {
    var b = el("span", "pg-bar" + (cls ? " " + cls : ""));
    b.setAttribute("aria-hidden", "true");
    b.appendChild(el("span", "pg-bar-fill"));
    return b;
  }
  function setBar(b, n, total) {
    var pct = total ? Math.max(0, Math.min(100, (n / total) * 100)) : 0;
    b.firstChild.style.width = pct + "%";
  }
  var CHECK = "\u2713";

  var css =
    "@media screen{.pg-page-controls{position:relative;width:8.5in;max-width:100%;margin:0 auto;padding:0 4px 6px;box-sizing:border-box}}" +
    ".pg-page-controls{z-index:50;display:flex;flex-direction:row;align-items:center;gap:6px;font:600 12px/1 Arial,'Helvetica Neue',sans-serif}" +
    ".pg-page-buttons{display:flex;gap:6px;align-items:center}" +
    ".pg-ratings{display:flex;flex-direction:column;gap:9px;padding:4px 6px;border-radius:8px;background:rgba(249,248,242,.88)}" +
    ".pg-rating-row{display:flex;align-items:center;gap:1px}" +
    ".pg-rating-label{width:46px;font:600 9px/1 Arial,'Helvetica Neue',sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#566059}" +
    /* Rating buttons are transparent hit areas; the visible shape is the inner .pg-shape. */
    ".pg-page-controls button.pg-dot{cursor:pointer;display:inline-flex;justify-content:center;align-items:center;min-width:18px;min-height:20px;margin:0;padding:2px 3px;border:0;border-radius:4px;background:transparent;box-sizing:border-box;-webkit-tap-highlight-color:transparent}" +
    ".pg-page-controls button.pg-dot .pg-shape{display:block;box-sizing:border-box;border:1.5px solid #9aa39b;background:transparent;pointer-events:none}" +
    ".pg-page-controls button.pg-level{align-items:flex-end}" +
    ".pg-page-controls button.pg-level .pg-shape{width:6px;border-radius:1.5px}" +
    ".pg-page-controls button.pg-level .pg-shape-1{height:6px}" +
    ".pg-page-controls button.pg-level .pg-shape-2{height:8px}" +
    ".pg-page-controls button.pg-level .pg-shape-3{height:10px}" +
    ".pg-page-controls button.pg-level .pg-shape-4{height:12px}" +
    ".pg-page-controls button.pg-level .pg-shape-5{height:14px}" +
    ".pg-page-controls button.pg-quality .pg-shape{width:12px;height:12px;border-radius:3px}" +
    ".pg-page-controls button.pg-level.pg-on .pg-shape{background:#e34a26;border-color:#e34a26}" +
    ".pg-page-controls button.pg-quality.pg-on .pg-shape{background:#1d7a4c;border-color:#1d7a4c}" +
    ".pg-page-controls button.pg-dot:focus-visible{outline:2px solid #ad3d21;outline-offset:0}" +
    ".pg-avg{white-space:nowrap;color:#566059}" +
    ".pg-guide .pg-avg{font-size:12px}" +
    ".pg-card-avg{margin:5px 0 0;color:#566059;font:600 10px/1.3 'Helvetica Neue',Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase}" +
    ".pg-page-controls button,.pg-guide button{cursor:pointer;border-radius:99px;border:1px solid #152520;background:#f9f8f2;color:#152520;font:600 12px/1 Arial,'Helvetica Neue',sans-serif;padding:6px 11px}" +
    ".pg-guide button.pg-is-done{background:#152520;color:#f9f8f2}" +
    ".pg-page-controls .pg-reset,.pg-guide .pg-reset{border-color:#9aa39b;color:#566059;background:transparent}" +
    /* Page Done button: gray with a muted check until done, then green with a white check. */
    ".pg-page-controls button.pg-mark-page{display:inline-flex;align-items:center;gap:4px;background:#e9ebe8;border-color:#c2c7c2;color:#5a635d}" +
    ".pg-page-controls button.pg-mark-page .pg-done-check{display:inline-block;font:700 12px/1 Arial,sans-serif;color:#8a938c}" +
    ".pg-page-controls button.pg-mark-page.pg-is-done{background:#1d7a4c;border-color:#1d7a4c;color:#fff}" +
    ".pg-page-controls button.pg-mark-page.pg-is-done .pg-done-check{color:#fff}" +
    /* Hover only on devices with a real pointer, and never on the rating shapes or the page Done button's state colors. */
    "@media (hover:hover){" +
      ".pg-guide button:hover{background:#e34a26;border-color:#e34a26;color:#fff}" +
      ".pg-page-controls .pg-reset:hover{background:#e34a26;border-color:#e34a26;color:#fff}" +
      ".pg-page-controls button.pg-mark-page:not(.pg-is-done):hover{background:#dde0dc;border-color:#a9afa9;color:#3f4742}" +
      ".pg-page-controls button.pg-mark-page.pg-is-done:hover{background:#17653e;border-color:#17653e;color:#fff}" +
      ".pg-page-controls button.pg-level:not(.pg-on):hover .pg-shape{border-color:#e34a26}" +
      ".pg-page-controls button.pg-quality:not(.pg-on):hover .pg-shape{border-color:#1d7a4c}" +
    "}" +
    ".pg-page-controls button:focus-visible,.pg-guide button:focus-visible{outline:3px solid #ad3d21;outline-offset:2px}" +
    ".pg-page-controls [hidden],.pg-guide [hidden]{display:none!important}" +
    ".pg-guide{display:flex;align-items:center;gap:8px;margin-left:auto;flex-wrap:wrap;font:600 13px/1 Arial,'Helvetica Neue',sans-serif;color:#152520}" +
    ".pg-guide .pg-count{white-space:nowrap;margin-right:4px}" +
    ".pg-bar{display:inline-block;position:relative;overflow:hidden;background:#e3e1d6;border-radius:99px;vertical-align:middle}" +
    ".pg-bar-fill{display:block;height:100%;width:0;background:#e34a26;border-radius:99px;transition:width .25s ease}" +
    ".pg-guide .pg-bar{width:110px;height:6px}" +
    ".pg-overall{display:flex;align-items:center;gap:10px;margin-left:auto;margin-right:18px;font:600 11px/1.3 'Helvetica Neue',Arial,sans-serif;text-transform:uppercase;letter-spacing:.09em;color:#566059;white-space:nowrap}" +
    ".pg-overall .pg-bar{width:120px;height:6px}" +
    ".pg-card-progress{display:flex;align-items:center;gap:8px;margin:8px 0 0}" +
    ".pg-card-progress .pg-bar{flex:1 1 auto;height:4px}" +
    ".pg-card{display:inline-block;padding:2px 7px;border-radius:99px;border:1px solid #c9cdc2;color:#566059;font:600 10px/1.3 'Helvetica Neue',Arial,sans-serif;letter-spacing:.06em;white-space:nowrap}" +
    ".pg-card.pg-is-done{background:#152520;border-color:#152520;color:#f9f8f2}" +
    "@media (max-width:720px){.top{flex-wrap:wrap}.mark{order:0}.totals{order:1}.pg-overall{order:2}.pg-overall{flex:1 0 100%;min-width:0;flex-wrap:wrap;justify-content:flex-end;row-gap:6px;margin:9px 0 0}.views{top:calc(92px + clamp(30px,5.45vw,36px) + 10px)}.pg-guide .pg-bar{width:70px}}" +
    "@media (max-width:420px){.pg-overall .pg-bar{width:70px}.pg-guide .pg-bar{display:none}}" +
    "@media print{.pg-page-controls,.pg-ratings,.pg-card-avg,.pg-guide,.pg-card,.pg-card-progress,.pg-overall,.pg-bar{display:none!important}}";

  function addStyles() {
    var s = el("style");
    s.id = "pg-progress-style";
    s.textContent = css;
    document.head.appendChild(s);
  }

  // A guide counts as done when it is marked done at guide level, or when
  // every one of its pages is marked done.
  function guideDone(g, total) {
    return !!g.done || (total > 0 && g.pages.length >= total);
  }

  function initGuide() {
    var stem = stemOf(location.pathname) || "index";
    // This guide has a running header at the top left of every page, so its page
    // controls sit at the top right instead, where the corner is empty.
    if (stem === "reverse-type-2-diabetes") document.body.classList.add("pg-controls-right");
    var pages = Array.prototype.slice.call(document.querySelectorAll("section.page[data-page]"));
    var total = pages.length;
    var nav = document.querySelector(".guide-nav-inner");

    var barWrap = el("div", "pg-guide");
    var gbar = bar();
    var count = el("span", "pg-count");
    count.setAttribute("aria-live", "polite");
    var markGuide = el("button", "pg-mark-guide", "Mark guide done");
    var resetGuide = el("button", "pg-reset", "Reset guide");
    barWrap.appendChild(gbar);
    barWrap.appendChild(count);
    var gavg = el("span", "pg-avg");
    barWrap.appendChild(gavg);
    barWrap.appendChild(markGuide);
    barWrap.appendChild(resetGuide);
    if (nav) nav.appendChild(barWrap);

    var controls = pages.map(function (page) {
      var num = page.getAttribute("data-page");
      var box = el("div", "pg-page-controls");
      var mark = el("button", "pg-mark-page");
      var check = el("span", "pg-done-check", CHECK);
      check.setAttribute("aria-hidden", "true");
      mark.appendChild(check);
      mark.appendChild(el("span", "pg-done-text", "Done"));
      var reset = el("button", "pg-reset", "Reset");
      mark.setAttribute("aria-label", "Page " + num + " done");
      reset.setAttribute("aria-label", "Reset page " + num);
      var buttons = el("div", "pg-page-buttons");
      buttons.appendChild(mark);
      buttons.appendChild(reset);
      box.appendChild(buttons);
      var ratingBox = el("div", "pg-ratings");
      var dots = {};
      RATING_ROWS.forEach(function (row) {
        var field = row[0];
        var line = el("div", "pg-rating-row pg-rating-" + field);
        var kind = field === "difficulty" ? "pg-level" : "pg-quality";
        line.setAttribute("role", "group");
        line.setAttribute("aria-label", row[1] + " of page " + num + ", " + row[2]);
        line.appendChild(el("span", "pg-rating-label", row[1]));
        dots[field] = [];
        for (var v = 1; v <= 5; v++) {
          (function (value) {
            var dot = el("button", "pg-dot " + kind);
            var shape = el("span", "pg-shape pg-shape-" + value);
            shape.setAttribute("aria-hidden", "true");
            dot.appendChild(shape);
            dot.setAttribute("aria-label", row[1] + " " + value + " of 5, page " + num);
            dot.title = row[1] + ": " + value + " of 5 (" + row[2] + ")";
            dot.addEventListener("click", function () {
              var data = load(), g = entry(data, stem), rs = ratings(g), key = String(num);
              var r = rs[key] && typeof rs[key] === "object" ? rs[key] : {};
              if (ratingOf(r, field) === value) delete r[field];
              else r[field] = value;
              delete r[ALIAS[field]];
              rs[key] = r;
              data[stem] = g;
              prune(data, stem);
              save(data);
              render();
            });
            line.appendChild(dot);
            dots[field].push(dot);
          })(v);
        }
        ratingBox.appendChild(line);
      });
      box.appendChild(ratingBox);
      // Screen-only controls sit in the gray gap just above their page, outside the page box.
      page.parentNode.insertBefore(box, page);
      mark.addEventListener("click", function () {
        var data = load(), g = entry(data, stem), n = Number(num);
        if (g.pages.indexOf(n) < 0) g.pages.push(n);
        g.pages.sort(function (a, b) { return a - b; });
        data[stem] = g;
        save(data);
        render();
      });
      reset.addEventListener("click", function () {
        var data = load(), g = entry(data, stem), n = Number(num);
        g.pages = g.pages.filter(function (p) { return p !== n; });
        delete ratings(g)[String(n)];
        data[stem] = g;
        prune(data, stem);
        save(data);
        render();
      });
      return { num: Number(num), mark: mark, reset: reset, dots: dots };
    });

    markGuide.addEventListener("click", function () {
      var data = load(), g = entry(data, stem);
      g.done = true;
      data[stem] = g;
      save(data);
      render();
    });
    resetGuide.addEventListener("click", function () {
      var data = load();
      delete data[stem];
      save(data);
      render();
    });

    function render() {
      var g = entry(load(), stem);
      controls.forEach(function (c) {
        var done = g.pages.indexOf(c.num) >= 0;
        var r = pageRating(g, c.num);
        c.mark.classList.toggle("pg-is-done", done);
        c.mark.setAttribute("aria-pressed", done ? "true" : "false");
        c.reset.hidden = !done && !ratingOf(r, "difficulty") && !ratingOf(r, "explained");
        RATING_ROWS.forEach(function (row) {
          var value = ratingOf(r, row[0]);
          c.dots[row[0]].forEach(function (dot, i) {
            var on = i < value;
            dot.classList.toggle("pg-on", on);
            dot.setAttribute("aria-pressed", i + 1 === value ? "true" : "false");
          });
        });
      });
      var n = controls.filter(function (c) { return g.pages.indexOf(c.num) >= 0; }).length;
      var complete = guideDone(g, total);
      setBar(gbar, complete ? total : n, total);
      count.textContent = (complete ? "Done \u00b7 " : "") + n + " of " + total + " pages done";
      markGuide.textContent = g.done ? "Guide done" : "Mark guide done";
      markGuide.classList.toggle("pg-is-done", !!g.done);
      markGuide.setAttribute("aria-pressed", g.done ? "true" : "false");
      resetGuide.hidden = !g.done && !g.pages.length && !hasRatings(g);
      var avgText = averagesText(g);
      gavg.textContent = avgText;
      gavg.hidden = !avgText;
    }
    window.addEventListener("storage", function (e) { if (e.key === KEY) render(); });
    render();
  }

  function initIndex() {
    var cards = Array.prototype.slice.call(document.querySelectorAll("article"));
    var totals = document.querySelector(".totals");
    var overall = null, obar = null, otext = null;
    if (totals) {
      overall = el("div", "pg-overall");
      obar = bar();
      otext = el("span", "pg-overall-text");
      otext.setAttribute("aria-live", "polite");
      overall.appendChild(obar);
      overall.appendChild(otext);
      totals.parentNode.insertBefore(overall, totals);
    }

    function render() {
      var data = load();
      var pagesDone = 0, pagesTotal = 0, guidesDone = 0;
      cards.forEach(function (card) {
        var link = card.querySelector('a[href^="HTML/"]');
        var meta = card.querySelector(".meta");
        if (!link || !meta) return;
        var stem = stemOf(link.getAttribute("href"));
        var pagesText = meta.textContent.match(/(\d+)\s+pages?/);
        var total = pagesText ? Number(pagesText[1]) : 0;
        var g = entry(data, stem);
        var n = Math.min(g.pages.length, total || g.pages.length);
        var done = guideDone(g, total);
        var row = card.querySelector(".pg-card-progress");
        if (!row) {
          row = el("div", "pg-card-progress");
          row.appendChild(bar());
          row.appendChild(el("span", "pg-card"));
          meta.parentNode.insertBefore(row, meta.nextSibling);
          var avgLine = el("div", "pg-card-avg");
          row.parentNode.insertBefore(avgLine, row.nextSibling);
        }
        setBar(row.querySelector(".pg-bar"), done ? total : n, total);
        var badge = row.querySelector(".pg-card");
        badge.textContent = done ? CHECK + " Done" : n + " of " + total;
        badge.classList.toggle("pg-is-done", done);
        var avgLine = card.querySelector(".pg-card-avg");
        if (avgLine) {
          var t = averagesText(g);
          avgLine.textContent = t;
          avgLine.hidden = !t;
        }
        pagesDone += n;
        pagesTotal += total;
        if (done) guidesDone++;
      });
      if (overall) {
        setBar(obar, pagesDone, pagesTotal);
        otext.textContent = pagesDone + " of " + pagesTotal + " pages \u00b7 " + guidesDone + " guide" + (guidesDone === 1 ? "" : "s") + " done";
      }
    }
    window.addEventListener("storage", function (e) { if (e.key === KEY) render(); });
    window.addEventListener("pageshow", render);
    render();
  }

  function start() {
    addStyles();
    if (document.querySelector("section.page[data-page]")) initGuide();
    else if (document.querySelector("article a[href^='HTML/']")) initIndex();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
