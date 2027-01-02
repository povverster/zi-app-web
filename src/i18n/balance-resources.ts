const en = {
  'bl.title': 'Compare with the S&P 500',
  'bl.portfolio': 'Your portfolio',
  'bl.sameMoney': 'Same money in the S&P 500',
  'bl.difference': 'Difference',
  'bl.details': 'How the result is calculated',
  'bl.start': 'Starting balance',
  'bl.deposits': 'Deposits less withdrawals',
  'bl.contributed': 'Total paid in',
  'bl.balance': 'Balance',
  'bl.gain': 'Gain',
  'bl.gainPercent': 'Gain as a share of the total paid in',
  'bl.method':
    'The S&P 500 level does not include dividends, so a real S&P 500 fund would have earned a little more. A deposit between two records is added at an estimated level.',
  'bl.noDeposits':
    'ZiApp does not know your deposits yet, so it counts them as gains.',
  'bl.depositsThrough':
    'Deposits are known through {{date}}. If you made a deposit later, import newer files, otherwise it counts as a gain.',
  'bl.depositsFrom':
    'Your cash statement starts on {{date}}. Earlier deposits are missing and count as gains.',
  'bl.edit': 'Change the record of {{date}}',
  'bl.date': 'Date',
  'bl.balanceUsd': 'Account balance (USD)',
  'bl.level': 'S&P 500 level',
  'bl.unusual':
    'This S&P 500 level is very different from {{level}} on {{date}}. Check it before you save.',
  'bl.save': 'Save record',
  'bl.saved': 'Record saved.',
  'bl.invalid':
    'Enter the balance with up to 2 decimals and an S&P 500 level of at least 500, without commas between thousands.',
  'bl.failed':
    'The change could not be confirmed. Reload the page before you try again.',
  'bl.records': 'Records: {{total}}',
  'bl.delete': 'Delete record',
  'bl.deleteHelp':
    'This deletes the record of {{date}}: {{balance}} USD, S&P 500 {{level}}. It cannot be restored.',
  'bl.deletePhrase': 'delete record',
  'bl.deleted': 'Record deleted.',
  'bl.yourResult': 'Your result',
  'bl.howTo':
    'Enter what your broker shows today. After the second record you will see your result next to the S&P 500.',
  'bl.last': 'Last record: {{date}}, {{balance}} USD.',
  'bl.more':
    'Add one more record later, for example in a month, to see the comparison.',
  'bl.none': 'There are no records yet.',
  'bl.noResult':
    'There is no result for these dates. It needs two balance records: one near the first day and one near the last day.',
  'bl.all': 'All records and details',
  'bl.add': 'Record your balance',
  'bl.help':
    'Account balance: cash, stocks and ETFs together. S&P 500: the index level, such as 6845.50, not the price of an ETF.',
  'bl.taken':
    'This day already has a record. To change it, open “All records and details” and select its date.',
  'bl.indexChange': 'The index itself changed by {{percent}}.',
  'bl.recordsHelp': 'Select a date to change or delete its record.',
  'bl.fromPerformance':
    'There are no real market prices yet. To see your result now, use the portfolio page:',
}
type Texts = Record<keyof typeof en, string>
const uk: Texts = {
  'bl.title': 'Порівняння з S&P 500',
  'bl.portfolio': 'Ваш портфель',
  'bl.sameMoney': 'Ті самі гроші в S&P 500',
  'bl.difference': 'Різниця',
  'bl.details': 'Як розраховано результат',
  'bl.start': 'Початковий баланс',
  'bl.deposits': 'Поповнення мінус виведення',
  'bl.contributed': 'Усього внесено',
  'bl.balance': 'Баланс',
  'bl.gain': 'Приріст',
  'bl.gainPercent': 'Приріст відносно внесеного',
  'bl.method':
    'Рівень S&P 500 не враховує дивідендів, тому справжній фонд на S&P 500 заробив би трохи більше. Поповнення між двома записами додається за приблизним рівнем.',
  'bl.noDeposits':
    'ZiApp ще не знає ваших поповнень, тому рахує їх як приріст.',
  'bl.depositsThrough':
    'Поповнення відомі до {{date}}. Якщо ви поповнювали рахунок пізніше, імпортуйте новіші файли, інакше це рахуватиметься як приріст.',
  'bl.depositsFrom':
    'Рух коштів починається {{date}}. Попередніх поповнень немає, тому вони рахуються як приріст.',
  'bl.edit': 'Змінити запис за {{date}}',
  'bl.date': 'Дата',
  'bl.balanceUsd': 'Баланс рахунку (USD)',
  'bl.level': 'Рівень S&P 500',
  'bl.unusual':
    'Цей рівень S&P 500 дуже відрізняється від {{level}} за {{date}}. Перевірте його перед збереженням.',
  'bl.save': 'Зберегти запис',
  'bl.saved': 'Запис збережено.',
  'bl.invalid':
    'Введіть баланс щонайбільше з 2 знаками після коми та рівень S&P 500 не менше 500.',
  'bl.failed':
    'Не вдалося підтвердити зміну. Оновіть сторінку, перш ніж повторити.',
  'bl.records': 'Записи: {{total}}',
  'bl.delete': 'Видалити запис',
  'bl.deleteHelp':
    'Буде видалено запис за {{date}}: {{balance}} USD, S&P 500 {{level}}. Відновити його не можна.',
  'bl.deletePhrase': 'видалити запис',
  'bl.deleted': 'Запис видалено.',
  'bl.yourResult': 'Ваш результат',
  'bl.howTo':
    'Введіть те, що брокер показує сьогодні. Після другого запису ви побачите свій результат поруч із S&P 500.',
  'bl.last': 'Останній запис: {{date}}, {{balance}} USD.',
  'bl.more':
    'Додайте ще один запис пізніше, наприклад через місяць, щоб побачити порівняння.',
  'bl.none': 'Записів ще немає.',
  'bl.noResult':
    'За ці дати немає результату. Потрібні два записи балансу: один біля першого дня і один біля останнього.',
  'bl.all': 'Усі записи й подробиці',
  'bl.add': 'Запишіть баланс',
  'bl.help':
    'Баланс рахунку: гроші, акції та ETF разом. S&P 500: рівень індексу, наприклад 6845,50, а не ціна ETF.',
  'bl.taken':
    'За цей день уже є запис. Щоб змінити його, відкрийте «Усі записи й подробиці» та виберіть дату.',
  'bl.indexChange': 'Сам індекс змінився на {{percent}}.',
  'bl.recordsHelp': 'Виберіть дату, щоб змінити або видалити запис.',
  'bl.fromPerformance':
    'Справжніх ринкових цін ще немає. Щоб побачити результат зараз, скористайтеся сторінкою портфеля:',
}
const ru: Texts = {
  'bl.title': 'Сравнение с S&P 500',
  'bl.portfolio': 'Ваш портфель',
  'bl.sameMoney': 'Те же деньги в S&P 500',
  'bl.difference': 'Разница',
  'bl.details': 'Как рассчитан результат',
  'bl.start': 'Начальный баланс',
  'bl.deposits': 'Пополнения минус вывод',
  'bl.contributed': 'Всего внесено',
  'bl.balance': 'Баланс',
  'bl.gain': 'Прирост',
  'bl.gainPercent': 'Прирост относительно внесённого',
  'bl.method':
    'Уровень S&P 500 не учитывает дивиденды, поэтому настоящий фонд на S&P 500 заработал бы немного больше. Пополнение между двумя записями добавляется по приблизительному уровню.',
  'bl.noDeposits':
    'ZiApp ещё не знает ваших пополнений, поэтому считает их приростом.',
  'bl.depositsThrough':
    'Пополнения известны по {{date}}. Если вы пополняли счёт позже, импортируйте более новые файлы, иначе это будет считаться приростом.',
  'bl.depositsFrom':
    'Движение средств начинается {{date}}. Более ранних пополнений нет, поэтому они считаются приростом.',
  'bl.edit': 'Изменить запись за {{date}}',
  'bl.date': 'Дата',
  'bl.balanceUsd': 'Баланс счёта (USD)',
  'bl.level': 'Уровень S&P 500',
  'bl.unusual':
    'Этот уровень S&P 500 сильно отличается от {{level}} за {{date}}. Проверьте его перед сохранением.',
  'bl.save': 'Сохранить запись',
  'bl.saved': 'Запись сохранена.',
  'bl.invalid':
    'Введите баланс не более чем с 2 знаками после запятой и уровень S&P 500 не меньше 500.',
  'bl.failed':
    'Не удалось подтвердить изменение. Обновите страницу, прежде чем повторить.',
  'bl.records': 'Записи: {{total}}',
  'bl.delete': 'Удалить запись',
  'bl.deleteHelp':
    'Будет удалена запись за {{date}}: {{balance}} USD, S&P 500 {{level}}. Восстановить её нельзя.',
  'bl.deletePhrase': 'удалить запись',
  'bl.deleted': 'Запись удалена.',
  'bl.yourResult': 'Ваш результат',
  'bl.howTo':
    'Введите то, что брокер показывает сегодня. После второй записи вы увидите свой результат рядом с S&P 500.',
  'bl.last': 'Последняя запись: {{date}}, {{balance}} USD.',
  'bl.more':
    'Добавьте ещё одну запись позже, например через месяц, чтобы увидеть сравнение.',
  'bl.none': 'Записей ещё нет.',
  'bl.noResult':
    'За эти даты нет результата. Нужны две записи баланса: одна около первого дня и одна около последнего.',
  'bl.all': 'Все записи и подробности',
  'bl.add': 'Запишите баланс',
  'bl.help':
    'Баланс счёта: деньги, акции и ETF вместе. S&P 500: уровень индекса, например 6845,50, а не цена ETF.',
  'bl.taken':
    'За этот день уже есть запись. Чтобы изменить её, откройте «Все записи и подробности» и выберите дату.',
  'bl.indexChange': 'Сам индекс изменился на {{percent}}.',
  'bl.recordsHelp': 'Выберите дату, чтобы изменить или удалить запись.',
  'bl.fromPerformance':
    'Настоящих рыночных цен ещё нет. Чтобы увидеть результат сейчас, используйте страницу портфеля:',
}
export const balanceResources = { en, uk, ru }
