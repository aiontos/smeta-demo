// Основная логика приложения "Смета-Конвейер"

// Состояние приложения
const state = {
  selectedModel: null,
  selectedInsulation: null,
  selectedOptions: new Set(),
  estimate: [],
  companyName: null, // Название компании из URL или дефолтное
  isTelegram: false, // Открыто ли приложение внутри Telegram Mini App
  lastProposal: null  // Данные последнего сформированного КП для отправки в бот
};

// Безопасное экранирование для предотвращения XSS
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Форматирование цены
function formatPrice(price) {
  if (price === 0) {
    return 'Включено';
  }
  return new Intl.NumberFormat('ru-RU').format(price) + ' ₽';
}

// Форматирование даты
function formatDate(date) {
  return new Intl.DateTimeFormat('ru-RU').format(date);
}

// Генерация номера КП
function generateProposalNumber() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `КП-${year}${month}-${random}`;
}

// Инициализация интерфейса
function initUI() {
  renderModels();
  renderInsulation();
  renderOptions();
  updateEstimate();
}

// Рендер моделей
function renderModels() {
  const grid = document.getElementById('modelsGrid');
  grid.innerHTML = '';

  CONFIG.models.forEach(model => {
    const card = document.createElement('div');
    card.className = 'model-card';
    card.dataset.id = model.id;
    card.innerHTML = `
      <h3>${escapeHtml(model.name)}</h3>
      <div class="price">${formatPrice(model.basePrice)}</div>
      <div class="description">${escapeHtml(model.description)}</div>
      <div class="production">Срок изготовления: ${model.productionDays} дн.</div>
    `;
    card.addEventListener('click', () => selectModel(model.id));
    grid.appendChild(card);
  });
}

// Рендер опций утепления
function renderInsulation() {
  const container = document.getElementById('insulationOptions');
  container.innerHTML = '';

  CONFIG.insulation.forEach(ins => {
    const card = document.createElement('div');
    card.className = 'insulation-card';
    card.dataset.id = ins.id;
    card.innerHTML = `
      <h3>${escapeHtml(ins.name)}</h3>
      <div class="price">${ins.price > 0 ? '+' + formatPrice(ins.price) : 'Включено'}</div>
      <div class="description">${escapeHtml(ins.description)}</div>
    `;
    card.addEventListener('click', () => selectInsulation(ins.id));
    container.appendChild(card);
  });
}

// Рендер дополнительных опций
function renderOptions() {
  const grid = document.getElementById('optionsGrid');
  grid.innerHTML = '';

  CONFIG.options.forEach(opt => {
    const item = document.createElement('label');
    item.className = 'option-item';
    item.innerHTML = `
      <input type="checkbox" value="${opt.id}" data-price="${opt.price}">
      <div class="option-content">
        <h3>${escapeHtml(opt.name)}</h3>
        <div class="price">+${formatPrice(opt.price)}</div>
        <div class="description">${escapeHtml(opt.description)}</div>
      </div>
    `;
    const checkbox = item.querySelector('input');
    checkbox.addEventListener('change', (e) => toggleOption(opt.id, e.target.checked));
    grid.appendChild(item);
  });
}

// Выбор модели
function selectModel(modelId) {
  state.selectedModel = CONFIG.models.find(m => m.id === modelId);
  
  document.querySelectorAll('.model-card').forEach(card => {
    card.classList.toggle('selected', card.dataset.id === modelId);
  });
  
  updateEstimate();
}

// Выбор утепления
function selectInsulation(insulationId) {
  state.selectedInsulation = CONFIG.insulation.find(i => i.id === insulationId);
  
  document.querySelectorAll('.insulation-card').forEach(card => {
    card.classList.toggle('selected', card.dataset.id === insulationId);
  });
  
  updateEstimate();
}

// Переключение опции
function toggleOption(optionId, checked) {
  if (checked) {
    state.selectedOptions.add(optionId);
  } else {
    state.selectedOptions.delete(optionId);
  }
  updateEstimate();
}

