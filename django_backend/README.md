# TEXEL AI NEXUS - Django Backend

## Инструкция по запуску

### 1. Подготовка базы данных PostgreSQL

Создай базу данных с именем `school_project`:

```sql
CREATE DATABASE school_project;
```

**Важно:** Убедись, что:
- Пользователь БД: `postgres`
- Пароль БД: пробел (` `)
- Хост: `localhost`
- Порт: `5432`

### 2. Установка зависимостей

Все зависимости уже установлены в виртуальное окружение `venv`.

### 3. Применение миграций

Выполни команды для создания таблиц в базе данных:

```bash
cd django_backend
source venv/bin/activate
python manage.py migrate
```

### 4. Запуск сервера

Запусти Django сервер:

```bash
python manage.py runserver
```

Сервер запустится по адресу: `http://localhost:8000`

### 5. Проверка работы API

API endpoints:
- Регистрация: `POST http://localhost:8000/api/register/`
- Вход: `POST http://localhost:8000/api/login/`

Пример запроса на регистрацию (через curl):
```bash
curl -X POST http://localhost:8000/api/register/ \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'
```

### 6. Фронтенд

Открой файл `chatbot.html` в браузере. 
Формы авторизации теперь отправляют запросы на Django сервер.

---

## Структура проекта

```
django_backend/
├── config/              # Настройки Django
│   ├── settings.py      # Подключение PostgreSQL, CORS, приложения
│   └── urls.py          # Маршруты API
├── auth_app/            # Приложение авторизации
│   ├── views.py         # Логика регистрации и входа
│   ├── serializers.py   # Сериализаторы данных
│   └── urls.py          # URL-адреса приложения
└── manage.py            # Управление проектом
```

## Примечания

- Пароли хэшируются автоматически средствами Django
- CORS разрешён для всех источников (для разработки)
- Для продакшена нужно настроить CORS и безопасность
