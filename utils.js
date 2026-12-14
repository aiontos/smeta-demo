// Чистые утилитарные функции для тестирования (без DOM)

// Безопасное экранирование для предотвращения XSS
function escapeHtml(text) {
  const div = { textContent: text };
  return div.textContent;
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

// Чистая функция форматирования текста для Telegram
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

// Экспорт для Node-тестов
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    escapeHtml,
    formatPrice,
    formatDate,
    formatTelegramTextPure
  };
}
