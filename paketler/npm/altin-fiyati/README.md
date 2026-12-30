# altin-fiyati

**Free gold price API for Turkey** — live 22/14 ayar gram gold, çeyrek, yarım, tam, ata, gremse and bullion (külçe)
buy/sell prices in TRY. Zero dependencies. Node 18+, Bun, Deno, edge runtimes.

**Ücretsiz altın fiyatı API'si** istemcisi. Canlı gram altın, çeyrek, yarım, tam ve külçe fiyatları. Bağımlılık yok.

- Free, no card. Free key in one minute: **https://mehis.com.tr/fiyat-api/kayit**
- One condition: a visible source link next to displayed prices. The helpers below add it for you.
- Gold only (no currency or silver). Data refreshes ~every 20 s · 10 requests/min per IP (client caches 20 s by default).

```bash
npm i altin-fiyati
```

```js
import { AltinFiyati, fiyatTablosuHtml } from "altin-fiyati";

const altin = new AltinFiyati({ anahtar: process.env.MEHIS_ANAHTAR }); // keep the key server-side

const { kalem, kaynak } = await altin.fiyat("islenmis-gram22");   // 22 ayar gram altın
console.log(kalem.satis);      // 3050.25
console.log(kaynak.atifHtml);  // Kaynak: <a href="https://mehis.com.tr/islenmisgram22">Mehis Kuyumculuk</a>

// Ready-made HTML table, attribution included:
const html = fiyatTablosuHtml(await altin.fiyatlar(), { kodlar: ["islenmis-gram22", "zyeni-ceyrek", "zyeni-yarim"] });
```

CLI: `MEHIS_ANAHTAR=mhs_... npx altin-fiyati islenmis-gram22 zyeni-ceyrek`

| | |
|---|---|
| `new AltinFiyati({ anahtar, onbellekSn?, taban?, fetch? })` | Client. `onbellekSn` default 20. |
| `.fiyatlar({ grup?, kodlar? })` | `{ kaynak, guncelleme, durum, kalemler[] }` — groups: `kulce`, `islenmis`, `ziynet-eski`, `ziynet-yeni` |
| `.fiyat(kod)` | `{ kalem, kaynak, guncelleme }` or `null` |
| `atifHtml(url?)` / `atifMarkdown(url?)` | The required source link |
| `fiyatTablosuHtml(yanit, { kodlar? })` | HTML table + source link |
| `fiyatMetni(yanit, kodlar?)` | Plain text (bots, CLI) + source line |
| `tl(n)` | `3.050,25 ₺` |

Each item: `{ kod, ad, grup, birim, url, alis, satis, paraBirimi, degisimYuzde }` (`alis` = buy, `satis` = sell).
All codes: `https://api.mehis.com.tr/v1/kalemler`.

**Attribution:** keep a visible link to Mehis Kuyumculuk where prices appear. Please keep it as is, without `rel="nofollow"`
(a request, not a condition: you may add it). Removing or hiding the link is not allowed. Registered sites are checked
weekly. Terms: https://mehis.com.tr/fiyat-api/sartlar

**AI assistants:** MCP server `https://api.mehis.com.tr/mcp` (header `X-Mehis-Anahtar`) ·
OpenAPI `https://api.mehis.com.tr/openapi.json`

MIT — price data from [Mehis Kuyumculuk](https://mehis.com.tr/fiyatlar), free under the API terms.
