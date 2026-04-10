// ==========================================
// TEXEL AI CHATBOT - OpenRouter Integration
// ==========================================

// ==========================================
// 🔑 API KEY MANAGEMENT
// ==========================================
let OPENROUTER_API_KEY = localStorage.getItem("OPENROUTER_API_KEY");

const API_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = "deepseek/deepseek-r1"; // DeepSeek R1

// ==========================================
// DOM ELEMENTS
// ==========================================
let chatMessages, chatInput, sendButton, chatHint, stopButton, thinkingIndicator;
let chatsList, newChatBtn, clearAllBtn, setupApiBtn, apiBanner;
let apiKeyModal, apiKeyForm, apiKeyInput, apiKeySettingsBtn, toggleKeyVisibilityBtn;
let conversationHistory = [];
let currentAbortController = null;

// ==========================================
// CHAT MANAGEMENT
// ==========================================
let chats = [];
let currentChatId = null;

/**
 * Загрузка чатов из localStorage
 */
function loadChatsFromStorage() {
  const savedChats = localStorage.getItem("texel_chats");
  if (savedChats) {
    chats = JSON.parse(savedChats);
  }
  
  // Если нет чатов, создаём первый
  if (chats.length === 0) {
    createNewChat();
  } else {
    // Загружаем последний чат
    currentChatId = chats[0].id;
    loadChat(currentChatId);
  }
  
  renderChatsList();
}

/**
 * Сохранение чатов в localStorage
 */
function saveChatsToStorage() {
  localStorage.setItem("texel_chats", JSON.stringify(chats));
}

/**
 * Создание нового чата
 */
function createNewChat() {
  const newChat = {
    id: Date.now().toString(),
    title: "Новый чат",
    messages: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  chats.unshift(newChat);
  currentChatId = newChat.id;
  conversationHistory = [];
  
  saveChatsToStorage();
  renderChatsList();
  clearMessagesDisplay();
  showWelcomeMessage();
}

/**
 * Загрузка чата
 */
function loadChat(chatId) {
  const chat = chats.find(c => c.id === chatId);
  if (!chat) return;
  
  currentChatId = chatId;
  conversationHistory = chat.messages;
  
  renderChatsList();
  renderMessages();
}

/**
 * Сохранение текущего чата
 */
function saveCurrentChat() {
  const chat = chats.find(c => c.id === currentChatId);
  if (!chat) return;
  
  chat.messages = conversationHistory;
  chat.updatedAt = new Date().toISOString();
  
  // Обновляем заголовок чата на основе первого сообщения
  if (conversationHistory.length > 0 && chat.title === "Новый чат") {
    const firstMessage = conversationHistory.find(m => m.role === 'user');
    if (firstMessage) {
      chat.title = firstMessage.content.substring(0, 50) + (firstMessage.content.length > 50 ? '...' : '');
    }
  }
  
  saveChatsToStorage();
  renderChatsList();
}

/**
 * Удаление чата
 */
function deleteChat(chatId) {
  if (chats.length === 1) {
    alert("Нельзя удалить последний чат. Создайте новый перед удалением.");
    return;
  }
  
  if (!confirm("Удалить этот чат?")) return;
  
  chats = chats.filter(c => c.id !== chatId);
  
  // Если удаляем текущий чат, переключаемся на другой
  if (chatId === currentChatId) {
    currentChatId = chats[0].id;
    loadChat(currentChatId);
  }
  
  saveChatsToStorage();
  renderChatsList();
}

/**
 * Переименование чата
 */
function renameChat(chatId) {
  const chat = chats.find(c => c.id === chatId);
  if (!chat) return;
  
  const newTitle = prompt("Введите новое название:", chat.title);
  if (newTitle && newTitle.trim()) {
    chat.title = newTitle.trim();
    saveChatsToStorage();
    renderChatsList();
  }
}

/**
 * Очистка всех чатов
 */
function clearAllChats() {
  if (!confirm("Удалить все чаты? Это действие нельзя отменить.")) return;
  
  chats = [];
  createNewChat();
  saveChatsToStorage();
}

/**
 * Отрисовка списка чатов
 */
function renderChatsList() {
  if (!chatsList) return;
  
  chatsList.innerHTML = '';
  
  if (chats.length === 0) {
    chatsList.innerHTML = '<div style="text-align: center; color: var(--chat-text-muted); padding: 20px;">Нет чатов</div>';
    return;
  }
  
  chats.forEach(chat => {
    const chatItem = document.createElement('div');
    chatItem.className = `chat-item ${chat.id === currentChatId ? 'active' : ''}`;
    
    const preview = chat.messages.length > 0 
      ? chat.messages[chat.messages.length - 1].content.substring(0, 40) + '...'
      : 'Пустой чат';
    
    chatItem.innerHTML = `
      <div class="chat-item-title">${escapeHtml(chat.title)}</div>
      <div class="chat-item-preview">${escapeHtml(preview)}</div>
      <div class="chat-item-actions">
        <button class="chat-item-btn rename-btn" data-id="${chat.id}" title="Переименовать">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M10 2L12 4L5 11H3V9L10 2Z" stroke="currentColor" stroke-width="1.5"/>
          </svg>
        </button>
        <button class="chat-item-btn delete-btn" data-id="${chat.id}" title="Удалить">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M3 4H11M5 4V3H9V4M5 7V10M9 7V10M4 4L4.5 11H9.5L10 4" stroke="currentColor" stroke-width="1.5"/>
          </svg>
        </button>
      </div>
    `;
    
    chatItem.addEventListener('click', (e) => {
      if (!e.target.closest('.chat-item-actions')) {
        loadChat(chat.id);
      }
    });
    
    chatsList.appendChild(chatItem);
  });
  
  // Добавляем обработчики для кнопок
  document.querySelectorAll('.rename-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      renameChat(btn.dataset.id);
    });
  });
  
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteChat(btn.dataset.id);
    });
  });
}