// Расчёт сметы
function calculateEstimate() {
  const items = [];
  let total = 0;
  let productionDays = 0;

  if (state.selectedModel) {
    items.push({
      name: state.selectedModel.name,
      price: state.selectedModel.basePrice
    });
    total += state.selectedModel.basePrice;
    productionDays = state.selectedModel.productionDays;
  }

  // Комплектация всегда добавляется в смету, даже если цена 0
  if (state.selectedInsulation) {
    items.push({
      name: state.selectedInsulation.name,
      price: state.selectedInsulation.price
    });
    total += state.selectedInsulation.price;
  }

  state.selectedOptions.forEach(optionId => {
    const option = CONFIG.options.find(o => o.id === optionId);
    if (option) {
      items.push({
        name: option.name,
        price: option.price
      });
      total += option.price;
    }
  });

  // Расчёт налога по ставке из конфигурации
  const tax = total * CONFIG.taxRate;
  const totalWithTax = total + tax;

  return {
    items,
    total,
    tax,
    totalWithTax,
    productionDays
  };
}

// Обновление отображения сметы
function updateEstimate() {
  const estimate = calculateEstimate();
  state.estimate = estimate;

  const tbody = document.getElementById('estimateBody');
  tbody.innerHTML = '';

  estimate.items.forEach(item => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${escapeHtml(item.name)}</td>
      <td>${formatPrice(item.price)}</td>
    `;
    tbody.appendChild(row);
  });

  document.getElementById('grandTotal').textContent = formatPrice(estimate.totalWithTax);
  document.getElementById('taxNote').textContent = CONFIG.taxNote;
  document.getElementById('productionDays').textContent = 
    estimate.productionDays > 0 ? `${estimate.productionDays} рабочих дней` : '—';
}

// Показать предпросмотр КП
function showProposalPreview(clientData, proposalNumber) {
  const estimate = calculateEstimate();
  const now = new Date();
  const finalProposalNumber = proposalNumber || generateProposalNumber();

  // Запоминаем данные КП для отправки в Telegram-бот
  state.lastProposal = {
    proposalNumber: finalProposalNumber,
    clientData: {
      name: clientData.name,
      contact: clientData.contact,
      comment: clientData.comment || ''
    },
    estimate: estimate
  };
  const validityDate = new Date(now.getTime() + CONFIG.document.validityDays * 24 * 60 * 60 * 1000);

  // Заполнение данных КП
  document.getElementById('proposalCompanyName').textContent = state.companyName || CONFIG.company.defaultName;
  document.getElementById('proposalNumber').textContent = finalProposalNumber;
  document.getElementById('proposalDate').textContent = formatDate(now);
  document.getElementById('proposalValidity').textContent = formatDate(validityDate);
  document.getElementById('proposalClientName').textContent = escapeHtml(clientData.name);
  document.getElementById('proposalClientContact').textContent = escapeHtml(clientData.contact);
  
  // Комментарий (если есть)
  const commentRow = document.getElementById('proposalCommentRow');
  const commentSpan = document.getElementById('proposalClientComment');
  if (clientData.comment && clientData.comment.trim()) {
    commentSpan.textContent = escapeHtml(clientData.comment);
    commentRow.classList.remove('hidden');
  } else {
    commentRow.classList.add('hidden');
  }
  
  document.getElementById('proposalPaymentTerms').textContent = CONFIG.document.paymentTerms;
  document.getElementById('proposalCompanyAddress').textContent = escapeHtml(CONFIG.company.address);
  document.getElementById('proposalCompanyPhone').textContent = escapeHtml(CONFIG.company.phone);

  // Таблица сметы
  const tbody = document.getElementById('proposalEstimateBody');
  tbody.innerHTML = '';
  estimate.items.forEach((item, index) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${index + 1}</td>
      <td>${escapeHtml(item.name)}</td>
      <td>${formatPrice(item.price)}</td>
    `;
    tbody.appendChild(row);
  });

  document.getElementById('proposalGrandTotal').textContent = formatPrice(estimate.totalWithTax);
  document.getElementById('proposalTaxNote').textContent = CONFIG.taxNote;
  document.getElementById('proposalProductionDays').textContent = 
    estimate.productionDays > 0 ? `${estimate.productionDays} рабочих дней` : '—';

  // Показать модальное окно
  document.getElementById('proposalPreview').classList.remove('hidden');
}

