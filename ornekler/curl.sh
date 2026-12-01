#!/usr/bin/env sh
# Gram altın satış fiyatı + kaynak. Ücretsiz anahtar: https://mehis.com.tr/fiyat-api
curl -s -H "X-Mehis-Anahtar: $MEHIS_ANAHTAR" https://api.mehis.com.tr/v1/fiyatlar \
  | jq -r '(.kalemler[] | select(.kod=="islenmis-gram22") | "Gram altın: \(.satis) TL"), "Kaynak: Mehis Kuyumculuk — \(.kaynak.url)"'
