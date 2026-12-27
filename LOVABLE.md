# Перенос в Lovable

## 1. Загрузка

В Lovable откройте импорт проекта, выберите **Upload code** и загрузите ZIP. Если такого пункта в аккаунте ещё нет (его включают постепенно), создайте новый проект и подключите этот репозиторий через GitHub.

Lovable переписывает проект на свой стек (TanStack Start). Это тратит кредиты. После импорта пройдите заказ целиком и сравните с демо.

Сообщение для первого запуска:

> Import this app without changing its design, Slovak texts, routes or prices. Keep `src/three` as is, it must run only in the browser (client-only, lazy-loaded). Keep `/vytvorit`, `/objednavka/:id`, `/admin`, all landing and legal pages. Use clean URLs, not hash URLs.

## 2. Подключение по шагам

Делайте по одному шагу и проверяйте каждый.

**База и вход**

> Replace the browser storage in `src/lib/store.ts` with database tables: orders, order_history, inquiries, prices, photos, sketches. Keep the same function names. Customers have no accounts: `/objednavka/:id` opens only with an unguessable token from the e-mail. Protect `/admin` with login and two roles: administrator (everything) and operator (no prices, no amounts). Enable row level security on every table. Prices are always recalculated on the server from the prices table, never trusted from the browser.

**Фото**

> Upload photos to a private bucket, access only through short-lived signed URLs. Strip EXIF. Delete photos without an order after 7 days and photos with an order 60 days after delivery, with a daily scheduled job that writes to a log.

**Генератор (Meshy)**

Код уже написан: `supabase/functions/generator` (функция) и `supabase/migrations` (таблица, лимиты, закрытое хранилище). Проверен на имитации Meshy, с настоящим ключом ещё нет.

> Port `supabase/functions/generator/core.ts` and the migration to this project's backend without changing the logic: limits are reserved in the database before Meshy is called, failed jobs do not count, results are copied to the private `generations` bucket. Set the frontend variable `VITE_GENERATOR_URL` to the function address. Add bot protection (for example Turnstile) to the sketch request. Ask me for the secrets, do not put them in the code.

| Секрет | Что вписать |
| --- | --- |
| `MESHY_API_KEY` | Ключ из настроек API в Meshy, нужен план Pro или выше |
| `SITE_ORIGIN` | Адрес сайта, например `https://vasa-domena.sk` |
| `IP_SALT` | Любой длинный случайный текст |
| `DAILY_CREDITS` | Потолок кредитов в день, по умолчанию 200 |

Стили: roztomilá (Creative Lab Figure, эскиз 6 кредитов) и realistická (Image to Image + Image to 3D v2, эскиз 9 кредитов, только для взрослых). 3D-модель в обоих 30.

Лимиты: 3 эскиза и 3 модели в день на устройство, 12 эскизов и 8 моделей на один IP.

Ещё не сделано: подтверждение email кодом, письмо со ссылкой на модель, удаление файлов через 7 и 60 дней, питомцы и пары (пока включён только один человек, список `SUBJECTS` в `Vytvorit.tsx`).

**Оплата**

> Add Stripe Checkout with cards, Apple Pay and Google Pay. The order becomes paid only from a verified webhook, and a repeated webhook must not create a second order. For bank transfer generate a PAY by square QR code. Cash on delivery only up to the limit from the prices table and never with personal pickup.

**Доставка и письма**

> Replace the sample pickup point list with the Packeta widget and create shipments through the Packeta API from the order detail in admin. Send e-mails in Slovak: order received, model needs approval, printing, shipped with tracking number, withdrawal confirmation with date and time.

**Аналитика**

> Add a cookie consent banner where refusing is as easy as accepting. Load GA4 and Meta Pixel only after consent. Events are already sent through `src/lib/analytics.ts`.

## 3. Перед открытием

- [ ] Домен, реквизиты и контакты в `src/lib/config.ts`
- [ ] Правовые тексты проверил словацкий юрист
- [ ] Настоящие фото вместо рендеров, пары «фото и фигурка» в `REAL_PAIRS`
- [ ] `DEMO = false`, убрана строка `noindex` в `index.html`
- [ ] Страница `/admin` закрыта входом
- [ ] Пройден настоящий заказ с оплатой и возвратом