// Отправка заявки
async function submitOrder(clientData, proposalNumber) {
  const estimate = calculateEstimate();
  const companyName = state.companyName || CONFIG.company.defaultName;

  // Плоские поля (items/summary/total/days/company/niche) + вложенный estimate:
  // так заявку понимают и gas/Code.gs, и внешние приёмники webhook.
  const orderData = {
    name: clientData.name,
    contact: clientData.contact,
    comment: clientData.comment || '',
    company: companyName,
    companyName: companyName,
    niche: CONFIG.currentNiche,
    proposalNumber: proposalNumber || generateProposalNumber(),
    timestamp: new Date().toISOString(),
    items: estimate.items,
    summary: estimate.items.map(item => `${item.name}: ${item.price} ₽`).join(', '),
    total: estimate.totalWithTax,
    days: estimate.productionDays,
    estimate: estimate,
    config: {
      niche: CONFIG.currentNiche,
      model: state.selectedModel?.id,
      insulation: state.selectedInsulation?.id,
      options: Array.from(state.selectedOptions)
    }
  };

  if (CONFIG.webhookUrl) {
    try {
      // text/plain — «простой» запрос: без preflight OPTIONS и без CORS-блокировки.
      const response = await fetch(CONFIG.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(orderData)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return { success: true, method: 'webhook' };
    } catch (error) {
      console.error('Webhook error:', error);
      // При сбое сети заявку не теряем — сохраняем в localStorage
      try {
        saveToLocalStorage(orderData);
      } catch (storageError) {
        console.error('Не удалось сохранить заявку локально:', storageError);
      }
      return { success: false, method: 'localStorage', error: error.message };
    }
  } else {
    saveToLocalStorage(orderData);

    // Если открыто в Telegram и webhook не настроен, пытаемся отправить через tg.sendData
    if (state.isTelegram) {
      try {
        const tg = window.Telegram.WebApp;
        tg.sendData(JSON.stringify(orderData));
        console.log('Данные отправлены через Telegram sendData');
      } catch (error) {
        console.warn('Не удалось отправить через Telegram sendData:', error.message);
      }
    }

    return { success: true, method: 'localStorage' };
  }
}

// Сохранение в localStorage
function saveToLocalStorage(orderData) {
  const orders = JSON.parse(localStorage.getItem('smeta_orders') || '[]');
  orders.push(orderData);
  localStorage.setItem('smeta_orders', JSON.stringify(orders));
}

// Показать сообщение об успехе
function showSuccessMessage(result) {
  const header = document.querySelector('#successMessage h3');
  const successText = document.getElementById('successText');

  if (result.success && result.method === 'webhook') {
    if (header) header.textContent = 'Заявка отправлена!';
    successText.textContent = 'Заявка отправлена и сохранена. Коммерческое предложение сформировано ниже.';
  } else if (!result.success && result.error) {
    if (header) header.textContent = 'Сервер недоступен';
    successText.textContent = 'Не удалось отправить заявку на сервер: ' + result.error +
      '. Заявка сохранена в этом браузере, а коммерческое предложение уже сформировано — ' +
      'его можно скачать или скопировать текст для Telegram.';
  } else if (result.method === 'localStorage') {
    if (header) header.textContent = 'Заявка сохранена локально';
    successText.textContent = 'Заявка сохранена в этом браузере (webhook не настроен). Коммерческое предложение сформировано ниже.';
  }

  document.getElementById('successMessage').classList.remove('hidden');
}

// Чистая функция форматирования текста для Telegram (для тестирования)
function formatTelegramTextPure(clientData, estimate, proposalNumber, companyName, taxNote, paymentTerms) {
  const now = new Date();
  
  let text = `📋 Коммерческое предложение №${proposalNumber}\n`;
  text += `🏢 ${companyName}\n`;
  text += `📅 ${formatDate(now)}\n\n`;
  text += `👤 Заказчик: ${escapeHtml(clientData.name)}\n`;
  text += `📞 Контакт: ${escapeHtml(clientData.contact)}\n`;
  if (clientData.comment && clientData.comment.trim()) {
    text += `💬 Комментарий: ${escapeHtml(clientData.comment)}\n`;
  }
  text += `\n📦 Расчёт стоимости:\n`;
  
  estimate.items.forEach((item, index) => {
    text += `${index + 1}. ${escapeHtml(item.name)} — ${formatPrice(item.price)}\n`;
  });
  
  text += `\n💰 Итого: ${formatPrice(estimate.totalWithTax)}\n`;
  text += `📝 ${taxNote}\n`;
  text += `⏱ Срок изготовления: ${estimate.productionDays} дн.\n`;
  text += `\n💳 Условия оплаты: ${paymentTerms}`;
  
  return text;
}

// Условный экспорт для Node-тестов (не влияет на браузер)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    formatTelegramTextPure,
    formatPrice,
    escapeHtml
  };
}

