# 하이카출장세차 · Hi car wash — сайт и приложение

## Что внутри
- `web/index.html` — сайт (KO / RU / EN), телефоны 1644-1267 и 010-2196-8005, районы: Пусан, Кимхэ, Янсан, Ульсан, Чханвон.
- `web/app/` — приложение (PWA): запись на мойку, авто, адреса, мои записи, отмена, 3 языка. Заявка уходит SMS на 010-2196-8005.
- `android/` — Android-проект (Capacitor 7), пакет `com.hicar.carwash`, использует `web/app`.
- `web/admin/` — админ-панель (заявки, статусы, время, цена, CSV).
- `web/app/firebase-config.js` — сюда вставляются настройки Firebase.
- `firestore.rules`, `firestore.indexes.json`, `firebase.json` — база и хостинг Firebase.
- `functions/` — push-уведомления клиенту при смене статуса.
- `src/backend.js` — исходник Firebase-модуля (собирается командой `npm run build:fb` в `web/app/hicar-fb.js`).
- `.github/workflows/android-apk.yml` — автоматическая сборка APK/AAB на GitHub.

## 1. Запустить сайт
Загрузите папку `web/` на любой хостинг (Netlify, Vercel, Cloudflare Pages, GitHub Pages, Cafe24, Gabia).
Сайт откроется по адресу домена, приложение — по `ваш-домен/app/`. С телефона его можно «Добавить на главный экран».

## 2. Получить APK без установки программ (через GitHub)
1. Создайте репозиторий на github.com и загрузите туда всю эту папку.
2. Вкладка **Actions** → **Build Android APK** → **Run workflow**.
3. Через ~5–8 минут скачайте архив `hicar-android`: внутри `app-debug.apk` (ставится на телефон) и `.aab` для Google Play.

## 3. Собрать на компьютере (Android Studio)
```
npm install
npx cap sync android
npx cap open android
```
В Android Studio: Build → Generate Signed Bundle / APK. Для Google Play нужен подписанный AAB (создайте свой keystore и храните его в надёжном месте).

## 4. Публикация в Google Play
- Аккаунт разработчика Google Play Console (разовый взнос $25).
- Иконка 512×512: `web/app/icon-512.png`.
- Нужна страница политики конфиденциальности (приложение хранит имя, телефон и адрес на устройстве и отправляет их по SMS).
- Для новых личных аккаунтов Google может требовать закрытое тестирование перед выпуском — проверьте текущие правила в Play Console.

## Что менять
- Телефоны: поиск `01021968005`, `16441267` в `web/index.html` и `web/app/index.html`.
- Тексты на языках: объект `D` (сайт) и `L` (приложение) в конце файлов.
- Если появится KakaoTalk-канал — добавьте ссылку `https://pf.kakao.com/...` рядом с телефонами.

## Firebase: база заявок, админ-панель, статусы
Пока Firebase не подключён, всё работает как раньше: заявка отправляется по SMS. После подключения:
- заявки из приложения сразу попадают в облачную базу (Firestore);
- админ-панель `ваш-сайт/admin/`: новые заявки появляются сами со звуковым сигналом, есть фильтры по статусу и городу, поиск, выгрузка в CSV;
- вы ставите статус (Новая → Подтверждена → Идёт мойка → Готово, или Отменена), время, цену и комментарий;
- клиент видит статус, время и цену в «Моих записях» в реальном времени, а отмену запрашивает кнопкой;
- кнопку SMS для клиента приложение тоже оставляет, как запасной вариант.

### Шаг 1. Создать проект (≈10 минут, бесплатно)
1. Откройте https://console.firebase.google.com → **Add project** → название `hicar-carwash`.
2. **Build → Authentication → Get started**: включите **Anonymous** (для клиентов) и **Email/Password** (для вас).
3. В **Authentication → Users → Add user** создайте свой админ-аккаунт (email + пароль).
4. **Build → Firestore Database → Create database**, регион `asia-northeast3 (Seoul)`, режим production.
5. **Project settings → General → Your apps → Web (</>)**: зарегистрируйте приложение и скопируйте объект `firebaseConfig`.
6. Вставьте его в `web/app/firebase-config.js` вместо `null` (там есть пример).

### Шаг 2. Выложить правила и сайт
На компьютере с Node.js:
```
npm install -g firebase-tools
firebase login
firebase use --add            # выберите свой проект
firebase deploy --only firestore,hosting
```
Сайт будет доступен на `https://ВАШ-ПРОЕКТ.web.app`, админка — на `/admin`, приложение — на `/app`.
Свой домен подключается в **Hosting → Add custom domain**.

### Шаг 3. Дать себе права администратора
1. Откройте `/admin` и войдите. Появится сообщение «нет прав» и ваш **UID**.
2. **Firestore → Start collection** `admins` → Document ID = ваш UID → любое поле (например `name: "owner"`) → Save.
3. Обновите страницу: откроется панель с заявками. Сотрудников добавляете так же.

Правила безопасности (`firestore.rules`): клиент видит только свои заявки и может лишь запросить отмену; все заявки видят и меняют только администраторы.

### Шаг 4 (по желанию). Push-уведомления на телефон клиента
Клиенту приходит уведомление, когда вы подтверждаете запись, начинаете мойку или заканчиваете её.
1. **Project settings → Add app → Android**, пакет `com.hicar.carwash`. Скачайте `google-services.json`.
2. Положите его в `android/app/`, либо добавьте его содержимое в GitHub: **Settings → Secrets → Actions** секрет `GOOGLE_SERVICES_JSON`.
3. В `web/app/firebase-config.js` поставьте `window.HICAR_PUSH = true;`.
4. Переведите проект на тариф **Blaze** (оплата по факту; при небольшом числе заявок обычно укладывается в бесплатный лимит, но нужна карта) и выполните:
```
cd functions && npm install && cd ..
firebase deploy --only functions
```
5. Соберите APK заново.

Важно: `firebase-config.js` надо заполнить **до** сборки APK — внутри приложения лежит копия этого файла.
