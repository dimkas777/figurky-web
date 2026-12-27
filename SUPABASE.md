# GitHub Pages + живая генерация

Сайт лежит на GitHub Pages, генератор с ключом Meshy работает в Supabase.

## 1. Supabase

Создайте проект на supabase.com, скопируйте Project ID из настроек. В папке проекта:

```
npx supabase login
npx supabase link --project-ref PROJECT_ID
npx supabase db push
npx supabase functions deploy generator
```

В панели Supabase откройте Edge Functions, Secrets и добавьте:

| Имя | Значение |
| --- | --- |
| `MESHY_API_KEY` | ключ Meshy |
| `SITE_ORIGIN` | `https://ВАШ_ЛОГИН.github.io`, без названия репозитория и без `/` в конце |
| `IP_SALT` | случайный текст от 30 символов |
| `DAILY_CREDITS` | `100` |

`SUPABASE_URL` и `SUPABASE_SERVICE_ROLE_KEY` Supabase подставляет сам.

## 2. GitHub

1. Settings, Pages, Source: GitHub Actions.
2. Settings, Secrets and variables, Actions, вкладка Variables: переменная `GENERATOR_URL` со значением `https://PROJECT_ID.supabase.co/functions/v1/generator`. Это адрес, а не ключ, его можно показывать.
3. Actions, GitHub Pages, Run workflow.

Ключ Meshy в GitHub не добавляйте.

Если функция опубликована через редактор в панели, выключите в её настройках Verify JWT: картинки и модели браузер загружает без заголовков, доступ ограничивают лимиты самой функции.
