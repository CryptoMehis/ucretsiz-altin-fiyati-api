"""python -m altin_fiyati [kod ...]  — MEHIS_ANAHTAR ortam değişkeniyle canlı fiyat basar."""

import os
import sys

from . import KAYIT_URL, AltinFiyati, MehisHatasi, fiyat_metni


def main() -> int:
    anahtar = os.environ.get("MEHIS_ANAHTAR")
    if not anahtar:
        print(f"MEHIS_ANAHTAR tanımlı değil. Ücretsiz anahtar: {KAYIT_URL}", file=sys.stderr)
        return 1
    kodlar = sys.argv[1:]
    try:
        y = AltinFiyati(anahtar, onbellek_sn=0).fiyatlar(kodlar=kodlar or None)
    except MehisHatasi as e:
        print(str(e), file=sys.stderr)
        return 1
    if kodlar and not y["kalemler"]:
        print(f"Kod bulunamadı: {', '.join(kodlar)}", file=sys.stderr)
        return 2
    print(fiyat_metni(y))
    return 0


if __name__ == "__main__":
    sys.exit(main())
