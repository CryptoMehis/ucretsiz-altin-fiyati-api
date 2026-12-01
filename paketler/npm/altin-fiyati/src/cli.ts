#!/usr/bin/env node
// npx altin-fiyati [kod ...]  — MEHIS_ANAHTAR ortam değişkeniyle canlı fiyat basar.
import { KAYIT_URL, AltinFiyati, fiyatMetni } from "./index.js";

const anahtar = process.env.MEHIS_ANAHTAR;
if (!anahtar) {
  console.error(`MEHIS_ANAHTAR tanımlı değil. Ücretsiz anahtar: ${KAYIT_URL}\n  MEHIS_ANAHTAR=... npx altin-fiyati islenmis-gram22 zyeni-ceyrek`);
  process.exit(1);
}
const kodlar = process.argv.slice(2);
try {
  const m = new AltinFiyati({ anahtar, onbellekSn: 0 });
  const y = await m.fiyatlar(kodlar.length ? { kodlar } : {});
  if (kodlar.length && !y.kalemler.length) {
    console.error(`Kod bulunamadı: ${kodlar.join(", ")}. Tüm kodlar için argümansız çalıştırın.`);
    process.exit(2);
  }
  console.log(fiyatMetni(y));
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
