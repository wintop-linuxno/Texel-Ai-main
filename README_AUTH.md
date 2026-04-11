# Инструкция по настройке авторизации через PostgreSQL

## 1. Создание базы данных

Выполни следующие шаги в PostgreSQL:

```sql
-- Создай базу данных
CREATE DATABASE school_project;

-- Подключись к базе и выполни SQL из файла database/users.sql
\c school_project;
\i database/users.sql
```

Или вручную создай таблицу:
```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 2. Настройка подключения

В файле `api/db.php` уже указаны параметры:
- Хост: `localhost`
- База данных: `school_project`
- Пользователь: `postgres`
- Пароль: ` ` (пробел)

Если твои параметры отличаются, измени их в `api/db.php`.

## 3. Запуск проекта

Для работы PHP тебе нужен локальный сервер:

**Вариант 1: PHP встроенный сервер**
```bash
cd /workspace
php -S localhost:8000
```

**Вариант 2: XAMPP/OpenServer**
- Помести файлы проекта в папку сервера
- Запусти сервер
- Открой `http://localhost/chatbot.html`

## 4. Проверка работы

1. Открой `chatbot.html` в браузере
2. Нажми на "Войти" в шапке
3. Зарегистрируйся с email и паролем (мин. 6 символов)
4. Попробуй войти с теми же данными

Данные будут сохраняться в PostgreSQL!

## Структура файлов

```
/workspace
├── api/
│   ├── db.php          # Подключение к БД
│   ├── register.php    # Регистрация
│   └── login.php       # Вход
├── database/
│   └── users.sql       # SQL для создания таблицы
├── auth.js             # Фронтенд авторизации
└── chatbot.html        # Страница с формой входа
```