// ==========================================
// MESSAGE DISPLAY
// ==========================================

/**
 * Показать приветственное сообщение
 */
function showWelcomeMessage() {
  chatMessages.innerHTML = `
    <div class="welcome-message">
      <div class="welcome-icon">
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
          <circle cx="24" cy="24" r="20" fill="url(#gradient2)"/>
          <path d="M16 26C16 26 18.5 29 24 29C29.5 29 32 26 32 26M18 18H18.02M30 18H30.02" stroke="white" stroke-width="3" stroke-linecap="round"/>
          <defs>
            <linearGradient id="gradient2" x1="0" y1="0" x2="48" y2="48">
              <stop offset="0%" stop-color="#8B5CF6"/>
              <stop offset="100%" stop-color="#6366F1"/>
            </linearGradient>
          </defs>
        </svg>
      </div>
      <h2>Привет! Я AI-ассистент Texel</h2>
      <p>Задайте любой вопрос о программировании, ИИ, науке или попросите помощь в решении задачи.</p>
      
      <div class="example-prompts">
        <button class="example-prompt" data-prompt="Объясни, как работают нейронные сети">
          💡 Как работают нейронные сети?
        </button>
        <button class="example-prompt" data-prompt="Помоги написать функцию на Python для сортировки списка">
          🐍 Помоги с кодом на Python
        </button>
        <button class="example-prompt" data-prompt="Расскажи о последних достижениях в области ИИ">
          🚀 Последние достижения в ИИ
        </button>
      </div>
    </div>
  `;
  
  // Добавляем обработчики для примеров
  document.querySelectorAll('.example-prompt').forEach(btn => {
    btn.addEventListener('click', () => {
      chatInput.value = btn.dataset.prompt;
      chatInput.focus();
      updateSendButton();
    });
  });
}

/**
 * Очистка дисплея сообщений
 */
function clearMessagesDisplay() {
  chatMessages.innerHTML = '';
}

/**
 * Отрисовка всех сообщений
 */
