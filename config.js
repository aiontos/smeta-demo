// Конфигурация калькулятора "Смета-Конвейер"
// Можно редактировать для быстрой настройки под любого клиента

// Пресеты ниш для демо-показа
const NICHES = {
  banya: {
    name: "Модульные бани",
    subtitle: "Онлайн-калькулятор стоимости модульной бани",
    models: [
      {
        id: "banya-3x4",
        name: "Баня 3×4м",
        basePrice: 185000,
        description: "Компактная баня для дачи",
        productionDays: 5
      },
      {
        id: "banya-4x6",
        name: "Баня 4×6м",
        basePrice: 285000,
        description: "Стандартная баня для семьи",
        productionDays: 7
      },
      {
        id: "banya-6x8",
        name: "Баня 6×8м",
        basePrice: 450000,
        description: "Просторная баня с парной",
        productionDays: 10
      }
    ],
    insulation: [
      {
        id: "standard",
        name: "Стандарт (летний)",
        price: 0,
        description: "Базовое утепление 50 мм, пароизоляция"
      },
      {
        id: "winter",
        name: "Зима (утеплённая)",
        price: 45000,
        description: "Утепление 100мм, пароизоляция"
      }
    ],
    options: [
      {
        id: "pech",
        name: "Печь-каменка",
        price: 35000,
        description: "Металлическая печь с дымоходом"
      },
      {
        id: "fundament",
        name: "Фундамент на сваях",
        price: 25000,
        description: "Буронабивные сваи, обвязка"
      },
      {
        id: "window",
        name: "Панорамное окно",
        price: 18000,
        description: "Двухкамерный стеклопакет"
      },
      {
        id: "delivery",
        name: "Доставка и установка",
        price: 15000,
        description: "В пределах 50 км от МКАД"
      }
    ]
  },
  bytovka: {
    name: "Бытовки и хозблоки",
    subtitle: "Онлайн-калькулятор стоимости бытовки",
    models: [
      {
        id: "bytovka-3x4",
        name: "Бытовка 3×4м",
        basePrice: 95000,
        description: "Инструментальная / для хранения",
        productionDays: 3
      },
      {
        id: "bytovka-3x6",
        name: "Бытовка 3×6м",
        basePrice: 135000,
        description: "Хозблок с разделяющей стеной",
        productionDays: 4
      },
      {
        id: "bytovka-6x3",
        name: "Бытовка 6×3м",
        basePrice: 145000,
        description: "Для строительства бригадой",
        productionDays: 4
      },
      {
        id: "bytovka-6x6",
        name: "Бытовка 6×6м",
        basePrice: 250000,
        description: "Большой хозблок / склад",
        productionDays: 5
      }
    ],
    insulation: [
      {
        id: "standard",
        name: "Без утепления",
        price: 0,
        description: "Обшивка вагонкой внутри"
      },
      {
        id: "insulated",
        name: "С утеплением",
        price: 25000,
        description: "Утепление 50мм, пароизоляция"
      }
    ],
    options: [
      {
        id: "window",
        name: "Окно ПВХ",
        price: 8000,
        description: "Двухкамерный стеклопакет"
      },
      {
        id: "door",
        name: "Усиленная дверь",
        price: 12000,
        description: "Металлическая дверь с замком"
      },
      {
        id: "floor",
        name: "Пол с утеплением",
        price: 15000,
        description: "Двойной пол с утеплителем"
      },
      {
        id: "delivery",
        name: "Доставка и установка",
        price: 12000,
        description: "В пределах 50 км от МКАД"
      }
    ]
  },
  kitchen: {
    name: "Кухни на заказ",
    subtitle: "Онлайн-калькулятор стоимости кухни",
    models: [
      {
        id: "kitchen-linear",
        name: "Линейная кухня (до 2.5м)",
        basePrice: 85000,
        description: "Прямая кухня с мойкой",
        productionDays: 7
      },
      {
        id: "kitchen-corner",
        name: "Угловая кухня (до 3м)",
        basePrice: 125000,
        description: "Угловая конфигурация",
        productionDays: 10
      },
      {
        id: "kitchen-peninsula",
        name: "Кухня с островом (до 4м)",
        basePrice: 185000,
        description: "Просторная кухня с барной стойкой",
        productionDays: 14
      }
    ],
    insulation: [
      {
        id: "mdf",
        name: "МДФ (стандарт)",
        price: 0,
        description: "Фасады из МДФ, плиты ЛДСП"
      },
      {
        id: "wood",
        name: "Массив дерева",
        price: 60000,
        description: "Фасады из натурального дерева"
      }
    ],
    options: [
      {
        id: "countertop-stone",
        name: "Столешница из камня",
        price: 35000,
        description: "Искусственный камень"
      },
      {
        id: "countertop-quartz",
        name: "Кварцевая столешница",
        price: 55000,
        description: "Кварцевый агломерат"
      },
      {
        id: "facades-gloss",
        name: "Глянцевые фасады",
        price: 15000,
        description: "Пленка ПВХ глянец"
      },
      {
        id: "install",
        name: "Монтаж и подключение",
        price: 20000,
        description: "Сборка + подключение сантехники"
      }
    ]
  }
};

