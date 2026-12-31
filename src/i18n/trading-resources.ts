const en = {
  'tr.loading': 'Loading records…',
  'tr.new': 'Record a trade',
  'tr.back': 'All trades',
  'tr.detail': 'Trade details',
  'tr.audit': 'Correction history',
  'tr.include': 'Include superseded trades',
  'tr.empty': 'No trades on this page.',
  'tr.noCorrections': 'No corrections on this page.',
  'tr.instrument': 'Instrument',
  'tr.change': 'Change instrument',
  'tr.searchLabel': 'Symbol, exchange or name',
  'tr.search': 'Search',
  'tr.noInstruments':
    'No matching instruments. An administrator can add one to the catalog.',
  'tr.addInstrument': 'Add catalog instrument',
  'tr.saveInstrument': 'Save and select instrument',
  'tr.symbol': 'Symbol',
  'tr.exchange': 'Exchange code',
  'tr.instrumentName': 'Instrument name',
  'tr.type': 'Instrument type',
  'tr.Stock': 'Stock',
  'tr.isin': 'ISIN (optional)',
  'tr.chooseExchange': 'Choose an exchange',
  'tr.chooseType': 'Choose a type',
  'tr.symbolHelp':
    'Use Latin letters and digits. A dot or hyphen can separate them, as in ABC.B.',
  'tr.nameHelp':
    'Use Latin letters, digits and common punctuation. Other alphabets are not accepted.',
  'tr.isinHelp':
    'Check the ISIN. It has 2 letters, then 9 letters or digits, and its last digit must match the others.',
  'tr.editAsset': 'Edit asset',
  'tr.editAssetHelp':
    'The change applies to everyone, including trades already recorded. Saved reports keep the earlier details.',
  'tr.saveAsset': 'Save asset',
  'tr.assetInvalid':
    'Check the symbol, name, exchange, type and ISIN. Nothing was saved.',
  'tr.assetDuplicate':
    'Another asset already has this symbol or ISIN. Nothing was saved.',
  'tr.assetFailed':
    'The request could not be confirmed. Check the asset before trying again.',
  'tr.execution': 'Execution details',
  'tr.side': 'Trade side',
  'tr.Buy': 'Buy',
  'tr.Sell': 'Sell',
  'tr.brokerTime': 'Broker timestamp',
  'tr.brokerHelp':
    'Copy the broker’s date and time with seconds and its UTC offset or Z. The exchange rate uses that calendar date.',
  'tr.legacyTime':
    'Enter the timestamp from your broker record. Stored UTC time for reference:',
  'tr.storedUtc': 'Stored execution time (UTC)',
  'tr.quantity': 'Quantity',
  'tr.price': 'Unit price (USD)',
  'tr.fee': 'Fee (USD)',
  'tr.brokerId': 'Broker transaction ID (optional)',
  'tr.saveTrade': 'Save trade',
  'tr.correct': 'Correct trade',
  'tr.reason': 'Reason for correction',
  'tr.saveCorrection': 'Save correction',
  'tr.superseded': 'Superseded',
  'tr.original': 'Original trade',
  'tr.replacement': 'Replacement trade',
  'tr.rate': 'USD to UAH exchange rate',
  'tr.Pending': 'Rate pending',
  'tr.LinkedUnverified': 'Linked rate · unverified',
  'tr.Resolved': 'Rate resolved',
  'tr.resolve': 'Resolve rate for broker date',
  'tr.selectedDate': 'Selected broker date',
  'tr.effectiveDate': 'Rate effective date',
  'tr.calculated': 'Rate calculation date',
  'tr.policy': 'Date selection policy',
  'tr.resolvedAt': 'Rate linked at (UTC)',
  'tr.actor': 'Account ID',
  'tr.source': 'Rate source',
  'tr.retrieved': 'Retrieved at (UTC)',
  'tr.hash': 'Source response SHA-256',
  'tr.sourceLink': 'NBU source record',
  'tr.attribution': 'National Bank of Ukraine open data',
  'tr.choose': 'Select an instrument first.',
  'tr.timestampError':
    'Enter the broker timestamp with seconds and an explicit offset, for example 2025-12-31T23:45:00-05:00.',
  'tr.amountError':
    'Use a decimal point, up to 16 whole digits and 12 decimal places. Quantity and price must be positive. Fees may be zero.',
  'tr.reasonRequired': 'Enter a reason for the correction.',
  'tr.invalid':
    'Check the values and ensure the broker date is valid and in the past.',
  'tr.duplicate': 'This instrument or broker transaction ID already exists.',
  'tr.archived': 'This portfolio is archived. Restore it to make changes.',
  'tr.oversold':
    'This sale would exceed the units held at that time. Check the quantity and earlier trades.',
  'tr.corrected':
    'This trade has been replaced. Open the current trade from correction history.',
  'tr.rateMissing':
    'NBU has no USD rate for this exact date. The rate remains pending.',
  'tr.locked':
    'This historical rate link is preserved. Use a trade correction to replace it.',
  'tr.rateDate':
    'Check the broker timestamp before resolving the exchange rate.',
  'tr.rateConflict': 'The rate or trade has changed. Reload its details.',
  'tr.upstream': 'The NBU rate could not be verified. Try again later.',
  'tr.missing': 'This record is unavailable.',
  'tr.failed':
    'The request could not be confirmed. Check the history before submitting again.',
  'tr.holdings': 'Holdings and splits',
  'tr.holdingsBody': 'Review open lots, realized results and corporate splits',
}
const uk: Record<keyof typeof en, string> = {
  'tr.loading': 'Завантаження записів…',
  'tr.new': 'Додати угоду',
  'tr.back': 'Усі угоди',
  'tr.detail': 'Деталі угоди',
  'tr.audit': 'Історія виправлень',
  'tr.include': 'Показати замінені угоди',
  'tr.empty': 'На цій сторінці немає угод.',
  'tr.noCorrections': 'На цій сторінці немає виправлень.',
  'tr.instrument': 'Інструмент',
  'tr.change': 'Змінити інструмент',
  'tr.searchLabel': 'Тикер, біржа або назва',
  'tr.search': 'Знайти',
  'tr.noInstruments':
    'Інструментів не знайдено. Адміністратор може додати інструмент до каталогу.',
  'tr.addInstrument': 'Додати інструмент до каталогу',
  'tr.saveInstrument': 'Зберегти й вибрати інструмент',
  'tr.symbol': 'Тикер',
  'tr.exchange': 'Код біржі',
  'tr.instrumentName': 'Назва інструмента',
  'tr.type': 'Тип інструмента',
  'tr.Stock': 'Акція',
  'tr.isin': 'ISIN (необов’язково)',
  'tr.chooseExchange': 'Виберіть біржу',
  'tr.chooseType': 'Виберіть тип',
  'tr.symbolHelp':
    'Використовуйте латинські літери та цифри. Між ними може бути крапка або дефіс, наприклад ABC.B.',
  'tr.nameHelp':
    'Використовуйте латинські літери, цифри та звичайні розділові знаки. Інші алфавіти не підтримуються.',
  'tr.isinHelp':
    'Перевірте ISIN. У ньому 2 літери, потім 9 літер або цифр, а остання цифра має відповідати решті.',
  'tr.editAsset': 'Змінити актив',
  'tr.editAssetHelp':
    'Зміни побачать усі, зокрема в уже записаних угодах. У збережених звітах залишаться попередні дані.',
  'tr.saveAsset': 'Зберегти актив',
  'tr.assetInvalid':
    'Перевірте тикер, назву, біржу, тип та ISIN. Нічого не збережено.',
  'tr.assetDuplicate':
    'Інший актив уже має такий тикер або ISIN. Нічого не збережено.',
  'tr.assetFailed':
    'Не вдалося підтвердити запит. Перевірте актив, перш ніж повторити.',
  'tr.execution': 'Виконання угоди',
  'tr.side': 'Тип угоди',
  'tr.Buy': 'Купівля',
  'tr.Sell': 'Продаж',
  'tr.brokerTime': 'Дата й час у брокера',
  'tr.brokerHelp':
    'Скопіюйте час брокера із секундами та зміщенням від UTC або Z. Курс визначається за цією календарною датою.',
  'tr.legacyTime':
    'Введіть час зі звіту брокера. Збережений час UTC для довідки:',
  'tr.storedUtc': 'Збережений час виконання (UTC)',
  'tr.quantity': 'Кількість',
  'tr.price': 'Ціна за одиницю (USD)',
  'tr.fee': 'Комісія (USD)',
  'tr.brokerId': 'Номер операції у брокера (необов’язково)',
  'tr.saveTrade': 'Зберегти угоду',
  'tr.correct': 'Виправити угоду',
  'tr.reason': 'Причина виправлення',
  'tr.saveCorrection': 'Зберегти виправлення',
  'tr.superseded': 'Замінено',
  'tr.original': 'Початкова угода',
  'tr.replacement': 'Угода на заміну',
  'tr.rate': 'Курс долара до гривні',
  'tr.Pending': 'Курс очікується',
  'tr.LinkedUnverified': 'Курс прив’язано · не перевірено',
  'tr.Resolved': 'Курс підтверджено',
  'tr.resolve': 'Отримати курс на дату брокера',
  'tr.selectedDate': 'Вибрана дата брокера',
  'tr.effectiveDate': 'Дата дії курсу',
  'tr.calculated': 'Дата розрахунку курсу',
  'tr.policy': 'Правило вибору дати',
  'tr.resolvedAt': 'Час прив’язки курсу (UTC)',
  'tr.actor': 'Ідентифікатор облікового запису',
  'tr.source': 'Джерело курсу',
  'tr.retrieved': 'Час отримання (UTC)',
  'tr.hash': 'SHA-256 відповіді джерела',
  'tr.sourceLink': 'Вихідні дані НБУ',
  'tr.attribution': 'Відкриті дані Національного банку України',
  'tr.choose': 'Спочатку виберіть інструмент.',
  'tr.timestampError':
    'Введіть час брокера із секундами та зміщенням, наприклад 2025-12-31T23:45:00-05:00.',
  'tr.amountError':
    'Використовуйте кому або крапку, до 16 цифр перед нею та 12 після. Кількість і ціна мають бути додатними. Комісія може бути нульовою.',
  'tr.reasonRequired': 'Введіть причину виправлення.',
  'tr.invalid':
    'Перевірте значення та переконайтеся, що дата брокера коректна й не є майбутньою.',
  'tr.duplicate': 'Такий інструмент або номер операції брокера вже існує.',
  'tr.archived': 'Портфель в архіві. Відновіть його, щоб вносити зміни.',
  'tr.oversold':
    'Продаж перевищує кількість наявних на той момент одиниць. Перевірте кількість і попередні угоди.',
  'tr.corrected': 'Угоду замінено. Відкрийте чинну угоду в історії виправлень.',
  'tr.rateMissing':
    'НБУ не надав курс USD саме на цю дату. Курс залишається в очікуванні.',
  'tr.locked': 'Історичну прив’язку курсу збережено. Для зміни виправте угоду.',
  'tr.rateDate': 'Перевірте час брокера перед отриманням курсу.',
  'tr.rateConflict': 'Курс або угоду змінено. Оновіть деталі.',
  'tr.upstream': 'Не вдалося перевірити курс НБУ. Спробуйте пізніше.',
  'tr.missing': 'Запис недоступний.',
  'tr.failed':
    'Не вдалося підтвердити запит. Перевірте історію перед повторним надсиланням.',
  'tr.holdings': 'Позиції та спліти',
  'tr.holdingsBody':
    'Перегляд відкритих лотів, реалізованих результатів і сплітів',
}
const ru: Record<keyof typeof en, string> = {
  'tr.loading': 'Загрузка записей…',
  'tr.new': 'Добавить сделку',
  'tr.back': 'Все сделки',
  'tr.detail': 'Данные сделки',
  'tr.audit': 'История исправлений',
  'tr.include': 'Показать заменённые сделки',
  'tr.empty': 'На этой странице нет сделок.',
  'tr.noCorrections': 'На этой странице нет исправлений.',
  'tr.instrument': 'Инструмент',
  'tr.change': 'Сменить инструмент',
  'tr.searchLabel': 'Тикер, биржа или название',
  'tr.search': 'Найти',
  'tr.noInstruments':
    'Инструменты не найдены. Администратор может добавить инструмент в каталог.',
  'tr.addInstrument': 'Добавить инструмент в каталог',
  'tr.saveInstrument': 'Сохранить и выбрать инструмент',
  'tr.symbol': 'Тикер',
  'tr.exchange': 'Код биржи',
  'tr.instrumentName': 'Название инструмента',
  'tr.type': 'Тип инструмента',
  'tr.Stock': 'Акция',
  'tr.isin': 'ISIN (необязательно)',
  'tr.chooseExchange': 'Выберите биржу',
  'tr.chooseType': 'Выберите тип',
  'tr.symbolHelp':
    'Используйте латинские буквы и цифры. Между ними может быть точка или дефис, например ABC.B.',
  'tr.nameHelp':
    'Используйте латинские буквы, цифры и обычные знаки препинания. Другие алфавиты не поддерживаются.',
  'tr.isinHelp':
    'Проверьте ISIN. В нём 2 буквы, затем 9 букв или цифр, а последняя цифра должна соответствовать остальным.',
  'tr.editAsset': 'Изменить актив',
  'tr.editAssetHelp':
    'Изменения увидят все, в том числе в уже записанных сделках. В сохранённых отчётах останутся прежние данные.',
  'tr.saveAsset': 'Сохранить актив',
  'tr.assetInvalid':
    'Проверьте тикер, название, биржу, тип и ISIN. Ничего не сохранено.',
  'tr.assetDuplicate':
    'У другого актива уже есть такой тикер или ISIN. Ничего не сохранено.',
  'tr.assetFailed':
    'Не удалось подтвердить запрос. Проверьте актив, прежде чем повторить.',
  'tr.execution': 'Исполнение сделки',
  'tr.side': 'Тип сделки',
  'tr.Buy': 'Покупка',
  'tr.Sell': 'Продажа',
  'tr.brokerTime': 'Дата и время у брокера',
  'tr.brokerHelp':
    'Скопируйте время брокера с секундами и смещением от UTC или Z. Курс определяется по этой календарной дате.',
  'tr.legacyTime':
    'Введите время из отчёта брокера. Сохранённое время UTC для справки:',
  'tr.storedUtc': 'Сохранённое время исполнения (UTC)',
  'tr.quantity': 'Количество',
  'tr.price': 'Цена за единицу (USD)',
  'tr.fee': 'Комиссия (USD)',
  'tr.brokerId': 'Номер операции у брокера (необязательно)',
  'tr.saveTrade': 'Сохранить сделку',
  'tr.correct': 'Исправить сделку',
  'tr.reason': 'Причина исправления',
  'tr.saveCorrection': 'Сохранить исправление',
  'tr.superseded': 'Заменена',
  'tr.original': 'Исходная сделка',
  'tr.replacement': 'Заменяющая сделка',
  'tr.rate': 'Курс доллара к гривне',
  'tr.Pending': 'Курс ожидается',
  'tr.LinkedUnverified': 'Курс привязан · не проверен',
  'tr.Resolved': 'Курс подтверждён',
  'tr.resolve': 'Получить курс на дату брокера',
  'tr.selectedDate': 'Выбранная дата брокера',
  'tr.effectiveDate': 'Дата действия курса',
  'tr.calculated': 'Дата расчёта курса',
  'tr.policy': 'Правило выбора даты',
  'tr.resolvedAt': 'Время привязки курса (UTC)',
  'tr.actor': 'Идентификатор учётной записи',
  'tr.source': 'Источник курса',
  'tr.retrieved': 'Время получения (UTC)',
  'tr.hash': 'SHA-256 ответа источника',
  'tr.sourceLink': 'Исходные данные НБУ',
  'tr.attribution': 'Открытые данные Национального банка Украины',
  'tr.choose': 'Сначала выберите инструмент.',
  'tr.timestampError':
    'Введите время брокера с секундами и смещением, например 2025-12-31T23:45:00-05:00.',
  'tr.amountError':
    'Используйте запятую или точку, до 16 цифр перед ней и 12 после. Количество и цена должны быть положительными. Комиссия может быть нулевой.',
  'tr.reasonRequired': 'Введите причину исправления.',
  'tr.invalid':
    'Проверьте значения и убедитесь, что дата брокера корректна и не относится к будущему.',
  'tr.duplicate': 'Такой инструмент или номер операции брокера уже существует.',
  'tr.archived':
    'Портфель в архиве. Восстановите его, чтобы вносить изменения.',
  'tr.oversold':
    'Продажа превышает количество единиц на тот момент. Проверьте количество и предыдущие сделки.',
  'tr.corrected':
    'Сделка заменена. Откройте действующую сделку в истории исправлений.',
  'tr.rateMissing':
    'НБУ не предоставил курс USD именно на эту дату. Курс остаётся в ожидании.',
  'tr.locked':
    'Историческая привязка курса сохранена. Для изменения исправьте сделку.',
  'tr.rateDate': 'Проверьте время брокера перед получением курса.',
  'tr.rateConflict': 'Курс или сделка изменились. Обновите данные.',
  'tr.upstream': 'Не удалось проверить курс НБУ. Попробуйте позже.',
  'tr.missing': 'Запись недоступна.',
  'tr.failed':
    'Не удалось подтвердить запрос. Проверьте историю перед повторной отправкой.',
  'tr.holdings': 'Позиции и сплиты',
  'tr.holdingsBody':
    'Просмотр открытых лотов, реализованных результатов и сплитов',
}
export const tradingResources = { en, uk, ru }
