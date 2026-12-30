/**
 * altin-fiyati — Ücretsiz altın fiyatı API'si: canlı gram altın, çeyrek, yarım, tam, külçe (TL).
 * Free gold price API for Turkey. Veri: Mehis Kuyumculuk. Zero dependencies; Node 18+, Deno, Bun, browsers, edge.
 *
 * Kullanım ücretsiz; tek şart, fiyatı gösterdiğiniz yerde kaynak bağlantısı:
 * `atifHtml()` veya `fiyatTablosuHtml()` bunu sizin yerinize ekler.
 * Ücretsiz anahtar: https://mehis.com.tr/fiyat-api
 */

export const VARSAYILAN_TABAN = "https://api.mehis.com.tr";
export const KAYIT_URL = "https://mehis.com.tr/fiyat-api/kayit";

export interface Kalem {
  /** Kalem kodu, ör. "islenmis-gram22", "zyeni-ceyrek", "kulce-kulce-1". */
  kod: string;
  ad: string;
  grup: string;
  birim: string;
  /** Kalemin mehis.com.tr sayfası — atıf bağlantısı buraya gider. */
  url: string;
  /** Alış (dükkânın aldığı), TL. */
  alis: number | null;
  /** Satış (dükkânın sattığı), TL. */
  satis: number | null;
  paraBirimi: string;
  degisimYuzde: number | null;
}

export interface Kaynak {
  ad: string;
  url: string;
  /** Hazır atıf HTML'i. Fiyatı gösterirken sayfaya eklenmeli. */
  atifHtml: string;
  sartlar: string;
}

export interface FiyatYaniti {
  kaynak: Kaynak;
  guncelleme: string;
  durum: string;
  kalemler: Kalem[];
}

export interface Secenekler {
  /** Ücretsiz API anahtarı (https://mehis.com.tr/fiyat-api). Tarayıcı kodunda gömmeyin; sunucuda tutun. */
  anahtar: string;
  /** API tabanı. Varsayılan https://api.mehis.com.tr */
  taban?: string;
  /** Önbellek süresi (sn). Veri ~20 sn'de bir yenilenir; varsayılan 20. 0 = önbellek yok. */
  onbellekSn?: number;
  /** Özel fetch (test, proxy). */
  fetch?: typeof fetch;
  /** İstek zaman aşımı (ms), varsayılan 8000. */
  zamanAsimiMs?: number;
}

export class MehisHatasi extends Error {
  constructor(
    public readonly http: number,
    mesaj: string,
  ) {
    super(mesaj);
    this.name = "MehisHatasi";
  }
}

export class AltinFiyati {
  private readonly anahtar: string;
  private readonly taban: string;
  private readonly onbellekMs: number;
  private readonly f: typeof fetch;
  private readonly zamanAsimiMs: number;
  private son: { at: number; veri: FiyatYaniti } | null = null;
  private bekleyen: Promise<FiyatYaniti> | null = null;

  constructor(s: Secenekler) {
    if (!s || !s.anahtar) throw new Error(`altin-fiyati: anahtar gerekli. Ücretsiz anahtar: ${KAYIT_URL}`);
    this.anahtar = s.anahtar;
    this.taban = (s.taban ?? VARSAYILAN_TABAN).replace(/\/+$/, "");
    this.onbellekMs = Math.max(0, s.onbellekSn ?? 20) * 1000;
    this.f = s.fetch ?? globalThis.fetch.bind(globalThis);
    this.zamanAsimiMs = s.zamanAsimiMs ?? 8000;
  }

  /** Tüm fiyatlar (isteğe bağlı grup / kod süzgeci). Kaynak ve atıf bilgisi yanıtta. */
  async fiyatlar(suzgec: { grup?: string; kodlar?: string[] } = {}): Promise<FiyatYaniti> {
    const veri = await this.getir();
    let kalemler = veri.kalemler;
    if (suzgec.grup) kalemler = kalemler.filter((k) => k.grup === suzgec.grup);
    if (suzgec.kodlar?.length) {
      const set = new Set(suzgec.kodlar);
      kalemler = kalemler.filter((k) => set.has(k.kod));
    }
    return { ...veri, kalemler };
  }

  /** Tek kalem. Bulunamazsa null. */
  async fiyat(kod: string): Promise<{ kalem: Kalem; kaynak: Kaynak; guncelleme: string } | null> {
    const veri = await this.getir();
    const kalem = veri.kalemler.find((k) => k.kod === kod);
    if (!kalem) return null;
    const url = kalem.url || veri.kaynak.url;
    return { kalem, kaynak: { ...veri.kaynak, url, atifHtml: atifHtml(url) }, guncelleme: veri.guncelleme };
  }