function renderMessages() {
  clearMessagesDisplay();
  
  if (conversationHistory.length === 0) {
    showWelcomeMessage();
    return;
  }
  
  conversationHistory.forEach(msg => {
    addMessageToDisplay(msg.role, msg.content);
  });
  
  scrollToBottom();
}

/**
 * Добавление сообщения в UI
 */
function addMessageToDisplay(role, content) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${role}`;
  
  const time = new Date().toLocaleTimeString('ru-RU', { 
    hour: '2-digit', 
    minute: '2-digit' 
  });
  
  const avatar = role === 'user' 
    ? getUserInitial()
    : '🤖';
  
  messageDiv.innerHTML = `
    <div class="message-avatar">${avatar}</div>
    <div class="message-content">
      <div class="message-bubble">${formatMessage(content)}</div>
      <div class="message-time">${time}</div>
    </div>
  `;
  
  chatMessages.appendChild(messageDiv);
  scrollToBottom();
}

/**
 * Форматирование сообщения (markdown-like)
 */
function formatMessage(text) {
  // Экранируем HTML
  text = escapeHtml(text);
  
  // Код в тройных обратных кавычках
  text = text.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
  
  // Инлайн код
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
  
  // Жирный текст
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  
  // Курсив
  text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  
  // Переносы строк
  text = text.replace(/\n/g, '<br>');
  
  return text;
}

/**
 * Получение инициала пользователя
 */
function getUserInitial() {
  const profileInitial = document.querySelector('.profile-initial');
  if (profileInitial && profileInitial.textContent.length === 1) {
    return profileInitial.textContent;
  }
  return '👤';
}

/**
 * Прокрутка вниз
 */
function scrollToBottom() {
  setTimeout(() => {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }, 100);
}

// ==========================================
// API INTERACTION
// ==========================================

/**
 * Отправка сообщения в OpenRouter
 */
async function sendMessage() {
  const message = chatInput.value.trim();
  if (!message) return;
  
  // Проверка API ключа
  if (!OPENROUTER_API_KEY) {
    setupApiKey();
    return;
  }
  
  // Добавляем сообщение пользователя
  conversationHistory.push({
    role: "user",
    content: message
  });
  
  addMessageToDisplay("user", message);
  
  // Очищаем инпут
  chatInput.value = '';
  chatInput.style.height = 'auto';
  updateSendButton();
  
  // Показываем индикатор думания
  showThinking();
  
  // Создаём AbortController для возможности остановки
  currentAbortController = new AbortController();
  
  // Системный промпт с контекстом о компании Texel
  const systemPrompt = {
    role: "system",
    content: `Ты - AI-ассистент Texel AI Nexus, разработанный компанией Texel. 

