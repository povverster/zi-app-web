const en = {
  'perf.statement': 'Cash statement',
  'perf.revision': 'Revision {{n}}',
  'perf.timeHelp':
    'Enter dates and times as your broker shows them and choose their time zone. After saving, the opening balance and the confirmed periods show Kyiv time.',
  'perf.openingAt': 'Opening balance as of',
  'perf.opening': 'Opening cash (USD)',
  'perf.movements': 'Cash movements',
  'perf.movementsHelp':
    'Enter positive amounts after the opening balance. Use dividends actually credited after withholding. Trades and trading fees are included automatically.',
  'perf.entry': 'Movement {{n}}',
  'perf.kind': 'Type',
  'perf.amount': 'Amount (USD)',
  'perf.Deposit': 'Deposit',
  'perf.Withdrawal': 'Withdrawal',
  'perf.NetDividend': 'Net dividend',
  'perf.Fee': 'Broker fee',
  'perf.imported': 'Imported from Freedom24: {{total}}',
  'perf.importedHelp':
    'These records come from your broker, so you cannot edit them here. A removed record returns with the next import.',
  'perf.removeImported': 'Remove all imported records',
  'perf.instrument': 'Link security (optional)',
  'perf.unlink': 'Unlink security',
  'perf.add': 'Add movement',
  'perf.remove': 'Remove',
  'perf.coverage': 'Confirm completeness',
  'perf.coverageHelp':
    'Confirm through the last instant you checked, even if there were no entries. Leave unverified periods blank.',
  'perf.flowsConfirmedThrough': 'Deposits and withdrawals through',
  'perf.dividendsConfirmedThrough': 'Dividends through',
  'perf.save': 'Save statement',
  'perf.saved': 'Cash statement saved.',
  'perf.invalid':
    'Check the amounts, dates and times. Movements must follow the opening balance. Use up to 12 decimal places and no future dates.',
  'perf.conflict':
    'The statement changed or the portfolio was archived. Review the saved version and copy any edits you need before reloading.',
  'perf.review': 'Review saved version',
  'perf.reload': 'Discard edits and reload',
}
const uk: Record<keyof typeof en, string> = {
  'perf.statement': 'Рух коштів',
  'perf.revision': 'Версія {{n}}',
  'perf.timeHelp':
    'Введіть дату й час так, як їх показує брокер, і виберіть часовий пояс. Після збереження час початкового залишку та підтверджених періодів показується за Києвом.',
  'perf.openingAt': 'Початковий залишок станом на',
  'perf.opening': 'Початковий залишок (USD)',
  'perf.movements': 'Операції з коштами',
  'perf.movementsHelp':
    'Додавайте додатні суми після початкового залишку. Для дивідендів укажіть суму після утримань. Угоди та комісії враховуються автоматично.',
  'perf.entry': 'Операція {{n}}',
  'perf.kind': 'Тип',
  'perf.amount': 'Сума (USD)',
  'perf.Deposit': 'Поповнення',
  'perf.Withdrawal': 'Виведення',
  'perf.NetDividend': 'Чисті дивіденди',
  'perf.Fee': 'Комісія брокера',
  'perf.imported': 'Імпортовано з Freedom24: {{total}}',
  'perf.importedHelp':
    'Це дані брокера, тому змінити їх тут не можна. Вилучений запис повернеться після наступного імпорту.',
  'perf.removeImported': 'Вилучити всі імпортовані записи',
  'perf.instrument': 'Прив’язати цінний папір (необов’язково)',
  'perf.unlink': 'Відв’язати цінний папір',
  'perf.add': 'Додати операцію',
  'perf.remove': 'Вилучити',
  'perf.coverage': 'Підтвердження повноти даних',
  'perf.coverageHelp':
    'Підтвердьте дані до останнього перевіреного моменту, навіть якщо операцій не було. Для неперевірених періодів залиште поля порожніми.',
  'perf.flowsConfirmedThrough': 'Поповнення й виведення до',
  'perf.dividendsConfirmedThrough': 'Дивіденди до',
  'perf.save': 'Зберегти дані',
  'perf.saved': 'Дані про рух коштів збережено.',
  'perf.invalid':
    'Перевірте суми, дати й час. Операції мають бути після початкового залишку. До 12 знаків після коми, без майбутніх дат.',
  'perf.conflict':
    'Дані змінилися або портфель архівовано. Перегляньте збережену версію й скопіюйте потрібні зміни перед оновленням.',
  'perf.review': 'Переглянути збережену версію',
  'perf.reload': 'Скасувати зміни й оновити',
}
const ru: Record<keyof typeof en, string> = {
  'perf.statement': 'Движение средств',
  'perf.revision': 'Версия {{n}}',
  'perf.timeHelp':
    'Введите дату и время так, как их показывает брокер, и выберите часовой пояс. После сохранения время начального остатка и подтверждённых периодов показывается по Киеву.',
  'perf.openingAt': 'Начальный остаток на',
  'perf.opening': 'Начальный остаток (USD)',
  'perf.movements': 'Денежные операции',
  'perf.movementsHelp':
    'Вводите положительные суммы после начального остатка. Для дивидендов укажите сумму после удержаний. Сделки и комиссии учитываются автоматически.',
  'perf.entry': 'Операция {{n}}',
  'perf.kind': 'Тип',
  'perf.amount': 'Сумма (USD)',
  'perf.Deposit': 'Пополнение',
  'perf.Withdrawal': 'Вывод',
  'perf.NetDividend': 'Чистые дивиденды',
  'perf.Fee': 'Комиссия брокера',
  'perf.imported': 'Импортировано из Freedom24: {{total}}',
  'perf.importedHelp':
    'Это данные брокера, поэтому изменить их здесь нельзя. Удалённая запись вернётся после следующего импорта.',
  'perf.removeImported': 'Удалить все импортированные записи',
  'perf.instrument': 'Привязать ценную бумагу (необязательно)',
  'perf.unlink': 'Отвязать ценную бумагу',
  'perf.add': 'Добавить операцию',
  'perf.remove': 'Удалить',
  'perf.coverage': 'Подтверждение полноты данных',
  'perf.coverageHelp':
    'Подтвердите данные до последнего проверенного момента, даже если операций не было. Для непроверенных периодов оставьте поля пустыми.',
  'perf.flowsConfirmedThrough': 'Пополнения и выводы до',
  'perf.dividendsConfirmedThrough': 'Дивиденды до',
  'perf.save': 'Сохранить данные',
  'perf.saved': 'Данные о движении средств сохранены.',
  'perf.invalid':
    'Проверьте суммы, даты и время. Операции должны быть после начального остатка. До 12 знаков после запятой, без будущих дат.',
  'perf.conflict':
    'Данные изменились или портфель в архиве. Просмотрите сохранённую версию и скопируйте нужные изменения перед обновлением.',
  'perf.review': 'Просмотреть сохранённую версию',
  'perf.reload': 'Отменить изменения и обновить',
}
export const performanceResources = { en, uk, ru }
