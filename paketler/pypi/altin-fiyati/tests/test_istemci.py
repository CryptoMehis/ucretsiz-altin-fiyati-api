"""Sahte API yanıtıyla — gerçek api.mehis.com.tr canlıya çıkana kadar."""
import json
import unittest

from altin_fiyati import AltinFiyati, MehisHatasi, atif_html, fiyat_metni, fiyat_tablosu_html, tl

ORNEK = {
    "kaynak": {"ad": "Mehis Kuyumculuk", "url": "https://mehis.com.tr/fiyatlar", "atifHtml": "", "sartlar": ""},
    "guncelleme": "2026-11-30T09:00:00+03:00",
    "durum": "canli",
    "kalemler": [
        {"kod": "islenmis-gram22", "ad": "22 Ayar Gram Altın", "grup": "islenmis", "birim": "gram", "url": "https://mehis.com.tr/islenmisgram22", "alis": 3010.5, "satis": 3050.25, "paraBirimi": "TRY", "degisimYuzde": 0.4},
        {"kod": "zyeni-ceyrek", "ad": "Yeni Çeyrek", "grup": "ziynet-yeni", "birim": "adet", "url": "https://mehis.com.tr/zyeniceyrek", "alis": 4900, "satis": 5000, "paraBirimi": "TRY", "degisimYuzde": None},
    ],
}


def sahte(durum=200, govde=ORNEK):
    cagrilar = []

    def getir(url, basliklar, zaman):
        cagrilar.append((url, basliklar))
        return durum, json.dumps(govde).encode()

    return getir, cagrilar


class Testler(unittest.TestCase):
    def test_anahtar_ve_onbellek(self):
        g, c = sahte()
        m = AltinFiyati("mk_1", getirici=g)
        m.fiyatlar()
        m.fiyat("islenmis-gram22")
        self.assertEqual(len(c), 1)
        self.assertEqual(c[0][0], "https://api.mehis.com.tr/v1/fiyatlar")
        self.assertEqual(c[0][1]["X-Mehis-Anahtar"], "mk_1")

    def test_suzgec_tek_kalem(self):
        m = AltinFiyati("k", getirici=sahte()[0])
        self.assertEqual(len(m.fiyatlar(grup="ziynet-yeni")["kalemler"]), 1)
        self.assertIn("zyeniceyrek", m.fiyat("zyeni-ceyrek")["kaynak"]["atifHtml"])
        self.assertIsNone(m.fiyat("yok"))

    def test_anahtarsiz(self):
        with self.assertRaisesRegex(ValueError, "fiyat-api"):
            AltinFiyati("")

    def test_hatalar(self):
        with self.assertRaises(MehisHatasi) as e:
            AltinFiyati("k", getirici=sahte(401, {"hata": "geçersiz"})[0]).fiyatlar()
        self.assertEqual(e.exception.http, 401)
        with self.assertRaisesRegex(MehisHatasi, "10 istek"):
            AltinFiyati("k", getirici=sahte(429, {})[0]).fiyatlar()

    def test_gosterim_atif_icerir(self):
        self.assertIn('<a href="https://mehis.com.tr/fiyatlar">Mehis Kuyumculuk</a>', fiyat_tablosu_html(ORNEK))
        self.assertIn("islenmisgram22", fiyat_tablosu_html(ORNEK, kodlar=["islenmis-gram22"]))
        self.assertTrue(fiyat_metni(ORNEK).splitlines()[-1].startswith("Kaynak: Mehis Kuyumculuk"))
        self.assertEqual(tl(3050.25), "3.050,25 ₺")

    def test_guvenlik(self):
        self.assertIn("https://mehis.com.tr/fiyatlar", atif_html("https://kotu.com/"))
        self.assertIn("https://mehis.com.tr/fiyatlar", atif_html("javascript:alert(1)"))
        self.assertNotIn("<b>", atif_html(metin="<b>x</b>"))
        kotu = {**ORNEK, "kalemler": [{**ORNEK["kalemler"][0], "ad": "<img src=x>"}]}
        self.assertNotIn("<img", fiyat_tablosu_html(kotu))


if __name__ == "__main__":
    unittest.main()
