# altin-fiyati

**Free gold price API for Turkey** — live 22/14 ayar gram gold, çeyrek, yarım, tam, ata, gremse and bullion (külçe)
buy/sell prices in TRY. Standard library only, Python 3.9+.

**Ücretsiz altın fiyatı API'si** istemcisi. Canlı gram altın, çeyrek, yarım, tam ve külçe fiyatları. Bağımlılık yok.

- Free, no card. Free key in one minute: **https://mehis.com.tr/fiyat-api/kayit**
- One condition: a visible source link next to displayed prices. The helpers below add it for you.
- Gold only (no currency or silver). Data refreshes ~every 20 s · 10 requests/min per IP (client caches 20 s by default).

```bash
pip install altin-fiyati
```

```python
import os
from altin_fiyati import AltinFiyati, fiyat_tablosu_html

altin = AltinFiyati(os.environ["MEHIS_ANAHTAR"])

f = altin.fiyat("islenmis-gram22")   # 22 ayar gram altın
print(f["kalem"]["satis"])      # 3050.25
print(f["kaynak"]["atifHtml"])  # Kaynak: <a href="https://mehis.com.tr/islenmisgram22">Mehis Kuyumculuk</a>

html = fiyat_tablosu_html(altin.fiyatlar(), kodlar=["islenmis-gram22", "zyeni-ceyrek", "zyeni-yarim"])  # attribution included
```

Terminal: `MEHIS_ANAHTAR=mhs_... altin-fiyati islenmis-gram22 zyeni-ceyrek`

| | |
|---|---|
| `AltinFiyati(anahtar, onbellek_sn=20)` | Client |
| `.fiyatlar(grup=None, kodlar=None)` | `{kaynak, guncelleme, durum, kalemler}` — groups: `kulce`, `islenmis`, `ziynet-eski`, `ziynet-yeni` |
| `.fiyat(kod)` | `{kalem, kaynak, guncelleme}` or `None` |
| `atif_html(url)` / `atif_markdown(url)` | The required source link |
| `fiyat_tablosu_html(y, kodlar=None)` | HTML table + source link |
| `fiyat_metni(y, kodlar=None)` | Plain text (Telegram/Discord bots) + source line |
| `tl(n)` | `3.050,25 ₺` |

**Attribution:** keep a visible link to Mehis Kuyumculuk where prices appear. Please keep it as is, without `rel="nofollow"`
(a request, not a condition: you may add it). Removing or hiding the link is not allowed. Registered sites are checked
weekly. Terms: https://mehis.com.tr/fiyat-api/sartlar

**AI assistants:** MCP server `https://api.mehis.com.tr/mcp` (header `X-Mehis-Anahtar`) ·
OpenAPI `https://api.mehis.com.tr/openapi.json`

MIT — price data from [Mehis Kuyumculuk](https://mehis.com.tr/fiyatlar), free under the API terms.
