# Post bot
Node.js 24. Qo‘shimcha paket kerak emas. Bitta jarayonda ishlating.

1. @BotFather orqali bot oling. Tokenni faqat mahalliy .env fayliga BOT_TOKEN= shaklida kiriting.
2. BotFather menyusida /setinline orqali botni tanlang va “Postni tanlang” deb yozing. Inline o‘chiq bo‘lsa faqat tugmali post qaytadi. Sozlama o‘zgarsa jarayonni qayta ishga tushiring.
3. npm test va npm start. Webhook bilan bir vaqtda ishlamaydi.
4. Shaxsiy chatda /start yoki /new, rasm (rasmsiz post uchun /skip), matn, @kanal_nomi yoki https://t.me/kanal_nomi, tugma nomi. /cancel bekor qiladi. Ulashish uchun chatni, keyin postni tanlang. Kanalga yozish huquqi zarur. Bot o‘zi ommaviy xabar yubormaydi.

Matn oddiy formatda. Faqat ochiq Telegram manzillari. Manzil egasi, turi va ichidagi kontent tekshirilmaydi. Filtr lotin va kirill yozuvida kalit so‘zlarga asoslangan. 18+, qimor, ayrim firibgarlik va boshqa dinlarga da’vat belgilari uchrasa qoralama bekor qilinadi va xabar yuborilmaydi. Filtr adashishi mumkin. Bitta rasmni matn bilan yoki alohida yuboring. Video qabul qilinmaydi. Filtr rasmning o‘zini tahlil qilmaydi. Rasmli post imzo bilan 1024 belgigacha. Bot imzosi amaldagi Telegram nomidan olinadi.
SQLite data/post.sqlite ichida qoralama 24 soat, ulashiladigan post 30 kun turadi. Eskilari har soatda tozalanadi. Gitga .env va data papkasini qo‘shmang.


## .env sozlamalari
Birinchi ishga tushirishda .env yo‘q bo‘lsa, .env.example dan nusxa oling. BOT_TOKEN ni faqat .env ga kiriting. Parametrlar izohi fayl ichida. BLOCK_WORDS oddiy matnni so‘z ichida ham tekshiradi. Sozlamalarni almashtirgach jarayonni to‘xtating va npm start bilan qayta ishga tushiring. Tizim muhitidagi qiymatlar .env dan ustun turadi. npm test standart va maxsus sozlamalarni alohida tekshiradi.

## Docker Compose
Serverda Docker Engine va Compose kerak. Docker xizmati tizim bilan birga ishga tushishi lozim. Oddiy Node.js jarayonini parallel ishlatmang.

Birinchi marta loyiha papkasida bajaring.

~~~sh
test -f .env || cp .env.example .env
chmod 600 .env
nano .env
docker compose up -d --build
docker compose ps
docker compose logs --tail=50 bot
~~~

BOT_TOKEN qiymatini .env ga kiriting. Sozlamalar o‘zgarsa docker compose up -d --force-recreate bajaring.
Yangilash uchun git pull --ff-only va docker compose up -d --build ishlating.
restart: always bot jarayoni uzilganda va Docker qayta yonganda konteynerni ishga tushiradi. docker compose down konteynerni olib tashlaydi. Keyin uni yana up -d bilan ishga tushiring.
SQLite post_data nomli Docker volume ichida saqlanadi. docker compose down -v bazani ham o‘chiradi. Avval Node bilan ishlatilgan data/post.sqlite yangi volume ichiga avtomatik ko‘chmaydi.
