const en = {
  'rp.title': 'Annual portfolio reports',
  'rp.year': 'Report year',
  'rp.scope':
    'This draft records FIFO gains and losses for sales in the broker’s calendar year. Tax payable and filing forms are separate.',
  'rp.generate': 'Save a new draft',
  'rp.saving': 'Saving draft…',
  'rp.history': 'Saved drafts',
  'rp.allYears': 'Show drafts from all years',
  'rp.firstPage': 'Return to first page',
  'rp.empty': 'No saved drafts on this page.',
  'rp.draftYear': 'Draft for {{year}}',
  'rp.totals': 'Realized result for the report year',
  'rp.noSales': 'No sales matched in the selected broker year.',
  'rp.download': 'Download {{format}}',
  'rp.csvHelp':
    'When opening the CSV in a spreadsheet, import amount columns as text to keep every digit. JSON includes the full saved inputs.',
  'rp.comparison': 'Changes since this draft',
  'rp.check': 'Compare with current inputs',
  'rp.Current': 'Current inputs match this draft.',
  'rp.InputsChanged':
    'Source inputs have changed. Save a new draft to capture the revisions.',
  'rp.CurrentInputsInvalid':
    'Current inputs could not be compared. The saved figures are still available.',
  'rp.sameVersion': 'This draft uses the current calculation version.',
  'rp.oldVersion': 'This draft uses an earlier calculation version.',
  'rp.snapshot': 'Saved calculation details',
  'rp.more': 'Show more records',
  'rp.calculation': 'Calculation policies and input digest',
  'rp.savedId': 'Draft ID',
  'rp.InvalidInput':
    'Select a supported year or return to the first history page.',
  'rp.UnsupportedCurrency':
    'This report supports USD instruments and portfolios.',
  'rp.InvalidLedger':
    'Review the portfolio’s trade and split history before generating this draft.',
  'rp.UnresolvedRates':
    'Resolve the exchange rates for these trades, then save the draft again.',
  'rp.TooLarge': 'The portfolio exceeds the size supported for this report.',
  'rp.LegacySnapshotUnavailable':
    'This older run has no saved detail. Generate a new draft for this year.',
  'rp.InvalidSnapshot': 'The saved draft failed its integrity check.',
  'rp.missing': 'This report is unavailable.',
  'rp.settings': 'Tax settings',
  'rp.next': 'Yearly tax settings and configured tax reports',
}

const uk: Record<keyof typeof en, string> = {
  'rp.title': 'Річні звіти портфеля',
  'rp.year': 'Звітний рік',
  'rp.scope':
    'Чернетка містить прибутки й збитки за FIFO від продажів за календарний рік брокера. Суми податків і форми декларації готуються окремо.',
  'rp.generate': 'Зберегти нову чернетку',
  'rp.saving': 'Збереження чернетки…',
  'rp.history': 'Збережені чернетки',
  'rp.allYears': 'Показати чернетки за всі роки',
  'rp.firstPage': 'До першої сторінки',
  'rp.empty': 'На цій сторінці немає збережених чернеток.',
  'rp.draftYear': 'Чернетка за {{year}} рік',
  'rp.totals': 'Реалізований результат за звітний рік',
  'rp.noSales': 'За вибраний рік брокера немає зіставлених продажів.',
  'rp.download': 'Завантажити {{format}}',
  'rp.csvHelp':
    'Під час імпорту CSV у таблицю виберіть текстовий формат для сум, щоб зберегти всі цифри. JSON містить усі збережені вхідні дані.',
  'rp.comparison': 'Зміни після збереження',
  'rp.check': 'Порівняти з поточними даними',
  'rp.Current': 'Поточні дані збігаються з чернеткою.',
  'rp.InputsChanged':
    'Вхідні дані змінилися. Збережіть нову чернетку, щоб зафіксувати зміни.',
  'rp.CurrentInputsInvalid':
    'Порівняти поточні дані не вдалося. Збережені суми доступні.',
  'rp.sameVersion': 'Чернетка використовує поточну версію розрахунку.',
  'rp.oldVersion': 'Чернетка використовує попередню версію розрахунку.',
  'rp.snapshot': 'Дані збереженого розрахунку',
  'rp.more': 'Показати більше записів',
  'rp.calculation': 'Правила розрахунку та контрольна сума даних',
  'rp.savedId': 'ID чернетки',
  'rp.InvalidInput':
    'Виберіть доступний рік або поверніться до першої сторінки історії.',
  'rp.UnsupportedCurrency': 'Звіт підтримує інструменти та портфелі в USD.',
  'rp.InvalidLedger':
    'Перед формуванням чернетки перевірте історію угод і сплітів портфеля.',
  'rp.UnresolvedRates':
    'Підтвердьте курси для цих угод і збережіть чернетку ще раз.',
  'rp.TooLarge': 'Дані портфеля перевищують граничний розмір для цього звіту.',
  'rp.LegacySnapshotUnavailable':
    'Для цього попереднього розрахунку немає збережених деталей. Створіть нову чернетку за цей рік.',
  'rp.InvalidSnapshot': 'Збережена чернетка не пройшла перевірку цілісності.',
  'rp.missing': 'Цей звіт недоступний.',
  'rp.settings': 'Податкові ставки',
  'rp.next': 'Річні податкові ставки та звіти за заданими ставками',
}