// По умолчанию используем нишу бани
const DEFAULT_NICHE = "banya";

// Функция для получения активной конфигурации на основе URL-параметров
function getActiveConfig() {
  const params = new URLSearchParams(window.location.search);
  const nicheParam = params.get('niche');
  const niche = NICHES[nicheParam] || NICHES[DEFAULT_NICHE];
  
  return {
    nicheKey: nicheParam || DEFAULT_NICHE,
    models: niche.models,
    insulation: niche.insulation,
    options: niche.options,
    nicheName: niche.name,
    nicheSubtitle: niche.subtitle
  };
}

const CONFIG = {
  // Информация о компании-демо
  company: {
    defaultName: "Демо-производство \"Смета-Конвейер\"",
    inn: "1234567890",
    address: "г. Москва, ул. Примерная, д. 1",
    phone: "+7 (999) 123-45-67",
    email: "info@smeta-demo.ru"
  },

  // Webhook для отправки заявок (опционально)
  // Если пустой — заявки сохраняются в localStorage
  webhookUrl: "https://script.google.com/macros/s/AKfycby4NKenOyYkeGxgKQDfni8j4luOqGEODeocv5KpHWBy-A_QwX7veQ5p3wrcz7al-jq8gg/exec",

  // API URL для загрузки актуального прайса (опционально)
  // Если заполнен — при загрузке страницы делается GET-запрос для обновления цен
  priceApiUrl: "",

  // Налоговая ставка (0 = без НДС, 0.20 = 20%, 0.22 = 22%)
  taxRate: 0,

  // Примечание по налогам (отображается под итоговой суммой)
  taxNote: "Без НДС (возможна работа с НДС по запросу)",

  // Регионы доставки (для справки)
  regions: [
    { name: "Москва и МО", coefficient: 1 },
    { name: "Санкт-Петербург", coefficient: 1.2 },
    { name: "Центральный ФО", coefficient: 1.1 },
    { name: "Приволжский ФО", coefficient: 1.3 },
    { name: "Урал", coefficient: 1.4 },
    { name: "Сибирь", coefficient: 1.5 }
  ],

  // Настройки документа
  document: {
    validityDays: 30, // Срок действия КП в днях
    paymentTerms: "50% предоплата, 50% при сдаче"
  }
};

// Получаем активную конфигурацию при загрузке
const activeConfig = getActiveConfig();
CONFIG.models = activeConfig.models;
CONFIG.insulation = activeConfig.insulation;
CONFIG.options = activeConfig.options;
CONFIG.currentNiche = activeConfig.nicheKey;
CONFIG.currentNicheName = activeConfig.nicheName;
CONFIG.currentNicheSubtitle = activeConfig.nicheSubtitle;
