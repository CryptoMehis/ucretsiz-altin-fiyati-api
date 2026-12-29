"""altin-fiyati — Ücretsiz altın fiyatı API'si: canlı gram altın, çeyrek, yarım, tam, külçe (TL).

Free gold price API for Turkey. Veri: Mehis Kuyumculuk. Standard library only.

Kullanım ücretsiz; tek şart, fiyatı gösterdiğiniz yerde kaynak bağlantısı.
``atif_html()`` ve ``fiyat_tablosu_html()`` bunu sizin yerinize ekler.
Ücretsiz anahtar: https://mehis.com.tr/fiyat-api
"""

from __future__ import annotations

import html
import json
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Callable, Dict, Iterable, List, Optional

__all__ = [
    "AltinFiyati",
    "MehisHatasi",
    "atif_html",
    "atif_markdown",
    "fiyat_tablosu_html",
    "fiyat_metni",
    "tl",
    "KAYIT_URL",
]
__version__ = "1.0.1"

VARSAYILAN_TABAN = "https://api.mehis.com.tr"
KAYIT_URL = "https://mehis.com.tr/fiyat-api/kayit"
_VARSAYILAN_ATIF = "https://mehis.com.tr/fiyatlar"

Yanit = Dict[str, Any]
Getirici = Callable[[str, Dict[str, str], float], "tuple[int, bytes]"]


class MehisHatasi(Exception):
    """API hatası. ``http`` alanı durum kodunu taşır."""

    def __init__(self, http: int, mesaj: str) -> None:
        super().__init__(mesaj)
        self.http = http


def _urllib_getir(url: str, basliklar: Dict[str, str], zaman_asimi: float) -> "tuple[int, bytes]":
    istek = urllib.request.Request(url, headers=basliklar)
    try:
        with urllib.request.urlopen(istek, timeout=zaman_asimi) as r:  # noqa: S310 (sabit https taban)
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read() or b"{}"


class AltinFiyati:
    """İstemci. ``anahtar`` zorunlu (ücretsiz: https://mehis.com.tr/fiyat-api).

    >>> m = AltinFiyati(anahtar="mhs_...")
    >>> m.fiyat("islenmis-gram22")["kalem"]["satis"]
    """

    def __init__(
        self,
        anahtar: str,
        taban: str = VARSAYILAN_TABAN,
        onbellek_sn: float = 20,
        zaman_asimi: float = 8,
        getirici: Optional[Getirici] = None,
    ) -> None:
        if not anahtar:
            raise ValueError(f"altin-fiyati: anahtar gerekli. Ücretsiz anahtar: {KAYIT_URL}")
        self._anahtar = anahtar
        self._taban = taban.rstrip("/")
        self._onbellek = max(0.0, float(onbellek_sn))
        self._zaman_asimi = zaman_asimi
        self._getir = getirici or _urllib_getir
        self._son: Optional["tuple[float, Yanit]"] = None
        self._kilit = threading.Lock()

    def fiyatlar(self, grup: Optional[str] = None, kodlar: Optional[Iterable[str]] = None) -> Yanit:
        """Tüm fiyatlar → ``{kaynak, guncelleme, durum, kalemler}``."""
        veri = self._veri()
        kalemler = veri["kalemler"]
        if grup:
            kalemler = [k for k in kalemler if k.get("grup") == grup]
        if kodlar:
            istenen = set(kodlar)
            kalemler = [k for k in kalemler if k.get("kod") in istenen]
        return {**veri, "kalemler": kalemler}

    def fiyat(self, kod: str) -> Optional[Yanit]:
        """Tek kalem → ``{kalem, kaynak, guncelleme}`` veya ``None``."""
        veri = self._veri()
        for k in veri["kalemler"]:
            if k.get("kod") == kod:
                url = k.get("url") or veri["kaynak"]["url"]
                kaynak = {**veri["kaynak"], "url": url, "atifHtml": atif_html(url)}
                return {"kalem": k, "kaynak": kaynak, "guncelleme": veri["guncelleme"]}
        return None

    def _veri(self) -> Yanit:
        with self._kilit:  # eşzamanlı çağrılar tek isteği paylaşır (IP başına 10 istek/dk)
            if self._son and time.monotonic() - self._son[0] < self._onbellek:
                return self._son[1]
            durum, govde = self._getir(
                f"{self._taban}/v1/fiyatlar",
                {"X-Mehis-Anahtar": self._anahtar, "Accept": "application/json", "User-Agent": f"altin-fiyati-py/{__version__}"},
                self._zaman_asimi,
            )
            if durum >= 400:
                try:
                    g = json.loads(govde.decode("utf-8") or "{}")
                except ValueError:
                    g = {}
                h = g.get("hata")
                neden = (h.get("mesaj") if isinstance(h, dict) else h) or g.get("mesaj") or f"HTTP {durum}"
                if durum in (401, 403):
                    neden += f" — anahtarı kontrol edin: {KAYIT_URL}"
                elif durum == 429:
                    neden += " — IP başına 10 istek/dk; önbellek süresini artırın"
                raise MehisHatasi(durum, neden)
            veri = json.loads(govde.decode("utf-8"))
            self._son = (time.monotonic(), veri)
            return veri


