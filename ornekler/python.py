# pip install altin-fiyati   ·   MEHIS_ANAHTAR=mhs_... python python.py
import os
from altin_fiyati import AltinFiyati, fiyat_metni, fiyat_tablosu_html

altin = AltinFiyati(os.environ["MEHIS_ANAHTAR"])
y = altin.fiyatlar(kodlar=["islenmis-gram22", "zyeni-ceyrek", "zyeni-yarim"])
print(fiyat_metni(y))
# Web sayfası için hazır tablo (atıf dahil):
# html = fiyat_tablosu_html(y)
