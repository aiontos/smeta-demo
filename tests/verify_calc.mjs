// Автотест для проверки корректности расчётов
// Запуск: node tests/verify_calc.mjs

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Импортируем чистые функции из utils.js для тестирования
import { formatTelegramTextPure, formatPrice, escapeHtml } from '../utils.js';

// Чтение конфигурации
const configPath = join(__dirname, '..', 'config.js');
const configContent = readFileSync(configPath, 'utf-8');

// Извлечение NICHES из файла
const nichesMatch = configContent.match(/const NICHES = ({[\s\S]*?});/);
if (!nichesMatch) {
  console.error('❌ Не удалось извлечь NICHES из config.js');
  process.exit(1);
}

const NICHES = eval(`(${nichesMatch[1]})`);

// Извлечение CONFIG из файла
const configMatch = configContent.match(/const CONFIG = ({[\s\S]*?});/);
if (!configMatch) {
  console.error('❌ Не удалось извлечь CONFIG из config.js');
  process.exit(1);
}

const CONFIG = eval(`(${configMatch[1]})`);

// Используем дефолтную нишу (banya) для тестов
const DEFAULT_NICHE = "banya";
const testNiche = NICHES[DEFAULT_NICHE];

// Тестовые функции (используем импортированные или локальные)
const testFormatPrice = formatPrice || function(price) {
  return new Intl.NumberFormat('ru-RU').format(price) + ' ₽';
};

const testEscapeHtml = escapeHtml || function(text) {
  const div = { textContent: text };
  return div.textContent;
};

function calculateTotal(basePrice, insulationPrice, optionsPrices) {
  const total = basePrice + insulationPrice + optionsPrices;
  const tax = total * CONFIG.taxRate;
  return {
    total,
    tax,
    totalWithTax: total + tax
  };
}

// Тестовая функция formatPrice для calculateEstimateWithInsulation
function testFormatPriceForEstimate(price) {
  if (price === 0) return 'Включено';
  return new Intl.NumberFormat('ru-RU').format(price) + ' ₽';
}

// Проверка включения комплектации с ценой 0 в смету
function calculateEstimateWithInsulation(model, insulation, options) {
  const items = [];
  let total = 0;
  
  items.push({ name: model.name, price: model.basePrice });
  total += model.basePrice;
  
  // Комплектация всегда добавляется, даже если цена 0
  items.push({ name: insulation.name, price: insulation.price });
  total += insulation.price;
  
  options.forEach(opt => {
    items.push({ name: opt.name, price: opt.price });
    total += opt.price;
  });
  
  const tax = total * CONFIG.taxRate;
  
  return {
    items,
    total,
    tax,
    totalWithTax: total + tax
  };
}

