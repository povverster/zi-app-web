const en = {
  'bl.title': 'Compare with the S&P 500',
  'bl.intro':
    'Record your account balance and the S&P 500 level from time to time, for example once a month. ZiApp shows how much you would have if the same money had followed the S&P 500.',
  'bl.result': 'Result from {{from}} to {{to}}',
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
  'bl.indexChange': 'The index itself changed by {{percent}}%.',
  'bl.method':
    'The S&P 500 level does not include dividends, so a real S&P 500 fund would have earned a little more. A deposit between two records is added at an estimated level.',
  'bl.noDeposits':
    'ZiApp does not know your deposits yet, so it counts them as gains.',
  'bl.depositsThrough':
    'Deposits are known through {{date}}. If you made a deposit later, import newer files, otherwise it counts as a gain.',
  'bl.depositsFrom':
    'Your cash statement starts on {{date}}. Earlier deposits are missing and count as gains.',
  'bl.more': 'Add one more record to see the comparison.',
  'bl.add': 'Add a record',
  'bl.edit': 'Change the record of {{date}}',
  'bl.date': 'Date',
  'bl.balanceUsd': 'Account balance (USD)',
  'bl.level': 'S&P 500 level',
  'bl.help':
    'Enter the value of the whole account: cash, stocks and ETFs together. For the S&P 500, enter the index level, such as 6845.50, not the price of an ETF. Your deposits come from the cash statement.',
  'bl.unusual':
    'This S&P 500 level is very different from {{level}} on {{date}}. Check it before you save.',
  'bl.save': 'Save record',
  'bl.saved': 'Record saved.',
  'bl.invalid':
    'Enter the balance with up to 2 decimals and an S&P 500 level of at least 500, without commas between thousands.',
  'bl.taken':
    'This day already has a record. To change it, select its date in the list.',
  'bl.failed':
    'The change could not be confirmed. Reload the page before you try again.',
  'bl.records': 'Records: {{total}}',
  'bl.recordsHelp': 'Select a date to change or delete its record.',
  'bl.delete': 'Delete record',
  'bl.deleteHelp':
    'This deletes the record of {{date}}: {{balance}} USD, S&P 500 {{level}}. It cannot be restored.',
  'bl.deletePhrase': 'delete record',
  'bl.deleted': 'Record deleted.',
  'bl.fromPerformance':
    'There are no real market prices yet. To compare your result now, record your balance by hand:',
}
type Texts = Record<keyof typeof en, string>
const uk: Texts = {
  'bl.title': 'Порівняння з S&P 500',
  'bl.intro':
    'Час від часу, наприклад раз на місяць, записуйте баланс рахунку та рівень S&P 500. ZiApp покаже, скільки ви мали б, якби ті самі гроші рухалися разом із S&P 500.',
  'bl.result': 'Результат з {{from}} до {{to}}',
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
  'bl.indexChange': 'Сам індекс змінився на {{percent}}%.',
  'bl.method':
    'Рівень S&P 500 не враховує дивідендів, тому справжній фонд на S&P 500 заробив би трохи більше. Поповнення між двома записами додається за приблизним рівнем.',
  'bl.noDeposits':
    'ZiApp ще не знає ваших поповнень, тому рахує їх як приріст.',
  'bl.depositsThrough':
    'Поповнення відомі до {{date}}. Якщо ви поповнювали рахунок пізніше, імпортуйте новіші файли, інакше це рахуватиметься як приріст.',
  'bl.depositsFrom':
    'Рух коштів починається {{date}}. Попередніх поповнень немає, тому вони рахуються як приріст.',
  'bl.more': 'Додайте ще один запис, щоб побачити порівняння.',
  'bl.add': 'Додати запис',
  'bl.edit': 'Змінити запис за {{date}}',
  'bl.date': 'Дата',
  'bl.balanceUsd': 'Баланс рахунку (USD)',
  'bl.level': 'Рівень S&P 500',
  'bl.help':
    'Введіть вартість усього рахунку: гроші, акції та ETF разом. Для S&P 500 введіть рівень індексу, наприклад 6845,50, а не ціну ETF. Поповнення беруться з руху коштів.',
  'bl.unusual':
    'Цей рівень S&P 500 дуже відрізняється від {{level}} за {{date}}. Перевірте його перед збереженням.',
  'bl.save': 'Зберегти запис',
  'bl.saved': 'Запис збережено.',
  'bl.invalid':
    'Введіть баланс щонайбільше з 2 знаками після коми та рівень S&P 500 не менше 500.',
  'bl.taken':
    'За цей день уже є запис. Щоб змінити його, виберіть дату у списку.',
  'bl.failed':
    'Не вдалося підтвердити зміну. Оновіть сторінку, перш ніж повторити.',
  'bl.records': 'Записи: {{total}}',
  'bl.recordsHelp': 'Виберіть дату, щоб змінити або видалити запис.',
  'bl.delete': 'Видалити запис',
  'bl.deleteHelp':
    'Буде видалено запис за {{date}}: {{balance}} USD, S&P 500 {{level}}. Відновити його не можна.',
  'bl.deletePhrase': 'видалити запис',
  'bl.deleted': 'Запис видалено.',
  'bl.fromPerformance':
    'Справжніх ринкових цін ще немає. Щоб порівняти результат зараз, записуйте баланс вручну:',
}
const ru: Texts = {
  'bl.title': 'Сравнение с S&P 500',
  'bl.intro':
    'Время от времени, например раз в месяц, записывайте баланс счёта и уровень S&P 500. ZiApp покажет, сколько у вас было бы, если бы те же деньги двигались вместе с S&P 500.',
  'bl.result': 'Результат с {{from}} по {{to}}',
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
  'bl.indexChange': 'Сам индекс изменился на {{percent}}%.',
  'bl.method':
    'Уровень S&P 500 не учитывает дивиденды, поэтому настоящий фонд на S&P 500 заработал бы немного больше. Пополнение между двумя записями добавляется по приблизительному уровню.',
  'bl.noDeposits':
    'ZiApp ещё не знает ваших пополнений, поэтому считает их приростом.',
  'bl.depositsThrough':
    'Пополнения известны по {{date}}. Если вы пополняли счёт позже, импортируйте более новые файлы, иначе это будет считаться приростом.',
  'bl.depositsFrom':
    'Движение средств начинается {{date}}. Более ранних пополнений нет, поэтому они считаются приростом.',
  'bl.more': 'Добавьте ещё одну запись, чтобы увидеть сравнение.',
  'bl.add': 'Добавить запись',
  'bl.edit': 'Изменить запись за {{date}}',
  'bl.date': 'Дата',
  'bl.balanceUsd': 'Баланс счёта (USD)',
  'bl.level': 'Уровень S&P 500',
  'bl.help':
    'Введите стоимость всего счёта: деньги, акции и ETF вместе. Для S&P 500 введите уровень индекса, например 6845,50, а не цену ETF. Пополнения берутся из движения средств.',
  'bl.unusual':
    'Этот уровень S&P 500 сильно отличается от {{level}} за {{date}}. Проверьте его перед сохранением.',
  'bl.save': 'Сохранить запись',
  'bl.saved': 'Запись сохранена.',
  'bl.invalid':
    'Введите баланс не более чем с 2 знаками после запятой и уровень S&P 500 не меньше 500.',
  'bl.taken':
    'За этот день уже есть запись. Чтобы изменить её, выберите дату в списке.',
  'bl.failed':
    'Не удалось подтвердить изменение. Обновите страницу, прежде чем повторить.',
  'bl.records': 'Записи: {{total}}',
  'bl.recordsHelp': 'Выберите дату, чтобы изменить или удалить запись.',
  'bl.delete': 'Удалить запись',
  'bl.deleteHelp':
    'Будет удалена запись за {{date}}: {{balance}} USD, S&P 500 {{level}}. Восстановить её нельзя.',
  'bl.deletePhrase': 'удалить запись',
  'bl.deleted': 'Запись удалена.',
  'bl.fromPerformance':
    'Настоящих рыночных цен ещё нет. Чтобы сравнить результат сейчас, записывайте баланс вручную:',
}
export const balanceResources = { en, uk, ru }