// Формирование текста заявки для Telegram (использует глобальное состояние)
function generateTelegramText(clientData, estimate, proposalNumber) {
  const companyName = state.companyName || CONFIG.company.defaultName;
  return formatTelegramTextPure(
    clientData,
    estimate,
    proposalNumber,
    companyName,
    CONFIG.taxNote,
    CONFIG.document.paymentTerms
  );
}

// Копирование текста заявки в буфер обмена
function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    alert('Текст заявки скопирован в буфер обмена! Вставьте его в Telegram.');
  }).catch(err => {
    console.error('Ошибка копирования:', err);
    alert('Не удалось скопировать текст. Пожалуйста, скопируйте вручную.');
  });
}

// Обработка отправки формы
async function handleFormSubmit(e) {
  e.preventDefault();

  if (!state.selectedModel) {
    alert('Пожалуйста, выберите модель бани.');
    return;
  }

  const form = e.target;
  const formData = new FormData(form);
  
  const clientData = {
    name: formData.get('clientName').trim(),
    contact: formData.get('clientContact').trim(),
    comment: formData.get('clientComment')?.trim() || ''
  };

  // Валидация
  if (!clientData.name || !clientData.contact) {
    alert('Пожалуйста, заполните обязательные поля.');
    return;
  }

  // Отправка заявки (номер КП генерируем один раз — он же пойдёт в webhook)
  const proposalNumber = generateProposalNumber();
  const result = await submitOrder(clientData, proposalNumber);

  // Показать предпросмотр КП (даже при сбое сети)
  showProposalPreview(clientData, proposalNumber);
  
  // Показать сообщение об успехе
  showSuccessMessage(result);
  
  // Сброс формы
  form.reset();
}

// Переключение ниши
function switchNiche(nicheKey) {
  const url = new URL(window.location);
  url.searchParams.set('niche', nicheKey);
  window.location.href = url.toString();
}

// Инициализация заголовка из URL-параметров
function initHeaderFromURL() {
  const params = new URLSearchParams(window.location.search);
  const companyParam = params.get('company');
  
  if (companyParam) {
    state.companyName = decodeURIComponent(companyParam);
  } else {
    state.companyName = CONFIG.company.defaultName;
  }
  
  // Обновляем заголовок страницы
  document.getElementById('headerTitle').textContent = state.companyName;
  document.getElementById('headerSubtitle').textContent = CONFIG.currentNicheSubtitle;
  
  // Обновляем активную вкладку ниши
  document.querySelectorAll('.niche-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.niche === CONFIG.currentNiche);
  });
}