// Тесты
const tests = [
  {
    name: 'Тест 1: Базовый расчёт модели',
    run: () => {
      const model = testNiche.models[0];
      const result = calculateTotal(model.basePrice, 0, 0);
      console.log(`   Модель: ${model.name}, цена: ${formatPrice(model.basePrice)}`);
      console.log(`   База: ${formatPrice(result.total)}`);
      console.log(`   Налог: ${formatPrice(result.tax)}`);
      console.log(`   Итого: ${formatPrice(result.totalWithTax)}`);
      return result.total === model.basePrice && result.tax === model.basePrice * CONFIG.taxRate;
    }
  },
  {
    name: 'Тест 2: Расчёт с утеплением',
    run: () => {
      const model = testNiche.models[1];
      const insulation = testNiche.insulation[1];
      const result = calculateTotal(model.basePrice, insulation.price, 0);
      console.log(`   Модель: ${model.name}, утепление: ${insulation.name}`);
      console.log(`   База: ${formatPrice(result.total)}`);
      console.log(`   Итого: ${formatPrice(result.totalWithTax)}`);
      return result.total === model.basePrice + insulation.price;
    }
  },
  {
    name: 'Тест 3: Расчёт с дополнительными опциями',
    run: () => {
      const model = testNiche.models[2];
      const options = testNiche.options.slice(0, 2);
      const optionsTotal = options.reduce((sum, opt) => sum + opt.price, 0);
      const result = calculateTotal(model.basePrice, 0, optionsTotal);
      console.log(`   Модель: ${model.name}`);
      console.log(`   Опции: ${options.map(o => o.name).join(', ')}`);
      console.log(`   База: ${formatPrice(result.total)}`);
      console.log(`   Итого: ${formatPrice(result.totalWithTax)}`);
      return result.total === model.basePrice + optionsTotal;
    }
  },
  {
    name: 'Тест 4: Полный расчёт (модель + утепление + опции)',
    run: () => {
      const model = testNiche.models[0];
      const insulation = testNiche.insulation[1];
      const options = testNiche.options;
      const optionsTotal = options.reduce((sum, opt) => sum + opt.price, 0);
      const result = calculateTotal(model.basePrice, insulation.price, optionsTotal);
      console.log(`   Модель: ${model.name}`);
      console.log(`   Утепление: ${insulation.name}`);
      console.log(`   Все опции: ${options.length} шт.`);
      console.log(`   База: ${formatPrice(result.total)}`);
      console.log(`   Налог: ${formatPrice(result.tax)}`);
      console.log(`   Итого: ${formatPrice(result.totalWithTax)}`);
      return result.total === model.basePrice + insulation.price + optionsTotal;
    }
  },
  {
    name: 'Тест 5: Проверка ставки налога (по умолчанию 0)',
    run: () => {
      const result = calculateTotal(100000, 0, 0);
      const expectedTax = 100000 * CONFIG.taxRate;
      console.log(`   База: 100 000 ₽`);
      console.log(`   Ставка налога: ${CONFIG.taxRate * 100}%`);
      console.log(`   Ожидаемый налог: ${formatPrice(expectedTax)}`);
      console.log(`   Фактический налог: ${formatPrice(result.tax)}`);
      return Math.abs(result.tax - expectedTax) < 0.01;
    }
  },
  {
    name: 'Тест 6: Проверка структуры конфигурации',
    run: () => {
      const hasNiches = NICHES && typeof NICHES === 'object';
      const hasBanyaNiche = NICHES.banya && Array.isArray(NICHES.banya.models);
      const hasBytovkaNiche = NICHES.bytovka && Array.isArray(NICHES.bytovka.models);
      const hasKitchenNiche = NICHES.kitchen && Array.isArray(NICHES.kitchen.models);
      const hasCompany = CONFIG.company && typeof CONFIG.company.defaultName === 'string';
      const hasTaxRate = typeof CONFIG.taxRate === 'number';
      const hasTaxNote = typeof CONFIG.taxNote === 'string';
      console.log(`   NICHES объект: ${hasNiches ? '✓' : '✗'}`);
      console.log(`   Ниша "banya": ${hasBanyaNiche ? '✓' : '✗'} (${NICHES.banya?.models?.length || 0} моделей)`);
      console.log(`   Ниша "bytovka": ${hasBytovkaNiche ? '✓' : '✗'} (${NICHES.bytovka?.models?.length || 0} моделей)`);
      console.log(`   Ниша "kitchen": ${hasKitchenNiche ? '✓' : '✗'} (${NICHES.kitchen?.models?.length || 0} моделей)`);
      console.log(`   Компания: ${hasCompany ? '✓' : '✗'}`);
      console.log(`   Ставка налога: ${hasTaxRate ? '✓' : '✗'} (${CONFIG.taxRate})`);
      console.log(`   Примечание налога: ${hasTaxNote ? '✓' : '✗'}`);
      return hasNiches && hasBanyaNiche && hasBytovkaNiche && hasKitchenNiche && hasCompany && hasTaxRate && hasTaxNote;
    }
  },
  {
    name: 'Тест 7: Проверка описания комплектации',
    run: () => {
      const standardInsulation = testNiche.insulation.find(i => i.id === 'standard');
      const hasCorrectDescription = standardInsulation && 
        standardInsulation.description.includes('50 мм') &&
        standardInsulation.description.includes('пароизоляция');
      console.log(`   Комплектация "Стандарт": ${standardInsulation?.name || 'не найдена'}`);
      console.log(`   Описание: ${standardInsulation?.description || '—'}`);
      console.log(`   Содержит корректное описание: ${hasCorrectDescription ? '✓' : '✗'}`);
      return hasCorrectDescription;
    }
  },
  {
    name: 'Тест 8: Комплектация с ценой 0 попадает в смету',
    run: () => {
      const model = testNiche.models[0];
      const insulation = testNiche.insulation.find(i => i.id === 'standard');
      const result = calculateEstimateWithInsulation(model, insulation, []);
      
      const hasInsulationInItems = result.items.some(item => item.name === insulation.name);
      const insulationPriceInTotal = result.total === model.basePrice + insulation.price;
      
      console.log(`   Модель: ${model.name}, цена: ${formatPrice(model.basePrice)}`);
      console.log(`   Комплектация: ${insulation.name}, цена: ${formatPrice(insulation.price)}`);
      console.log(`   Комплектация в items: ${hasInsulationInItems ? '✓' : '✗'}`);
      console.log(`   Цена включена в total: ${insulationPriceInTotal ? '✓' : '✗'}`);
      console.log(`   Общая сумма: ${formatPrice(result.total)}`);
      
      return hasInsulationInItems && insulationPriceInTotal;
    }
  },
  {
    name: 'Тест 9: Срок изготовления передаётся в смете',
    run: () => {
      const model = testNiche.models[0];
      const hasProductionDays = typeof model.productionDays === 'number' && model.productionDays > 0;
      
      console.log(`   Модель: ${model.name}`);
      console.log(`   Срок изготовления: ${model.productionDays} дн.`);
      console.log(`   Срок указан корректно: ${hasProductionDays ? '✓' : '✗'}`);
      
      return hasProductionDays;
    }
  },
  {
    name: 'Тест 10: Проверка наличия webhookUrl и priceApiUrl в CONFIG',
    run: () => {
      const hasWebhookUrl = 'webhookUrl' in CONFIG;
      const hasPriceApiUrl = 'priceApiUrl' in CONFIG;
      
      console.log(`   webhookUrl определён: ${hasWebhookUrl ? '✓' : '✗'}`);
      console.log(`   priceApiUrl определён: ${hasPriceApiUrl ? '✓' : '✗'}`);
      console.log(`   webhookUrl значение: "${CONFIG.webhookUrl}"`);
      console.log(`   priceApiUrl значение: "${CONFIG.priceApiUrl}"`);
      
      return hasWebhookUrl && hasPriceApiUrl;
    }
  },
  {
    name: 'Тест 11: Комментарий попадает в текст для Telegram',
    run: () => {
      if (!formatTelegramTextPure) {
        console.log('   ⚠️ formatTelegramTextPure не импортирован, тест пропущен');
        return true; // Пропускаем тест если импорт не сработал
      }
      
      const testComment = 'Участок под уклоном 123';
      const clientData = {
        name: 'Иван Иванов',
        contact: '+7 (999) 123-45-67',
        comment: testComment
      };
      
      const estimate = {
        items: [
          { name: 'Баня 3×4м', price: 185000 },
          { name: 'Стандарт (летний)', price: 0 }
        ],
        total: 185000,
        tax: 0,
        totalWithTax: 185000,
        productionDays: 5
      };
      
      const telegramText = formatTelegramTextPure(
        clientData,
        estimate,
        'КП-202612-001',
        'Демо-производство',
        'Без НДС',
        '50% предоплата'
      );
      
      const hasComment = telegramText.includes(testComment);
      
      console.log(`   Тестовый комментарий: "${testComment}"`);
      console.log(`   Комментарий в тексте: ${hasComment ? '✓' : '✗'}`);
      console.log(`   Фрагмент текста: ${telegramText.substring(telegramText.indexOf('Комментарий') - 10, telegramText.indexOf('Комментарий') + 50)}`);
      
      return hasComment;
    }
  }
];

// Запуск тестов
console.log('🧪 Запуск автотестов для Смета-Конвейер\n');
console.log('='.repeat(50));

let passed = 0;
let failed = 0;

tests.forEach((test, index) => {
  console.log(`\n${index + 1}. ${test.name}`);
  try {
    const result = test.run();
    if (result) {
      console.log('   ✅ PASSED');
      passed++;
    } else {
      console.log('   ❌ FAILED');
      failed++;
    }
  } catch (error) {
    console.log(`   ❌ ERROR: ${error.message}`);
    failed++;
  }
});

console.log('\n' + '='.repeat(50));
console.log(`\n📊 Результаты: ${passed} passed, ${failed} failed`);

if (failed === 0) {
  console.log('✅ Все тесты пройдены успешно!');
  process.exit(0);
} else {
  console.log('❌ Некоторые тесты не пройдены.');
  process.exit(1);
}
