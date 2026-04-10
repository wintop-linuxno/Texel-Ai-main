// ========================================
// TEXEL AI NEXUS - СИСТЕМА АВТОРИЗАЦИИ
// ========================================
// Этот файл управляет регистрацией, входом и выходом пользователей
// Использует Firebase Authentication для безопасного хранения данных

// Импорт необходимых модулей Firebase
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { 
  getAuth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';

// ========================================
// КОНФИГУРАЦИЯ FIREBASE
// ========================================
// ⚠️ ВАЖНО: Замените эти данные на свои после создания проекта Firebase
// Инструкции по получению конфигурации:
// 1. Перейдите на https://console.firebase.google.com/
// 2. Создайте новый проект или выберите существующий
// 3. Перейдите в Project Settings > General
// 4. Прокрутите вниз до раздела "Your apps"
// 5. Нажмите на иконку </> (Web)
// 6. Зарегистрируйте приложение и скопируйте конфигурацию сюда

const firebaseConfig = {
  apiKey: "AIzaSyBlkhwDNcjQMti4szyO4L8KMmujFnKug0o",
  authDomain: "ai-texel.firebaseapp.com",
  projectId: "ai-texel",
  storageBucket: "ai-texel.firebasestorage.app",
  messagingSenderId: "733179755022",
  appId: "1:733179755022:web:d47113c13bac95a1d99a5f",
  measurementId: "G-RB0RZ0H74G"
};

// Инициализация Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// ========================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ========================================

/**
 * Показывает уведомление пользователю
 * @param {string} message - Текст сообщения
 * @param {string} type - Тип: 'success', 'error', 'info'
 */
function showNotification(message, type = 'info') {
  // Создаём элемент уведомления
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  
  // Добавляем стили
  notification.style.cssText = `
    position: fixed;
    top: 100px;
    right: 24px;
    background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
    color: white;
    padding: 16px 24px;
    border-radius: 12px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
    z-index: 10000;
    animation: slideInRight 0.3s ease-out;
    font-weight: 500;
    max-width: 400px;
  `;
  
  document.body.appendChild(notification);
  
  // Автоматически удаляем через 4 секунды
  setTimeout(() => {
    notification.style.animation = 'slideOutRight 0.3s ease-in';
    setTimeout(() => notification.remove(), 300);
  }, 4000);
}

/**
 * Валидация email
 * @param {string} email
 * @returns {boolean}
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Валидация пароля
 * @param {string} password
 * @returns {object} - {valid: boolean, message: string}
 */
function validatePassword(password) {
  if (password.length < 6) {
    return { valid: false, message: 'Пароль должен содержать минимум 6 символов' };
  }
  return { valid: true, message: '' };
}

/**
 * Обновление интерфейса в зависимости от статуса авторизации
 * @param {object|null} user - Объект пользователя или null
 * @param {boolean} isNewLogin - Флаг реального входа (не просто проверка статуса)
 */
function updateUI(user, isNewLogin = false) {
  const profileIcon = document.querySelector('.profile-icon');
  const profileInitial = document.querySelector('.profile-initial');
  
  if (user) {
    // Пользователь авторизован
    const email = user.email;
    const initial = email.charAt(0).toUpperCase();
    
    profileInitial.textContent = initial;
    profileIcon.href = '#profile-menu'; // Можно добавить меню профиля
    
    // Закрываем модальное окно авторизации
    window.location.hash = '#close';
    
    // Показываем уведомление ТОЛЬКО при реальном входе, не при каждой загрузке страницы
    if (isNewLogin) {
      showNotification(`Добро пожаловать, ${email}!`, 'success');
    }
    
    // Можно добавить кнопку выхода
    addLogoutButton();
  } else {
    // Пользователь не авторизован
    profileInitial.textContent = 'Войти';
    profileIcon.href = '#auth-modal';
  }
}

/**
 * Добавляет кнопку выхода в шапку
 */
function addLogoutButton() {
  const profileIcon = document.querySelector('.profile-icon');
  
  // Проверяем, не добавлена ли уже кнопка
  if (document.querySelector('.logout-button')) return;
  
  const logoutBtn = document.createElement('button');
  logoutBtn.className = 'logout-button';
  logoutBtn.textContent = 'Выйти';
  logoutBtn.style.cssText = `
    margin-left: 12px;
    padding: 10px 20px;
    background: transparent;
    border: 2px solid #ef4444;
    border-radius: 8px;
    color: #ef4444;
    font-weight: 600;
    font-size: 14px;
    cursor: pointer;
    transition: all 0.3s ease;
  `;
  
  logoutBtn.onmouseover = () => {
    logoutBtn.style.background = '#ef4444';
    logoutBtn.style.color = 'white';
  };
  
  logoutBtn.onmouseout = () => {
    logoutBtn.style.background = 'transparent';
    logoutBtn.style.color = '#ef4444';
  };
  
  logoutBtn.onclick = handleLogout;
  
  profileIcon.parentElement.appendChild(logoutBtn);
}

// ========================================
// ОБРАБОТЧИКИ АВТОРИЗАЦИИ
// ========================================

/**
 * Обработчик регистрации
 * @param {Event} e
 */
async function handleRegister(e) {
  e.preventDefault();
  
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;
  const submitBtn = e.target.querySelector('button[type="submit"]');
  
  // Валидация
  if (!isValidEmail(email)) {
    showNotification('Пожалуйста, введите корректный email', 'error');
    return;
  }
  
  const passwordCheck = validatePassword(password);
  if (!passwordCheck.valid) {
    showNotification(passwordCheck.message, 'error');
    return;
  }
  
  // Блокируем кнопку на время запроса
  submitBtn.disabled = true;
  submitBtn.textContent = 'Регистрация...';
  
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    
    // Показываем приветствие при регистрации
    showNotification('Регистрация успешна! Добро пожаловать!', 'success');
    
    // Помечаем что это новый вход для updateUI
    window._justLoggedIn = true;
    
    // Очищаем форму
    e.target.reset();
  } catch (error) {
    let errorMessage = 'Ошибка регистрации';
    
    switch (error.code) {
      case 'auth/email-already-in-use':
        errorMessage = 'Этот email уже зарегистрирован';
        break;
      case 'auth/invalid-email':
        errorMessage = 'Некорректный формат email';
        break;
      case 'auth/weak-password':
        errorMessage = 'Слишком слабый пароль';
        break;
      default:
        errorMessage = `Ошибка: ${error.message}`;
    }
    
    showNotification(errorMessage, 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Создать аккаунт';
  }
}

/**
 * Обработчик входа
 * @param {Event} e
 */
async function handleLogin(e) {
  e.preventDefault();
  
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const submitBtn = e.target.querySelector('button[type="submit"]');
  
  // Валидация
  if (!isValidEmail(email)) {
    showNotification('Пожалуйста, введите корректный email', 'error');
    return;
  }
  
  if (!password) {
    showNotification('Пожалуйста, введите пароль', 'error');
    return;
  }
  
  // Блокируем кнопку на время запроса
  submitBtn.disabled = true;
  submitBtn.textContent = 'Вход...';
  
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    
    // Показываем успешный вход
    showNotification('Вход выполнен успешно!', 'success');
    
    // Помечаем что это новый вход для updateUI
    window._justLoggedIn = true;
    
    // Очищаем форму
    e.target.reset();
  } catch (error) {
    let errorMessage = 'Ошибка входа';
    
    switch (error.code) {
      case 'auth/user-not-found':
        errorMessage = 'Пользователь не найден';
        break;
      case 'auth/wrong-password':
        errorMessage = 'Неверный пароль';
        break;
      case 'auth/invalid-email':
        errorMessage = 'Некорректный формат email';
        break;
      case 'auth/user-disabled':
        errorMessage = 'Аккаунт заблокирован';
        break;
      default:
        errorMessage = `Ошибка: ${error.message}`;
    }
    
    showNotification(errorMessage, 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Войти';
  }
}

/**
 * Обработчик выхода
 */
async function handleLogout() {
  try {
    await signOut(auth);
    showNotification('Вы успешно вышли из аккаунта', 'info');
    
    // Удаляем кнопку выхода
    const logoutBtn = document.querySelector('.logout-button');
    if (logoutBtn) logoutBtn.remove();
  } catch (error) {
    showNotification('Ошибка при выходе: ' + error.message, 'error');
  }
}

// ========================================
// ИНИЦИАЛИЗАЦИЯ
// ========================================

/**
 * Инициализация системы авторизации
 */
function initAuth() {
  // Получаем формы
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  
  if (!loginForm || !registerForm) {
    console.error('Формы авторизации не найдены. Проверьте HTML.');
    return;
  }
  
  // Подключаем обработчики
  loginForm.addEventListener('submit', handleLogin);
  registerForm.addEventListener('submit', handleRegister);
  
  // Отслеживаем изменения статуса авторизации
  onAuthStateChanged(auth, (user) => {
    // Проверяем флаг "только что вошли"
    const isNewLogin = window._justLoggedIn || false;
    
    // Обновляем UI (приветствие показывается только если isNewLogin = true)
    updateUI(user, isNewLogin);
    
    // Сбрасываем флаг после использования
    window._justLoggedIn = false;
  });
  
  console.log('✅ Система авторизации инициализирована');
}

// Запускаем инициализацию после загрузки DOM
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAuth);
} else {
  initAuth();
}

// Добавляем стили для анимации уведомлений
const style = document.createElement('style');
style.textContent = `
  @keyframes slideInRight {
    from {
      opacity: 0;
      transform: translateX(100px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }
  
  @keyframes slideOutRight {
    from {
      opacity: 1;
      transform: translateX(0);
    }
    to {
      opacity: 0;
      transform: translateX(100px);
    }
  }
`;
document.head.appendChild(style);