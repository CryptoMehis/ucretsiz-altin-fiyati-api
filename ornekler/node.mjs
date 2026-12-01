// npm i altin-fiyati   ·   MEHIS_ANAHTAR=mhs_... node node.mjs
import { AltinFiyati, fiyatMetni } from "altin-fiyati";

const altin = new AltinFiyati({ anahtar: process.env.MEHIS_ANAHTAR });
console.log(fiyatMetni(await altin.fiyatlar({ kodlar: ["islenmis-gram22", "zyeni-ceyrek", "zyeni-yarim"] })));
