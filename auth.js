// ========================================
// TEXEL AI NEXUS - АВТОРИЗАЦИЯ ЧЕРЕZ POSTGRESQL (DJANGO)
// ========================================
// Учебная версия: работает с PostgreSQL через Django API
// Пароли хэшируются стандартными средствами Django
// ⚠️ Для учебного проекта!

const API_URL = 'http://localhost:8000/api'; // Адрес Django сервера

// ========================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ========================================

/**
 * Получает текущего авторизованного пользователя из localStorage
 * @returns {object|null}
 */
function getCurrentUser() {
  const user = localStorage.getItem('texel_current_user');
  return user ? JSON.parse(user) : null;
}

/**
 * Устанавливает текущего пользователя в localStorage
 * @param {object|null} user 
 */
function setCurrentUser(user) {
  if (user) {
    localStorage.setItem('texel_current_user', JSON.stringify(user));
  } else {
    localStorage.removeItem('texel_current_user');
  }
}

/**
 * Показывает уведомление пользователю
 * @param {string} message - Текст сообщения
 * @param {string} type - Тип: 'success', 'error', 'info'
 */
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  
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
  
  setTimeout(() => {
    notification.style.animation = 'slideOutRight 0.3s ease-in';
    setTimeout(() => notification.remove(), 300);
  }, 4000);
}

/**
 * Валидация email
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Валидация пароля
 */
function validatePassword(password) {
  if (password.length < 6) {
    return { valid: false, message: 'Пароль должен содержать минимум 6 символов' };
  }
  return { valid: true, message: '' };
}

/**
 * Обновление интерфейса
 */
function updateUI(user, isNewLogin = false) {
  const profileIcon = document.querySelector('.profile-icon');
  const profileInitial = document.querySelector('.profile-initial');
  
  if (!profileIcon || !profileInitial) return;
  
  if (user) {
    const email = user.email;
    const initial = email.charAt(0).toUpperCase();
    
    profileInitial.textContent = initial;
    profileIcon.href = '#profile-menu';
    
    if (isNewLogin) {
      showNotification(`Добро пожаловать, ${email}!`, 'success');
    }
    
    addLogoutButton();
  } else {
    profileInitial.textContent = 'Войти';
    profileIcon.href = '#auth-modal';
  }
}

/**
 * Добавляет кнопку выхода
 */
function addLogoutButton() {
  const profileIcon = document.querySelector('.profile-icon');
  
  if (!profileIcon || document.querySelector('.logout-button')) return;
  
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
 * Регистрация пользователя
 */
async function handleRegister(e) {
  e.preventDefault();
  
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;
  const submitBtn = e.target.querySelector('button[type="submit"]');
  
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
    const response = await fetch(`${API_URL}/register/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username: email, email, password })
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || JSON.stringify(data));
    }
    
    // Сохраняем пользователя в localStorage
    const user = {
      id: data.id,
      username: data.username,
      email: data.email
    };
    setCurrentUser(user);
    showNotification('Регистрация успешна! Добро пожаловать!', 'success');
    
    window._justLoggedIn = true;
    updateUI(user, true);
    
    e.target.reset();
  } catch (error) {
    showNotification(error.message, 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Создать аккаунт';
  }
}

/**
 * Вход пользователя
 */
async function handleLogin(e) {
  e.preventDefault();
  
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const submitBtn = e.target.querySelector('button[type="submit"]');
  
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
    const response = await fetch(`${API_URL}/login/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username: email, password })
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Ошибка входа');
    }
    
    // Сохраняем пользователя в localStorage
    const user = {
      id: data.id,
      username: data.username,
      email: data.email
    };
    setCurrentUser(user);
    showNotification('Вход выполнен успешно!', 'success');
    
    window._justLoggedIn = true;
    updateUI(user, true);
    
    e.target.reset();
  } catch (error) {
    showNotification(error.message, 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Войти';
  }
}

/**
 * Выход
 */
function handleLogout() {
  setCurrentUser(null);
  showNotification('Вы успешно вышли из аккаунта', 'info');
  
  const logoutBtn = document.querySelector('.logout-button');
  if (logoutBtn) logoutBtn.remove();
  
  updateUI(null);
}

// ========================================
// ИНИЦИАЛИЗАЦИЯ
// ========================================

function initAuth() {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  
  if (!loginForm || !registerForm) {
    console.error('Формы авторизации не найдены.');
    return;
  }
  
  loginForm.addEventListener('submit', handleLogin);
  registerForm.addEventListener('submit', handleRegister);
  
  const currentUser = getCurrentUser();
  updateUI(currentUser, false);
  
  console.log('✅ Система авторизации через PostgreSQL инициализирована');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAuth);
} else {
  initAuth();
}

const style = document.createElement('style');
style.textContent = `
  @keyframes slideInRight {
    from { opacity: 0; transform: translateX(100px); }
    to { opacity: 1; transform: translateX(0); }
  }
  @keyframes slideOutRight {
    from { opacity: 1; transform: translateX(0); }
    to { opacity: 0; transform: translateX(100px); }
  }
`;
document.head.appendChild(style);