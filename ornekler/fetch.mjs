// Paketsiz: yalnız fetch. Anahtarı sunucuda tutun, tarayıcı koduna gömmeyin.
let onbellek = null;
export async function fiyatlar() {
  if (onbellek && Date.now() - onbellek.at < 20_000) return onbellek.veri; // veri ~20 sn'de bir yenilenir
  const r = await fetch("https://api.mehis.com.tr/v1/fiyatlar", { headers: { "X-Mehis-Anahtar": process.env.MEHIS_ANAHTAR } });
  if (!r.ok) throw new Error(`Mehis API ${r.status}`);
  onbellek = { at: Date.now(), veri: await r.json() };
  return onbellek.veri;
}

const y = await fiyatlar();
const gram = y.kalemler.find((k) => k.kod === "islenmis-gram22");
console.log(`Gram altın: ${gram.satis.toLocaleString("tr-TR")} ₺`);
console.log(y.kaynak.atifHtml); // bunu fiyatın yanına HTML olarak basın
