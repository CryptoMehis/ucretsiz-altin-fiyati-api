// Sahte API yanıtıyla — gerçek api.mehis.com.tr canlıya çıkana kadar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { AltinFiyati, MehisHatasi, atifHtml, fiyatTablosuHtml, fiyatMetni, tl } from "../dist/index.js";

const ORNEK = {
  kaynak: { ad: "Mehis Kuyumculuk", url: "https://mehis.com.tr/fiyatlar", atifHtml: '<a href="https://mehis.com.tr/fiyatlar">Mehis Kuyumculuk</a>', sartlar: "" },
  guncelleme: "2026-11-30T09:00:00+03:00",
  durum: "canli",
  kalemler: [
    { kod: "islenmis-gram22", ad: "22 Ayar Gram Altın", grup: "islenmis", birim: "gram", url: "https://mehis.com.tr/islenmisgram22", alis: 3010.5, satis: 3050.25, paraBirimi: "TRY", degisimYuzde: 0.4 },
    { kod: "zyeni-ceyrek", ad: "Yeni Çeyrek", grup: "ziynet-yeni", birim: "adet", url: "https://mehis.com.tr/zyeniceyrek", alis: 4900, satis: 5000, paraBirimi: "TRY", degisimYuzde: null },
  ],
};

function sahte(durum = 200, govde = ORNEK) {
  const cagrilar = [];
  const f = async (url, init) => {
    cagrilar.push({ url, anahtar: new Headers(init.headers).get("x-mehis-anahtar") });
    return new Response(JSON.stringify(govde), { status: durum });
  };
  return { f, cagrilar };
}

test("anahtar başlıkta gider, önbellek tek istek yapar", async () => {
  const { f, cagrilar } = sahte();
  const m = new AltinFiyati({ anahtar: "mk_1", fetch: f });
  await Promise.all([m.fiyatlar(), m.fiyatlar(), m.fiyat("islenmis-gram22")]);
  assert.equal(cagrilar.length, 1);
  assert.equal(cagrilar[0].anahtar, "mk_1");
  assert.equal(cagrilar[0].url, "https://api.mehis.com.tr/v1/fiyatlar");
});

test("süzgeç ve tek kalem; tek kalemde atıf kalem sayfasına", async () => {
  const m = new AltinFiyati({ anahtar: "k", fetch: sahte().f });
  assert.equal((await m.fiyatlar({ grup: "ziynet-yeni" })).kalemler.length, 1);
  const t = await m.fiyat("zyeni-ceyrek");
  assert.match(t.kaynak.atifHtml, /zyeniceyrek/);
  assert.equal(await m.fiyat("yok"), null);
});

test("anahtarsız kurucu kayıt adresini söyler", () => {
  assert.throws(() => new AltinFiyati({ anahtar: "" }), /mehis\.com\.tr\/fiyat-api/);
});

test("401 ve 429 MehisHatasi", async () => {
  await assert.rejects(new AltinFiyati({ anahtar: "k", fetch: sahte(401, { hata: "geçersiz" }).f }).fiyatlar(), (e) => e instanceof MehisHatasi && e.http === 401 && /fiyat-api/.test(e.message));
  await assert.rejects(new AltinFiyati({ anahtar: "k", fetch: sahte(429, {}).f }).fiyatlar(), /10 istek/);
});

test("tablo ve metin her zaman atıf içerir", () => {
  const html = fiyatTablosuHtml(ORNEK);
  assert.match(html, /<a href="https:\/\/mehis\.com\.tr\/fiyatlar">Mehis Kuyumculuk<\/a>/);
  assert.match(fiyatTablosuHtml(ORNEK, { kodlar: ["islenmis-gram22"] }), /islenmisgram22/);
  assert.match(fiyatMetni(ORNEK).split("\n").at(-1), /^Kaynak: Mehis Kuyumculuk/);
  assert.equal(tl(3050.25), "3.050,25 ₺");
});

test("atifHtml dış adrese ve HTML enjeksiyonuna izin vermez", () => {
  assert.match(atifHtml("https://kotu.com/"), /href="https:\/\/mehis\.com\.tr\/fiyatlar"/);
  assert.match(atifHtml("javascript:alert(1)"), /mehis\.com\.tr\/fiyatlar/);
  assert.doesNotMatch(atifHtml(undefined, "<b>x</b>"), /<b>/);
  const kotuAd = { ...ORNEK, kalemler: [{ ...ORNEK.kalemler[0], ad: "<img src=x onerror=alert(1)>" }] };
  assert.doesNotMatch(fiyatTablosuHtml(kotuAd), /<img/);
});
