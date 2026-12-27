# /altin komutuna canlı fiyat. pip install altin-fiyati python-telegram-bot
import os
from telegram.ext import Application, CommandHandler
from altin_fiyati import AltinFiyati, fiyat_metni

istemci = AltinFiyati(os.environ["MEHIS_ANAHTAR"])  # 20 sn önbellekli; sohbet yoğun olsa da sınırı aşmaz


async def altin(update, context):
    y = istemci.fiyatlar(kodlar=["islenmis-gram22", "zyeni-ceyrek", "zyeni-yarim", "zyeni-tam"])
    await update.message.reply_text(fiyat_metni(y), disable_web_page_preview=True)  # son satır kaynak


app = Application.builder().token(os.environ["TELEGRAM_TOKEN"]).build()
app.add_handler(CommandHandler("altin", altin))
app.run_polling()