// Предвыбор первой модели и комплектации по умолчанию
function selectDefaults() {
  if (CONFIG.models.length > 0) {
    selectModel(CONFIG.models[0].id);
  }
  if (CONFIG.insulation.length > 0) {
    selectInsulation(CONFIG.insulation[0].id);
  }
}

// Загрузка прайса из внешнего API с таймаутом
async function loadPriceFromApi() {
  if (!CONFIG.priceApiUrl) {
    return;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const response = await fetch(CONFIG.priceApiUrl, {
      signal: controller.signal,
      method: 'GET'
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    // Проверяем, что данные содержат активную нишу
    if (data && data[CONFIG.currentNiche]) {
      const nicheData = data[CONFIG.currentNiche];
      
      // Обновляем модели
      if (Array.isArray(nicheData.models) && nicheData.models.length > 0) {
        CONFIG.models = nicheData.models;
      }
      
      // Обновляем комплектации
      if (Array.isArray(nicheData.insulation) && nicheData.insulation.length > 0) {
        CONFIG.insulation = nicheData.insulation;
      }
      
      // Обновляем опции
      if (Array.isArray(nicheData.options) && nicheData.options.length > 0) {
        CONFIG.options = nicheData.options;
      }

      // Перерисовываем интерфейс
      initUI();
      selectDefaults();
      
      console.log('Прайс успешно загружен из API');
    }
  } catch (error) {
    console.warn('Не удалось загрузить прайс из API, используем встроенные данные:', error.message);
    // При ошибке тихо продолжаем с встроенными данными
  }
}

// Длина строки в байтах UTF-8 (лимит Telegram sendData — 4096 байт)
function utf8ByteLength(value) {
  return new TextEncoder().encode(String(value)).length;
}

// Обрезка строки до указанного числа байт без разрыва символов UTF-8
function truncateToUtf8Bytes(value, maxBytes) {
  const text = String(value);
  if (maxBytes <= 0) return '';
  if (utf8ByteLength(text) <= maxBytes) return text;

  let low = 0;
  let high = text.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (utf8ByteLength(text.slice(0, mid)) <= maxBytes) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return text.slice(0, low);
}

// Компактный JSON сметы для Telegram-бота (гарантированно < 4096 байт)
function buildCompactSmetaPayload(proposal) {
  const estimate = proposal.estimate;
  const payload = {
    proposalNumber: String(proposal.proposalNumber || ''),
    niche: String(CONFIG.currentNiche || ''),
    company: String(state.companyName || CONFIG.company.defaultName || ''),
    name: String(proposal.clientData.name || ''),
    contact: String(proposal.clientData.contact || ''),
    summary: estimate.items
      .map(item => `${item.name}: ${formatPrice(item.price)}`)
      .join('; '),
    amount: Number(estimate.totalWithTax) || 0,
    days: Number(estimate.productionDays) || 0,
    comment: String(proposal.clientData.comment || '')
  };

  // Если смета не помещается в лимит — аккуратно сокращаем самые длинные
  // текстовые поля (суммы и сроки не трогаем).
  let json = JSON.stringify(payload);
  if (utf8ByteLength(json) >= 4096) {
    const trimmable = ['comment', 'summary', 'company', 'name', 'contact', 'proposalNumber', 'niche'];
    while (utf8ByteLength(json) >= 4096) {
      let longest = trimmable[0];
      for (const key of trimmable) {
        if (utf8ByteLength(payload[key]) > utf8ByteLength(payload[longest])) {
          longest = key;
        }
      }
      if (!payload[longest]) break;
      payload[longest] = truncateToUtf8Bytes(
        payload[longest],
        Math.floor(utf8ByteLength(payload[longest]) / 2)
      );
      json = JSON.stringify(payload);
    }
  }

  return payload;
}

// Отправка точной сметы обратно в Telegram-бот через sendData
function sendSmetaToBot() {
  const tg = window.Telegram && window.Telegram.WebApp;

  if (!state.isTelegram || !tg || typeof tg.sendData !== 'function') {
    alert('Передать смету в бот можно только при открытии калькулятора из Telegram.');
    return;
  }

  if (!state.lastProposal) {
    alert('Сначала сформируйте коммерческое предложение.');
    return;
  }

  const payload = buildCompactSmetaPayload(state.lastProposal);
  const json = JSON.stringify(payload);

  if (utf8ByteLength(json) >= 4096) {
    alert('Смета слишком большая для отправки в бот. Скачайте PDF или скопируйте текст вручную.');
    return;
  }

  try {
    tg.sendData(json);
  } catch (error) {
    console.error('Ошибка отправки сметы в Telegram:', error);
    alert('Не удалось передать смету в бот. Откройте калькулятор из Telegram и попробуйте снова.');
  }
}

// Инициализация Telegram Mini App
function initTelegram() {
  if (typeof window.Telegram !== 'undefined' && window.Telegram.WebApp) {
    const tg = window.Telegram.WebApp;

    // Считаем, что приложение открыто в Telegram, если WebView сообщает платформу
    const isInTelegram = !!(tg.platform && tg.platform !== 'unknown');

    if (isInTelegram) {
      tg.ready();
      tg.expand();

      // Показываем бейдж
      const badge = document.getElementById('telegramBadge');
      if (badge) {
        badge.classList.remove('hidden');
      }

      // Показываем кнопку отправки сметы в бот
      const sendToBotBtn = document.getElementById('sendToBotBtn');
      if (sendToBotBtn) {
        sendToBotBtn.classList.remove('hidden');
      }

      state.isTelegram = true;
      console.log('Telegram Mini App инициализирован');
    }
  }
}

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', () => {
  initHeaderFromURL();
  initTelegram();
  initUI();
  selectDefaults();

  // Загрузка прайса из API (если настроен)
  loadPriceFromApi();

  // Обработчики вкладок ниш
  document.querySelectorAll('.niche-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      switchNiche(tab.dataset.niche);
    });
  });

  // Обработчик формы
  document.getElementById('orderForm').addEventListener('submit', handleFormSubmit);

  // Кнопка печати
  document.getElementById('printBtn').addEventListener('click', () => {
    window.print();
  });

  // Кнопка копирования для Telegram
  document.getElementById('copyTelegramBtn').addEventListener('click', () => {
    const estimate = calculateEstimate();
    const proposalNumber = generateProposalNumber();
    const commentSpan = document.getElementById('proposalClientComment');
    const commentRow = document.getElementById('proposalCommentRow');
    
    // Читаем комментарий только если строка видна (комментарий был заполнен)
    const commentText = (!commentRow.classList.contains('hidden') && commentSpan.textContent !== '-') 
      ? commentSpan.textContent 
      : '';
    
    const clientData = {
      name: document.getElementById('proposalClientName').textContent,
      contact: document.getElementById('proposalClientContact').textContent,
      comment: commentText
    };
    const telegramText = generateTelegramText(clientData, estimate, proposalNumber);
    copyToClipboard(telegramText);
  });

  // Кнопка передачи сметы в Telegram-бот
  const sendToBotBtn = document.getElementById('sendToBotBtn');
  if (sendToBotBtn) {
    sendToBotBtn.addEventListener('click', sendSmetaToBot);
  }

  // Кнопка закрытия предпросмотра
  document.getElementById('closePreviewBtn').addEventListener('click', () => {
    document.getElementById('proposalPreview').classList.add('hidden');
  });

  // Кнопка закрытия сообщения об успехе
  document.getElementById('closeSuccessBtn').addEventListener('click', () => {
    document.getElementById('successMessage').classList.add('hidden');
  });
});