  private async getir(): Promise<FiyatYaniti> {
    if (this.son && Date.now() - this.son.at < this.onbellekMs) return this.son.veri;
    // Aynı anda gelen çağrılar tek isteği paylaşır (IP başına 10 istek/dk sınırı).
    this.bekleyen ??= this.istek().finally(() => {
      this.bekleyen = null;
    });
    return this.bekleyen;
  }

  private async istek(): Promise<FiyatYaniti> {
    const ctl = new AbortController();
    const zaman = setTimeout(() => ctl.abort(), this.zamanAsimiMs);
    let r: Response;
    try {
      r = await this.f(`${this.taban}/v1/fiyatlar`, {
        headers: { "x-mehis-anahtar": this.anahtar, accept: "application/json" },
        signal: ctl.signal,
      });
    } finally {
      clearTimeout(zaman);
    }
    if (!r.ok) {
      const g = (await r.json().catch(() => ({}))) as { hata?: string | { mesaj?: string }; mesaj?: string };
      const neden =
        (typeof g.hata === "object" ? g.hata?.mesaj : g.hata) ?? g.mesaj ?? `HTTP ${r.status}`;
      const ek =
        r.status === 401 || r.status === 403 ? ` — anahtarı kontrol edin: ${KAYIT_URL}` :
        r.status === 429 ? " — IP başına 10 istek/dk; önbellek süresini artırın" : "";
      throw new MehisHatasi(r.status, `${neden}${ek}`);
    }
    const veri = (await r.json()) as FiyatYaniti;
    this.son = { at: Date.now(), veri };
    return veri;
  }
}

/* ═══ GÖSTERİM YARDIMCILARI — atıf bağlantısı her zaman dahil ═══ */

function esc(s: string): string {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function guvenliUrl(url: string): string {
  try {
    const u = new URL(url);
    if (u.protocol === "https:" && (u.hostname === "mehis.com.tr" || u.hostname.endsWith(".mehis.com.tr"))) return u.href;
  } catch {
    /* düş */
  }
  return "https://mehis.com.tr/fiyatlar";
}

/**
 * Zorunlu atıf bağlantısı (HTML). Fiyatın göründüğü sayfada düz HTML olarak bulunmalı.
 * Bağlantıyı `rel="nofollow"` eklemeden koymanızı rica ederiz (şart değil, isterseniz ekleyebilirsiniz);
 * bağlantıyı kaldırmak veya gizlemek kullanım şartlarına aykırı.
 */
export function atifHtml(url: string = "https://mehis.com.tr/fiyatlar", metin = "Mehis Kuyumculuk"): string {
  return `Kaynak: <a href="${esc(guvenliUrl(url))}">${esc(metin || "Mehis Kuyumculuk")}</a>`;
}

/** Markdown atıf (README, sohbet botu, Discord/Telegram). */
export function atifMarkdown(url: string = "https://mehis.com.tr/fiyatlar"): string {
  return `Kaynak: [Mehis Kuyumculuk](${guvenliUrl(url)})`;
}

/** TL biçimi: 3.050,25 ₺ */
export function tl(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return `${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`;
}

/**
 * Hazır fiyat tablosu (HTML) — atıf bağlantısı tablonun altında. Sunucuda üretip sayfaya basın.
 * Tek kalem gösteriliyorsa atıf o kalemin sayfasına gider.
 */
export function fiyatTablosuHtml(y: FiyatYaniti, s: { kodlar?: string[]; sinif?: string } = {}): string {
  const kalemler = s.kodlar?.length ? y.kalemler.filter((k) => s.kodlar!.includes(k.kod)) : y.kalemler;
  const atifUrl = kalemler.length === 1 && kalemler[0].url ? kalemler[0].url : y.kaynak.url;
  const satirlar = kalemler
    .map((k) => `<tr><td>${esc(k.ad)}</td><td>${tl(k.alis)}</td><td>${tl(k.satis)}</td></tr>`)
    .join("");
  return (
    `<table class="${esc(s.sinif ?? "mehis-fiyat")}"><thead><tr><th>Kalem</th><th>Alış</th><th>Satış</th></tr></thead>` +
    `<tbody>${satirlar}</tbody></table>` +
    `<p class="mehis-atif">${atifHtml(atifUrl)}</p>`
  );
}

/** Düz metin (CLI, log, bot mesajı) — son satır atıf. */
export function fiyatMetni(y: FiyatYaniti, kodlar?: string[]): string {
  const kalemler = kodlar?.length ? y.kalemler.filter((k) => kodlar.includes(k.kod)) : y.kalemler;
  const atifUrl = kalemler.length === 1 && kalemler[0].url ? kalemler[0].url : y.kaynak.url;
  return [...kalemler.map((k) => `${k.ad}: alış ${tl(k.alis)} · satış ${tl(k.satis)}`), `Kaynak: Mehis Kuyumculuk — ${guvenliUrl(atifUrl)}`].join("\n");
}
