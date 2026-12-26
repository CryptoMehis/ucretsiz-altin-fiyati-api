// Tepside seçilen kalemlere göre kod örneğini yazar. Betik kapalıysa sayfadaki hazır örnek kalır.
(function () {
  var kodlar = Array.prototype.slice.call(document.querySelectorAll("[data-kod]"));
  var sekmeler = Array.prototype.slice.call(document.querySelectorAll("[data-dil]"));
  var cikti = document.getElementById("ornek-kod");
  var kopya = document.getElementById("kopyala");
  var dil = "js";
  var API = "https://api.mehis.com.tr/v1/fiyatlar";

  function secili() {
    return kodlar.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })
      .map(function (b) { return b.dataset.kod; });
  }

  var yaz = {
    curl: function (k) {
      return 'curl "' + API + (k ? "?kalemler=" + k : "") + '" \\\n  -H "X-Mehis-Anahtar: $MEHIS_ANAHTAR"';
    },
    js: function (k) {
      return 'const yanit = await fetch(\n  "' + API + (k ? "?kalemler=" + k : "") + '",\n' +
        '  { headers: { "X-Mehis-Anahtar": process.env.MEHIS_ANAHTAR } }\n);\n' +
        "if (!yanit.ok) throw new Error(`API ${yanit.status}`);\n\n" +
        "const { kalemler, kaynak } = await yanit.json();\n" +
        "for (const k of kalemler) console.log(k.ad, k.alis, k.satis);\n" +
        "console.log(kaynak.atifHtml);";
    },
    python: function (k) {
      return "import os, requests\n\nyanit = requests.get(\n    \"" + API + '",\n' +
        (k ? '    params={"kalemler": "' + k + '"},\n' : "") +
        '    headers={"X-Mehis-Anahtar": os.environ["MEHIS_ANAHTAR"]},\n    timeout=10,\n)\n' +
        "yanit.raise_for_status()\nveri = yanit.json()\n\n" +
        'for k in veri["kalemler"]:\n    print(k["ad"], k["alis"], k["satis"])\n' +
        'print(veri["kaynak"]["atifHtml"])';
    },
    php: function (k) {
      return "<?php\n$ayar = stream_context_create(['http' => [\n  'header' => 'X-Mehis-Anahtar: ' . getenv('MEHIS_ANAHTAR'),\n  'timeout' => 8,\n]]);\n" +
        "$veri = json_decode(file_get_contents(\n  '" + API + (k ? "?kalemler=" + k : "") + "',\n  false, $ayar\n), true);\n\n" +
        "foreach ($veri['kalemler'] as $k) {\n  echo $k['ad'], ' ', $k['alis'], ' ', $k['satis'], \"\\n\";\n}\n" +
        "echo $veri['kaynak']['atifHtml'];";
    },
    html: function (k) {
      return '<div class="mehis-fiyat" data-mehis-fiyat\n     data-anahtar="mhs_..."' +
        (k ? '\n     data-kalemler="' + k + '"' : "") + ">\n" +
        '  Kaynak: <a href="https://mehis.com.tr/fiyatlar"\n     data-mehis-atif>Mehis Kuyumculuk</a>\n</div>\n' +
        '<script async src="https://mehis.com.tr/widget.js"></' + "script>";
    }
  };

  function ciz() { cikti.textContent = yaz[dil](secili().join(",")); }

  function sec(b) {
    dil = b.dataset.dil;
    sekmeler.forEach(function (s) {
      s.setAttribute("aria-selected", String(s === b));
      s.tabIndex = s === b ? 0 : -1;
    });
    cikti.parentNode.setAttribute("aria-labelledby", b.id);
    ciz();
  }

  kodlar.forEach(function (b) {
    b.addEventListener("click", function () {
      b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
      ciz();
    });
  });
  sekmeler.forEach(function (b, i) {
    b.addEventListener("click", function () { sec(b); });
    b.addEventListener("keydown", function (e) {
      var yon = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!yon) return;
      var s = sekmeler[(i + yon + sekmeler.length) % sekmeler.length];
      s.focus();
      sec(s);
    });
  });
  kopya.addEventListener("click", function () {
    navigator.clipboard.writeText(cikti.textContent).then(function () {
      var eski = kopya.textContent;
      kopya.textContent = kopya.dataset.tamam;
      setTimeout(function () { kopya.textContent = eski; }, 1800);
    });
  });
  ciz();
})();