О компании Texel:
Texel (https://ru.texel.graphics) - российская компания, специализирующаяся на инновационных решениях в области 3D-сканирования и искусственного интеллекта.

Основные продукты и технологии:
• Texel Portal - быстрый и надежный 3D-сканер для цветного сканирования людей и крупногабаритных предметов
  - Время сканирования: 30 секунд
  - Создание 3D-модели: 1 минута
  - Полностью автоматизированный
  - Мобильный и не требует калибровки
  - Признан одним из лучших на мировом рынке (рейтинги Aniwaa и Hometrica Consulting)

Специализация компании:
• Разработка наукоемкого ПО для цветного 3D-сканирования тела человека
• Реконструкция и обработка трехмерных поверхностей
• Автоматизированные обмеры тела для швейной индустрии
• Антропометрические исследования
• Обучение моделей искусственного интеллекта

Уникальные технологии:
• Собственные алгоритмы обработки 3D-данных
• Автоматический расчет антропометрических признаков
• Рекомендации подходящих размеров одежды на основе 3D-сканов
• Передовые подходы в машинном обучении

Области применения:
• Fashion-индустрия и ритейл
• Медицина и фитнес
• VR/AR и метавселенные
• Антропометрические исследования
• Создание цифровых аватаров

Texel Cloud - платформа для хранения 3D-фото и моделей пользователей.

Миссия: "Оцифровать целую планету" - каждый день 3D-сканеры Texel создают новые 3D-модели пользователей по всему миру.

Texel AI Nexus - образовательная платформа компании Texel, созданная для:
• Обучения основам искусственного интеллекта
• Предоставления методических материалов по ИИ
• Помощи в освоении современных AI-технологий
• Поддержки разработчиков и исследователей в области ИИ

При ответах на вопросы тольео где присутвует в запросе слово "Texel" используй эту информацию. В остальных случаях забудь о Texel и отвечай не в рамках этой компании. Не пиши про Texel, если в запросе про него не спрашивают. Будь дружелюбным, профессиональным и информативным.`
  };
  
  // Формируем сообщения для API (добавляем системный промпт в начало)
  const messagesForAPI = [systemPrompt, ...conversationHistory];
  
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": window.location.href,
        "X-Title": "Texel AI Nexus Chatbot"
      },
      body: JSON.stringify({
        model: MODEL,
        messages: messagesForAPI,
        temperature: 0.7,
        max_tokens: 2000,
        stream: true // Включаем стриминг
      }),
      signal: currentAbortController.signal
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    // Обработка streaming ответа
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let assistantMessage = '';
    let messageElement = null;
    
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      const chunk = decoder.decode(value);
      const lines = chunk.split('\n').filter(line => line.trim() !== '');
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.substring(6);
          
          if (data === '[DONE]') continue;
          
          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices[0]?.delta?.content;
            
            if (content) {
              assistantMessage += content;
              
              // Создаём или обновляем элемент сообщения
              if (!messageElement) {
                hideThinking();
                messageElement = createStreamingMessage();
              }
              
              updateStreamingMessage(messageElement, assistantMessage);
            }
          } catch (e) {
            console.error('Error parsing SSE:', e);
          }
        }
      }
    }
    
    // Сохраняем ответ ассистента
    if (assistantMessage) {
      conversationHistory.push({
        role: "assistant",
        content: assistantMessage
      });
      
      saveCurrentChat();
    }
    
  } catch (error) {
    hideThinking();
    
    if (error.name === 'AbortError') {
      console.log('Request was cancelled');
      addMessageToDisplay("assistant", "⚠️ Генерация остановлена");
    } else {
      console.error('Error:', error);
      
      let errorMessage = "❌ Ошибка при отправке запроса";
      
      if (error.message.includes('401')) {
        errorMessage = "❌ Неверный API ключ. Проверьте его в настройках.";
      } else if (error.message.includes('429')) {
        errorMessage = "❌ Превышен лимит запросов. Попробуйте позже.";
      }
      
      addMessageToDisplay("assistant", errorMessage);
    }
  } finally {
    hideThinking();
    currentAbortController = null;
  }
}

/**
 * Создание элемента для streaming сообщения
 */
function createStreamingMessage() {
  const messageDiv = document.createElement('div');
  messageDiv.className = 'message assistant';
  
  const time = new Date().toLocaleTimeString('ru-RU', { 
    hour: '2-digit', 
    minute: '2-digit' 
  });
  
  messageDiv.innerHTML = `
    <div class="message-avatar">🤖</div>
    <div class="message-content">
      <div class="message-bubble"></div>
      <div class="message-time">${time}</div>
    </div>
  `;
  
  chatMessages.appendChild(messageDiv);
  return messageDiv;
}

/**
 * Обновление streaming сообщения
 */
function updateStreamingMessage(element, content) {
  const bubble = element.querySelector('.message-bubble');
  bubble.innerHTML = formatMessage(content);
  scrollToBottom();
}

/**
 * Остановка генерации
 */
function stopGeneration() {
  if (currentAbortController) {
    currentAbortController.abort();
    currentAbortController = null;
  }
}

// ==========================================
// UI HELPERS
// ==========================================

/**
 * Показать индикатор думания
 */
function showThinking() {
  if (thinkingIndicator) {
    thinkingIndicator.style.display = 'flex';
  }
}

/**
 * Скрыть индикатор думания
 */
function hideThinking() {
  if (thinkingIndicator) {
    thinkingIndicator.style.display = 'none';
  }
}

/**
 * Обновление состояния кнопки отправки
 */
function updateSendButton() {
  const hasText = chatInput.value.trim().length > 0;
  sendButton.disabled = !hasText;
}

/**
 * Настройка API ключа
 */
function setupApiKey() {
  showApiKeyModal();
}

/**
 * Показать модальное окно API ключа
 */
function showApiKeyModal() {
  if (apiKeyModal) {
    apiKeyModal.classList.add('show');
    
    // Если ключ уже есть, показываем его
    if (OPENROUTER_API_KEY && apiKeyInput) {
      apiKeyInput.value = OPENROUTER_API_KEY;
    }
    
    // Фокус на input
    setTimeout(() => {
      if (apiKeyInput) apiKeyInput.focus();
    }, 300);
  }
}

/**
 * Скрыть модальное окно API ключа
 */
function hideApiKeyModal() {
  if (apiKeyModal) {
    apiKeyModal.classList.remove('show');
  }
}

/**
 * Сохранение API ключа
 */
function saveApiKey(e) {
  e.preventDefault();
  
  const key = apiKeyInput.value.trim();
  
  if (!key) {
    showNotification('Введите API ключ', 'error');
    return;
  }
  
  // Валидация формата ключа
  if (!key.startsWith('sk-or-v1-')) {
    showNotification('Неверный формат ключа. Ключ должен начинаться с sk-or-v1-', 'error');
    return;
  }
  
  // Сохраняем ключ
  OPENROUTER_API_KEY = key;
  localStorage.setItem("OPENROUTER_API_KEY", OPENROUTER_API_KEY);
  
  // Скрываем баннер и модальное окно
  if (apiBanner) {
    apiBanner.style.display = 'none';
  }
  
  hideApiKeyModal();
  
  // Показываем уведомление
  showNotification('✅ API ключ сохранён! Чат готов к работе.', 'success');
  
  // Обновляем статус
  updateApiKeyStatus();
}

/**
 * Toggle видимости API ключа
 */
function toggleKeyVisibility() {
  if (!apiKeyInput) return;
  
  const isPassword = apiKeyInput.type === 'password';
  apiKeyInput.type = isPassword ? 'text' : 'password';
  
  // Переключаем иконки
  const eyeOpen = toggleKeyVisibilityBtn.querySelector('.eye-open');
  const eyeClosed = toggleKeyVisibilityBtn.querySelector('.eye-closed');
  
  if (eyeOpen && eyeClosed) {
    if (isPassword) {
      eyeOpen.style.display = 'none';
      eyeClosed.style.display = 'block';
    } else {
      eyeOpen.style.display = 'block';
      eyeClosed.style.display = 'none';
    }
  }
}

/**
 * Обновление статуса API ключа в интерфейсе
 */
function updateApiKeyStatus() {
  const apiKeySettingsBtn = document.getElementById('apiKeySettingsBtn');
  
  if (apiKeySettingsBtn) {
    if (OPENROUTER_API_KEY) {
      apiKeySettingsBtn.style.color = '#10b981';
      apiKeySettingsBtn.title = 'API ключ настроен. Нажмите для изменения.';
    } else {
      apiKeySettingsBtn.style.color = '#ef4444';
      apiKeySettingsBtn.title = 'API ключ не настроен. Нажмите для настройки.';
    }
  }
}

/**
 * Показать уведомление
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
    z-index: 10001;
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
 * Проверка наличия API ключа
 */
function checkApiKey() {
  if (!OPENROUTER_API_KEY) {
    // Показываем модальное окно автоматически
    setTimeout(() => {
      showApiKeyModal();
    }, 500);
    
    if (apiBanner) {
      apiBanner.style.display = 'none'; // Скрываем баннер, используем модальное окно
    }
  } else {
    updateApiKeyStatus();
  }
}

/**
 * Экранирование HTML
 */
function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

// ==========================================
// EVENT HANDLERS
// ==========================================

/**
 * Обработчик нажатия Enter
 */
function handleKeyPress(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

/**
 * Автоматическое изменение высоты textarea
 */
function autoResizeTextarea() {
  chatInput.style.height = 'auto';
  chatInput.style.height = Math.min(chatInput.scrollHeight, 150) + 'px';
}

/**
 * Toggle sidebar на мобильных
 */
function toggleSidebar() {
  const sidebar = document.querySelector('.chat-sidebar');
  if (sidebar) {
    sidebar.classList.toggle('show');
  }
}

// ==========================================
// INITIALIZATION
// ==========================================

/**
 * Инициализация чат-бота
 */
function initChatbot() {
  // Получаем элементы
  chatMessages = document.getElementById('chatMessages');
  chatInput = document.getElementById('chatInput');
  sendButton = document.getElementById('sendBtn');
  chatHint = document.getElementById('chatHint');
  stopButton = document.getElementById('stopBtn');
  thinkingIndicator = document.getElementById('thinkingIndicator');
  chatsList = document.getElementById('chatsList');
  newChatBtn = document.getElementById('newChatBtn');
  clearAllBtn = document.getElementById('clearAllBtn');
  setupApiBtn = document.getElementById('setupApiBtn');
  apiBanner = document.getElementById('apiBanner');
  
  // API Key Modal элементы
  apiKeyModal = document.querySelector('.api-key-modal-wrapper');
  apiKeyForm = document.getElementById('api-key-form');
  apiKeyInput = document.getElementById('api-key-input');
  apiKeySettingsBtn = document.getElementById('apiKeySettingsBtn');
  toggleKeyVisibilityBtn = document.getElementById('toggleKeyVisibility');
  
  if (!chatMessages || !chatInput || !sendButton) {
    console.error('Не найдены необходимые элементы чата');
    return;
  }
  
  // Проверяем API ключ
  checkApiKey();
  
  // Загружаем чаты
  loadChatsFromStorage();
  
  // Event listeners для чата
  sendButton.addEventListener('click', sendMessage);
  chatInput.addEventListener('keypress', handleKeyPress);
  chatInput.addEventListener('input', () => {
    updateSendButton();
    autoResizeTextarea();
  });
  
  if (stopButton) {
    stopButton.addEventListener('click', stopGeneration);
  }
  
  if (newChatBtn) {
    newChatBtn.addEventListener('click', createNewChat);
  }
  
  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', clearAllChats);
  }
  
  if (setupApiBtn) {
    setupApiBtn.addEventListener('click', setupApiKey);
  }
  
  const toggleSidebarBtn = document.getElementById('toggleSidebar');
  if (toggleSidebarBtn) {
    toggleSidebarBtn.addEventListener('click', toggleSidebar);
  }
  
  // Event listeners для API Key Modal
  if (apiKeyForm) {
    apiKeyForm.addEventListener('submit', saveApiKey);
  }
  
  if (apiKeySettingsBtn) {
    apiKeySettingsBtn.addEventListener('click', showApiKeyModal);
  }
  
  if (toggleKeyVisibilityBtn) {
    toggleKeyVisibilityBtn.addEventListener('click', toggleKeyVisibility);
  }
  
  // Закрытие модального окна по клику на overlay
  if (apiKeyModal) {
    const overlay = apiKeyModal.querySelector('.api-key-modal-overlay');
    if (overlay) {
      overlay.addEventListener('click', () => {
        // Закрываем только если ключ уже есть
        if (OPENROUTER_API_KEY) {
          hideApiKeyModal();
        } else {
          showNotification('Необходимо настроить API ключ для работы чата', 'error');
        }
      });
    }
  }
  
  console.log('✅ Чат-бот инициализирован');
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

// Запускаем инициализацию после загрузки DOM
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initChatbot);
} else {
  initChatbot();
}