# MyHome для Android

Приложение открывает сайт MyHome. Вход, проекты и база те же, что на сайте.
Всё, что меняется на сайте, сразу меняется и в приложении.

## Скачать
https://github.com/sattorov-it/MyHome/releases/latest/download/MyHome.apk

## Как собирается
GitHub сам собирает APK после изменений в папке `mobile` (вкладка Actions).

## Чтобы не было адресной строки
Один раз добавьте ключ: Settings → Secrets and variables → Actions → New repository secret.
Имя `ANDROID_KEYSTORE`, значение из файла ANDROID_KEYSTORE.txt (в репозиторий его не добавляйте).
Потом Actions → Android → Run workflow, удалите старое приложение и установите новое.

## iPhone
Откройте сайт в Safari → «Поделиться» → «На экран „Домой“».
