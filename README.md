# SERVIO — Telegram Direct 1.6.0

SERVIO — 90 ta xizmatli onlayn xizmatlar platformasi. Saytning mavjud qora-ko‘k glass dizayni, katalog, 9 kategoriya, rasmlar, qidiruv, sevimlilar, yaqin ko‘rilganlar, til/kun-tun rejimi, mobil navigatsiya va xizmatga mos buyurtma formalari saqlangan. Admin panel yo‘q. Buyurtmalar Vercel API orqali to‘g‘ridan-to‘g‘ri Telegram botga yuboriladi.

## Muhim: GitHub fayl joylashuvi

ZIP'ni oching. ZIP ichidagi fayllarni GitHub repository'ning **eng yuqori root** qismiga yuklang. ZIP faylning o‘zini repository'ga tashlamang va hammasini qo‘shimcha papka ichiga solmang.

GitHub'da quyidagi ko‘rinish bo‘lishi shart:

```text
index.html
style.css
app.js
services.js
package.json
package-lock.json
vercel.json
api/
  orders.js
  health.js
public/
  servio-logo.webp
  favicon.png
  images/
    it.webp
    education.webp
    insurance.webp
    government.webp
    auto.webp
    property.webp
    utility.webp
    business.webp
    creative.webp
scripts/
  build-check.mjs
  smoke-test.mjs
```

**Eng muhim:** `api/orders.js` yo‘li GitHub'da aynan `api` papkasi ichida bo‘lsin; `api` papkasi `index.html` bilan bir darajada turadi. `vercel.json` ichida `functions` glob qoidasi ataylab ishlatilmaydi: Vercel root ichidagi `api/` papkasidan funksiyalarni avtomatik aniqlaydi. Root Directory noto‘g‘ri papkaga qarasa, `api/orders.js` topilmaydi.

## Vercel'da loyiha yaratish

Loyiha nomi uchun tavsiya: **`servio-telegram-direct`** (kichik harflar, ruxsat etilgan tire). Nomi band bo‘lsa `servio-online-services` yoki `servio-orders-platform` ni tanlang.

Vercel → **Add New → Project** → GitHub repository'ni tanlang. Agar avvalgi deploy sozlamalarida Root Directory boshqa papkaga o‘zgartirilgan bo‘lsa, uni repository root (`./`) ga qaytaring.

Build sozlamalari (bu loyihada `vercel.json` ichida `functions` pattern sozlamasi yo‘q — Vercel `api/` papkasini o‘zi aniqlaydi):

| Sozlama | Qiymat |
|---|---|
| Project Name | `servio-telegram-direct` |
| Framework Preset | `Other` |
| Root Directory | `./` (repository root) |
| Install Command | `npm install` |
| Build Command | `npm run build` |
| Output Directory | Bo‘sh / default (override qilmang) |

`npm run build` loyiha root'ida `index.html`, `api/orders.js`, `api/health.js`, rasmlar va 90 ta xizmat borligini tekshiradi. Fayllar root'da bo‘lmasa, oddiy `MODULE_NOT_FOUND` o‘rniga Root Directory va yo‘lni qanday tuzatish haqida aniq xabar chiqaradi.

## Telegram botni tayyorlash

1. Telegram'da **@BotFather** ga kiring va `/newbot` yuboring.
2. Botning ko‘rinadigan nomini, masalan `SERVIO Buyurtmalar`, kiriting.
3. Username so‘ralganda oxiri `bot` bilan tugaydigan, bo‘sh username tanlang. Masalan `servio_order_manager_bot` yoki `servio_orders_assistant_bot` (BotFather qabul qilgan bo‘lishi kerak).
4. BotFather bergan tokenni xavfsiz saqlang.
5. O‘z shaxsiy Telegram akkauntingizdan yangi botni ochib **/start** yuboring. Aks holda bot shaxsiy chatga birinchi bo‘lib xabar yubora olmaydi.
6. Chat ID'ni oling. Bot bilan shaxsiy chat uchun Telegram getUpdates vositasi yoki o‘zingiz foydalanadigan ID bot orqali aniqlang. Guruhga yuborish uchun botni guruhga qo‘shing va guruh Chat ID'sidan foydalaning.

## Vercel Environment Variables

Vercel → Project → **Settings → Environment Variables** bo‘limiga quyidagi ikkita nomni alohida qo‘shing:

| Name | Value |
|---|---|
| `TELEGRAM_BOT_TOKEN` | @BotFather bergan bot tokeni |
| `TELEGRAM_CHAT_ID` | Buyurtmalar keladigan shaxsiy yoki guruh Chat ID |

Ikkalasini **Production** uchun belgilang. Preview deploy'larda ham test qilmoqchi bo‘lsangiz Preview'ni ham belgilang. Save qiling va **Redeploy** qiling.

Bot tokenini GitHub, HTML, JavaScript, README yoki `.env.example` ichiga yozmang. `.env.example` faqat o‘zgaruvchi nomlarini ko‘rsatadi. Admin panel, Redis, `SESSION_SECRET`, `TELEGRAM_WEBHOOK_SECRET` va webhook talab qilinmaydi.

## Deploydan keyin tekshirish

Saytingiz deploy bo‘lgach brauzerda quyidagi manzilni oching:

```text
https://SIZNING-LOYIHA.vercel.app/api/health
```

Muvaffaqiyatli bo‘lsa javobda `"ok": true`, bot username va `"chatIdConfigured": true` ko‘rinadi. Token noto‘g‘ri bo‘lsa, endpoint Telegram xatosini ko‘rsatadi. Token to‘g‘ri bo‘lsa ham Chat ID xato bo‘lsa, sinov buyurtmasida Telegram `chat not found` yoki boshqa aniq xatoni qaytaradi.

Keyin saytda xizmat tanlang → **Buyurtma berish** → forma maydonlarini to‘ldiring → **Buyurtmani yuborish**. Telegram `sendMessage` muvaffaqiyatli javob qaytarsagina sayt yashil tasdiq belgisi va buyurtma raqamini ko‘rsatadi. Aks holda forma saqlanib qoladi va xato matni ko‘rinadi.

## Buyurtma xabariga kiradigan ma’lumotlar

- Buyurtma ID va Toshkent vaqti
- Mijoz ismi va telefon raqami
- Xizmat nomi, xizmat ID va kategoriya
- Budjet va bog‘lanish usuli
- Xizmat formasidagi barcha to‘ldirilgan maydonlar

Uzun ma’lumotlar Telegram xabar limitiga mos ravishda bir necha xabarga bo‘linadi.

## Lokal test

Node.js 20 yoki undan yangi versiyada:

```bash
npm install
npm test
npm run build
```

Test 90 ta xizmat/9 kategoriya, 90 xizmatning forma maydonlari, API xabar tarkibi, noto‘g‘ri formalar, Telegram xatosini qaytarish va health endpoint'ni soxta Telegram javoblari bilan tekshiradi. Bu test haqiqiy botga xabar yubormaydi; haqiqiy sinov sizning Vercel Environment Variables qiymatlaringiz bilan deploydan keyin bajariladi.
