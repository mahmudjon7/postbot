# Post bot
Node.js 24. Qo‘shimcha paket kerak emas. Bitta jarayonda ishlating.

1. @BotFather orqali bot oling. Tokenni faqat mahalliy .env fayliga BOT_TOKEN= shaklida kiriting.
2. BotFather menyusida /setinline orqali botni tanlang va “Postni tanlang” deb yozing. Inline o‘chiq bo‘lsa faqat tugmali post qaytadi. Sozlama o‘zgarsa jarayonni qayta ishga tushiring.
3. npm test va npm start. Webhook bilan bir vaqtda ishlamaydi.
4. Shaxsiy chatda /start yoki /new, matn, @kanal_nomi yoki https://t.me/kanal_nomi, tugma nomi. /cancel bekor qiladi. Ulashish uchun chatni, keyin postni tanlang. Kanalga yozish huquqi zarur. Bot o‘zi ommaviy xabar yubormaydi.

Matn oddiy formatda. Faqat ochiq Telegram manzillari. Manzil egasi, turi va ichidagi kontent tekshirilmaydi. Filtr lotin va kirill yozuvida kalit so‘zlarga asoslangan. 18+, qimor, ayrim firibgarlik va boshqa dinlarga da’vat belgilari uchrasa qoralama bekor qilinadi va xabar yuborilmaydi. Filtr adashishi mumkin. Rasm va video qabul qilinmaydi.
SQLite data/post.sqlite ichida qoralama 24 soat, ulashiladigan post 30 kun turadi. Eskilari har soatda tozalanadi. Gitga .env va data papkasini qo‘shmang.


## .env sozlamalari
Birinchi ishga tushirishda .env yo‘q bo‘lsa, .env.example dan nusxa oling. BOT_TOKEN ni faqat .env ga kiriting. Parametrlar izohi fayl ichida. BLOCK_WORDS oddiy matnni so‘z ichida ham tekshiradi. Sozlamalarni almashtirgach jarayonni to‘xtating va npm start bilan qayta ishga tushiring. Tizim muhitidagi qiymatlar .env dan ustun turadi. npm test standart va maxsus sozlamalarni alohida tekshiradi.
