// app/api/altin/route.ts — anahtar sunucuda kalır, tarayıcı yalnız bu uca istek atar.
// .env.local: MEHIS_ANAHTAR=mhs_...
export const revalidate = 20; // Mehis verisi ~20 sn'de bir yenilenir

export async function GET() {
  const r = await fetch("https://api.mehis.com.tr/v1/fiyatlar", {
    headers: { "X-Mehis-Anahtar": process.env.MEHIS_ANAHTAR! },
    next: { revalidate: 20 },
  });
  if (!r.ok) return Response.json({ hata: "fiyat alınamadı" }, { status: 502 });
  const y = await r.json();
  // İstemcide fiyatın yanına y.kaynak.atifHtml'i (veya aynı bağlantıyı JSX ile) gösterin.
  return Response.json(y);
}