const ru: Record<keyof typeof en, string> = {
  'rp.title': 'Годовые отчёты портфеля',
  'rp.year': 'Отчётный год',
  'rp.scope':
    'Черновик содержит прибыль и убытки по FIFO от продаж за календарный год брокера. Суммы налогов и формы декларации готовятся отдельно.',
  'rp.generate': 'Сохранить новый черновик',
  'rp.saving': 'Сохранение черновика…',
  'rp.history': 'Сохранённые черновики',
  'rp.allYears': 'Показать черновики за все годы',
  'rp.firstPage': 'На первую страницу',
  'rp.empty': 'На этой странице нет сохранённых черновиков.',
  'rp.draftYear': 'Черновик за {{year}} год',
  'rp.totals': 'Реализованный результат за отчётный год',
  'rp.noSales': 'За выбранный год брокера нет сопоставленных продаж.',
  'rp.download': 'Скачать {{format}}',
  'rp.csvHelp':
    'При импорте CSV в таблицу выберите текстовый формат для сумм, чтобы сохранить все цифры. JSON содержит все сохранённые исходные данные.',
  'rp.comparison': 'Изменения после сохранения',
  'rp.check': 'Сравнить с текущими данными',
  'rp.Current': 'Текущие данные совпадают с черновиком.',
  'rp.InputsChanged':
    'Исходные данные изменились. Сохраните новый черновик, чтобы зафиксировать изменения.',
  'rp.CurrentInputsInvalid':
    'Сравнить текущие данные не удалось. Сохранённые суммы доступны.',
  'rp.sameVersion': 'Черновик использует текущую версию расчёта.',
  'rp.oldVersion': 'Черновик использует прежнюю версию расчёта.',
  'rp.snapshot': 'Данные сохранённого расчёта',
  'rp.more': 'Показать ещё записи',
  'rp.calculation': 'Правила расчёта и контрольная сумма данных',
  'rp.savedId': 'ID черновика',
  'rp.InvalidInput':
    'Выберите доступный год или вернитесь на первую страницу истории.',
  'rp.UnsupportedCurrency': 'Отчёт поддерживает инструменты и портфели в USD.',
  'rp.InvalidLedger':
    'Перед формированием черновика проверьте историю сделок и сплитов портфеля.',
  'rp.UnresolvedRates':
    'Подтвердите курсы для этих сделок и сохраните черновик ещё раз.',
  'rp.TooLarge':
    'Данные портфеля превышают допустимый размер для этого отчёта.',
  'rp.LegacySnapshotUnavailable':
    'Для этого прежнего расчёта нет сохранённых деталей. Создайте новый черновик за этот год.',
  'rp.InvalidSnapshot': 'Сохранённый черновик не прошёл проверку целостности.',
  'rp.missing': 'Этот отчёт недоступен.',
  'rp.settings': 'Налоговые ставки',
  'rp.next': 'Годовые налоговые ставки и отчёты по заданным ставкам',
}
export const reportResources = { en, uk, ru }