def _guvenli_url(url: Optional[str]) -> str:
    try:
        u = urllib.parse.urlparse(url or "")
    except ValueError:
        return _VARSAYILAN_ATIF
    host = (u.hostname or "").lower()
    if u.scheme == "https" and (host == "mehis.com.tr" or host.endswith(".mehis.com.tr")):
        return url  # type: ignore[return-value]
    return _VARSAYILAN_ATIF


def atif_html(url: str = _VARSAYILAN_ATIF, metin: str = "Mehis Kuyumculuk") -> str:
    """Zorunlu kaynak bağlantısı (HTML); kaldırılamaz, gizlenemez.

    ``rel="nofollow"`` eklenmemesi rica edilir; şart değildir, isteyen ekleyebilir.
    """
    return f'Kaynak: <a href="{html.escape(_guvenli_url(url), quote=True)}">{html.escape(metin or "Mehis Kuyumculuk")}</a>'


def atif_markdown(url: str = _VARSAYILAN_ATIF) -> str:
    return f"Kaynak: [Mehis Kuyumculuk]({_guvenli_url(url)})"


def tl(n: Optional[float]) -> str:
    """3050.25 → '3.050,25 ₺'"""
    if n is None:
        return "—"
    s = f"{float(n):,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"{s} ₺"


def _secili(y: Yanit, kodlar: Optional[Iterable[str]]) -> "tuple[List[Yanit], str]":
    kalemler = y["kalemler"]
    if kodlar:
        istenen = set(kodlar)
        kalemler = [k for k in kalemler if k.get("kod") in istenen]
    atif = kalemler[0].get("url") if len(kalemler) == 1 and kalemler[0].get("url") else y["kaynak"]["url"]
    return kalemler, atif


def fiyat_tablosu_html(y: Yanit, kodlar: Optional[Iterable[str]] = None, sinif: str = "mehis-fiyat") -> str:
    """Hazır HTML tablo; atıf bağlantısı tablonun altında."""
    kalemler, atif = _secili(y, kodlar)
    satirlar = "".join(
        f"<tr><td>{html.escape(str(k.get('ad', '')))}</td><td>{tl(k.get('alis'))}</td><td>{tl(k.get('satis'))}</td></tr>"
        for k in kalemler
    )
    return (
        f'<table class="{html.escape(sinif, quote=True)}"><thead><tr><th>Kalem</th><th>Alış</th><th>Satış</th></tr></thead>'
        f"<tbody>{satirlar}</tbody></table>"
        f'<p class="mehis-atif">{atif_html(atif)}</p>'
    )


def fiyat_metni(y: Yanit, kodlar: Optional[Iterable[str]] = None) -> str:
    """Düz metin (bot, terminal); son satır kaynak."""
    kalemler, atif = _secili(y, kodlar)
    satirlar = [f"{k.get('ad')}: alış {tl(k.get('alis'))} · satış {tl(k.get('satis'))}" for k in kalemler]
    satirlar.append(f"Kaynak: Mehis Kuyumculuk — {_guvenli_url(atif)}")
    return "\n".join(satirlar)
