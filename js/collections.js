(function () {
  function readJSON(id) {
    var node = document.getElementById(id);
    if (!node) return null;
    try { return JSON.parse(node.textContent); } catch (error) { return null; }
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function link(href, label) {
    var a = el("a", null, label);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }

  function norm(value) {
    return String(value).toLowerCase().normalize("NFKC");
  }

  /* ---------------- LP crate ---------------- */

  var records = readJSON("records-data");
  var crate = document.querySelector("[data-crate]");
  var dialog = document.querySelector("[data-dialog]");

  if (records && crate && dialog) {
    var grid = crate.querySelector("[data-grid]");
    var filter = crate.querySelector("#crate-filter");
    var count = crate.querySelector("[data-count]");
    var visible = records.slice();
    var current = -1;

    function large(cover) {
      return cover.replace("/500x500-", "/1000x1000-");
    }

    function fallbackTile(button, rec) {
      button.classList.add("is-text");
      button.querySelector(".rec-art").replaceWith(el("span", "rec-text", rec.album));
    }

    records.forEach(function (rec, index) {
      var li = el("li");
      var button = el("button", "rec");
      button.type = "button";
      button.dataset.index = index;
      button.setAttribute("aria-label", rec.artist + " — " + rec.album);

      var disc = el("span", "rec-disc");
      disc.setAttribute("aria-hidden", "true");
      var img = el("img", "rec-art");
      img.src = rec.cover;
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", function () { fallbackTile(button, rec); });

      var caption = el("span", "rec-caption");
      caption.appendChild(el("span", "rec-album", rec.album));
      caption.appendChild(el("span", "rec-artist", rec.artist));

      button.appendChild(disc);
      button.appendChild(img);
      button.appendChild(caption);
      button.addEventListener("click", function () { open(index); });
      li.appendChild(button);
      grid.appendChild(li);
      rec._li = li;
      rec._key = norm(rec.artist + " " + rec.album);
    });

    function applyFilter() {
      var q = norm(filter.value.trim());
      visible = records.filter(function (rec) {
        var hit = !q || rec._key.indexOf(q) !== -1;
        rec._li.hidden = !hit;
        return hit;
      });
      count.textContent = visible.length === records.length
        ? records.length + " records"
        : visible.length + " of " + records.length;
    }

    function theme() {
      return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    }

    function render(rec) {
      dialog.querySelector("[data-artist]").textContent = rec.artist;
      dialog.querySelector("[data-album]").textContent = rec.album;

      var sleeve = dialog.querySelector("[data-sleeve]");
      sleeve.src = rec.deezer ? large(rec.cover) : rec.cover;
      sleeve.alt = "Cover of " + rec.album + " by " + rec.artist;
      dialog.querySelector("[data-disc-label]").src = rec.cover;

      var stage = dialog.querySelector(".record-stage");
      stage.classList.remove("is-out");
      void stage.offsetWidth;
      stage.classList.add("is-out");

      var player = dialog.querySelector("[data-player]");
      player.textContent = "";
      if (rec.deezer) {
        var frame = el("iframe");
        frame.title = "Preview of " + rec.album;
        frame.src = "https://widget.deezer.com/widget/" + theme() + "/album/" + rec.deezer + "?tracklist=true&radius=true";
        frame.allow = "encrypted-media; clipboard-write";
        frame.loading = "lazy";
        player.appendChild(frame);
      } else {
        player.appendChild(el("p", "player-note", "No streaming preview for this one — it lives on the shelf."));
      }

      var links = dialog.querySelector("[data-links]");
      links.textContent = "";
      var query = encodeURIComponent((rec.artist === "Various Artists" ? "" : rec.artist + " ") + rec.album);
      links.appendChild(link("https://open.spotify.com/search/" + query + "/albums", "Spotify"));
      if (rec.apple) links.appendChild(link(rec.apple, "Apple Music"));
      if (rec.deezer) links.appendChild(link("https://www.deezer.com/album/" + rec.deezer, "Deezer"));
    }

    function open(index) {
      current = index;
      render(records[index]);
      if (!dialog.open) dialog.showModal();
    }

    function step(delta) {
      if (!visible.length) return;
      var pos = visible.indexOf(records[current]);
      var next = visible[(pos + delta + visible.length) % visible.length];
      open(records.indexOf(next));
    }

    filter.addEventListener("input", applyFilter);
    crate.querySelector("[data-shuffle]").addEventListener("click", function () {
      if (!visible.length) return;
      open(records.indexOf(visible[Math.floor(Math.random() * visible.length)]));
    });
    dialog.querySelector("[data-close]").addEventListener("click", function () { dialog.close(); });
    dialog.querySelector("[data-prev]").addEventListener("click", function () { step(-1); });
    dialog.querySelector("[data-next]").addEventListener("click", function () { step(1); });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("keydown", function (event) {
      if (event.target.tagName === "INPUT") return;
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    });
    dialog.addEventListener("close", function () {
      dialog.querySelector("[data-player]").textContent = "";
      var button = grid.querySelector('[data-index="' + current + '"]');
      if (button) button.focus();
    });

    applyFilter();
  }

  /* ---------------- Perfume shelf ---------------- */

  var perfumes = readJSON("perfume-data");
  var scent = document.querySelector("[data-scent]");

  if (perfumes && scent) {
    var chipsBox = scent.querySelector("[data-notes]");
    var shelf = scent.querySelector("[data-scent-grid]");
    var tally = {};
    var label = {};
    var active = null;

    perfumes.forEach(function (p) {
      var seen = {};
      ["top", "heart", "base"].forEach(function (tier) {
        p[tier].forEach(function (note) {
          var key = norm(note);
          if (seen[key]) return;
          seen[key] = true;
          tally[key] = (tally[key] || 0) + 1;
          label[key] = note;
        });
      });
      p._keys = seen;
    });

    perfumes.forEach(function (p) {
      var li = el("li", "bottle fam-" + norm(p.family).replace(/[^a-z]+/g, "-"));
      var head = el("div", "bottle-head");
      head.appendChild(el("span", "bottle-brand", p.brand));
      head.appendChild(el("span", "bottle-family", p.family));
      li.appendChild(head);

      var name = el("h4", "bottle-name");
      name.appendChild(link(p.url, p.name));
      li.appendChild(name);
      li.appendChild(el("p", "bottle-conc", p.conc));

      var dl = el("dl", "pyramid");
      [["top", "Top"], ["heart", "Heart"], ["base", "Base"]].forEach(function (tier) {
        dl.appendChild(el("dt", null, tier[1]));
        var dd = el("dd");
        p[tier[0]].forEach(function (note, i) {
          if (i) dd.appendChild(document.createTextNode(", "));
          var span = el("span", "note", note);
          span.dataset.note = norm(note);
          dd.appendChild(span);
        });
        dl.appendChild(dd);
      });
      li.appendChild(dl);
      p._li = li;
      shelf.appendChild(li);
    });

    function select(key) {
      active = active === key ? null : key;
      chipsBox.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.note === (active || "")));
      });
      perfumes.forEach(function (p) {
        p._li.classList.toggle("is-dim", !!active && !p._keys[active]);
      });
      shelf.querySelectorAll(".note").forEach(function (n) {
        n.classList.toggle("is-hit", !!active && n.dataset.note === active);
      });
    }

    function chip(key, text, n) {
      var b = el("button", "chip-btn");
      b.type = "button";
      b.dataset.note = key;
      b.setAttribute("aria-pressed", "false");
      b.textContent = text;
      if (n) b.appendChild(el("span", "chip-count", String(n)));
      b.addEventListener("click", function () { select(key || null); });
      return b;
    }

    chipsBox.appendChild(chip("", "All"));
    Object.keys(tally)
      .filter(function (k) { return tally[k] > 1; })
      .sort(function (a, b) { return tally[b] - tally[a] || a.localeCompare(b); })
      .forEach(function (k) { chipsBox.appendChild(chip(k, label[k], tally[k])); });
    chipsBox.firstChild.setAttribute("aria-pressed", "true");
  }
})();
