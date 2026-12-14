// Google Apps Script для Смета-Конвейер
// Функции для обработки заявок и предоставления прайса

// Обработка POST-запросов (отправка заявок)
function doPost(e) {
  try {
    const rawData = e.postData.contents;
    const orderData = JSON.parse(rawData);
    
    // Логируем полученные данные для отладки
    console.log('Получена заявка:', JSON.stringify(orderData));
    
    // Сохраняем заявку в Google Таблицу
    saveOrderToSheet(orderData);
    
    // Отправляем уведомление в Telegram (если настроено)
    sendTelegramNotification(orderData);
    
    return ContentService.createTextOutput(JSON.stringify({ success: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    console.error('Ошибка в doPost:', error);
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: error.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Обработка GET-запросов (health check и прайс)
function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    
    // Проверяем параметр action
    const action = e.parameter.action;
    
    if (action === 'price') {
      // Возвращаем прайс из листа "Прайс"
      const priceSheet = ss.getSheetByName('Прайс');
      if (priceSheet) {
        const priceData = getPriceFromSheet(priceSheet);
        return ContentService.createTextOutput(JSON.stringify(priceData))
          .setMimeType(ContentService.MimeType.JSON);
      } else {
        return ContentService.createTextOutput(JSON.stringify({ error: 'Лист Прайс не найден' }))
          .setMimeType(ContentService.MimeType.JSON);
      }
    }
    
    // Health check по умолчанию
    return ContentService.createTextOutput(JSON.stringify({ status: 'ok', timestamp: new Date().toISOString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    console.error('Ошибка в doGet:', error);
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: error.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Сохранение заявки в Google Таблицу
function saveOrderToSheet(orderData) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName('Заявки');
  
  // Создаём лист, если его нет
  if (!sheet) {
    sheet = ss.insertSheet('Заявки');
    // Заголовки
    sheet.appendRow([
      'Дата',
      'Номер КП',
      'Ниша',
      'Компания',
      'Имя',
      'Контакт',
      'Состав заказа',
      'Итого',
      'Срок изготовления',
      'Комментарий'
    ]);
    // Форматируем заголовки
    sheet.getRange(1, 1, 1, 10).setFontWeight('bold').setBackground('#f1f5f9');
  }
  
  // Формируем состав заказа
  const orderItems = orderData.estimate.items.map(item => 
    `${item.name}: ${item.price} ₽`
  ).join(', ');
  
  // Добавляем строку с заявкой
  sheet.appendRow([
    new Date(orderData.timestamp),
    orderData.proposalNumber,
    orderData.config?.niche || '—',
    orderData.companyName || '—',
    orderData.name,
    orderData.contact,
    orderItems,
    orderData.estimate.totalWithTax + ' ₽',
    orderData.estimate.productionDays + ' дн.',
    orderData.comment || ''
  ]);
  
  // Автоматически подбираем ширину колонок
  sheet.autoResizeColumns(1, 10);
}

// Получение прайса из листа "Прайс"
function getPriceFromSheet(sheet) {
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const rows = data.slice(1);
  
  // Парсим данные в JSON
  const priceData = {};
  
  rows.forEach(row => {
    const niche = row[0]; // Ниша
    const type = row[1]; // Тип (model, insulation, option)
    const id = row[2]; // ID
    const name = row[3]; // Название
    const price = row[4]; // Цена
    const description = row[5]; // Описание
    const productionDays = row[6]; // Срок изготовления (для моделей)
    
    if (!priceData[niche]) {
      priceData[niche] = {
        models: [],
        insulation: [],
        options: []
      };
    }
    
    const item = {
      id: id,
      name: name,
      price: price || 0,
      description: description || ''
    };
    
    if (productionDays) {
      item.productionDays = productionDays;
    }
    
    if (type === 'model') {
      priceData[niche].models.push(item);
    } else if (type === 'insulation') {
      priceData[niche].insulation.push(item);
    } else if (type === 'option') {
      priceData[niche].options.push(item);
    }
  });
  
  return priceData;
}

// Отправка уведомления в Telegram
function sendTelegramNotification(orderData) {
  const props = PropertiesService.getScriptProperties();
  const botToken = props.getProperty('TG_BOT_TOKEN');
  const chatId = props.getProperty('TG_CHAT_ID');
  
  // Если токены не настроены, просто пропускаем
  if (!botToken || !chatId) {
    console.log('TG_BOT_TOKEN или TG_CHAT_ID не настроены, уведомление не отправлено');
    return;
  }
  
  try {
    const text = formatTelegramMessage(orderData);
    
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const payload = {
      chat_id: chatId,
      text: text
      // Используем простой текст без parse_mode для защиты от спецсимволов (_, *, @)
    };
    
    const options = {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };
    
    const response = UrlFetchApp.fetch(url, options);
    const responseText = response.getContentText();
    const responseData = JSON.parse(responseText);
    
    if (!responseData.ok) {
      console.error('Ошибка отправки в Telegram:', responseData);
    } else {
      console.log('Уведомление успешно отправлено в Telegram');
    }
  } catch (error) {
    console.error('Ошибка при отправке уведомления:', error);
  }
}

// Формирование сообщения для Telegram
function formatTelegramMessage(orderData) {
  const companyName = orderData.companyName || 'Смета-Конвейер';
  const estimate = orderData.estimate;
  
  let text = `📋 *Коммерческое предложение №${orderData.proposalNumber}*\n`;
  text += `🏢 ${companyName}\n`;
  text += `📅 ${new Date(orderData.timestamp).toLocaleDateString('ru-RU')}\n\n`;
  text += `👤 *Заказчик:* ${orderData.name}\n`;
  text += `📞 *Контакт:* ${orderData.contact}\n`;
  if (orderData.comment) {
    text += `💬 *Комментарий:* ${orderData.comment}\n`;
  }
  text += `\n📦 *Расчёт стоимости:*\n`;
  
  estimate.items.forEach((item, index) => {
    text += `${index + 1}. ${item.name} — ${item.price} ₽\n`;
  });
  
  text += `\n💰 *Итого:* ${estimate.totalWithTax} ₽\n`;
  text += `⏱ Срок изготовления: ${estimate.productionDays} дн.\n`;
  
  return text;
}
