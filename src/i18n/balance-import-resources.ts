// Temporary, see pages/balance-import.tsx.
const en = {
  'bi.title': 'Import old records from Excel',
  'bi.intro':
    'Choose the workbook where you kept your balances. It needs the columns Date, Balance and S&P500. Other columns are ignored, because deposits come from Freedom24. If a day has several rows, the last one is used.',
  'bi.file': 'Excel file (.xlsx)',
  'bi.unreadable':
    'This file cannot be read. Choose an .xlsx file with the columns Date, Balance and S&P500 in the first row of the first sheet.',
  'bi.badRow':
    'Row {{row}} has no valid date, balance or S&P 500 level. Correct it in Excel and choose the file again.',
  'bi.found': 'New records: {{fresh}}. Already in ZiApp: {{known}}.',
  'bi.known': 'Already in ZiApp, will not change',
  'bi.add': 'Add records: {{total}}',
  'bi.adding': 'Added {{done}} of {{total}}…',
  'bi.done': 'Records added: {{total}}.',
  'bi.stopped':
    'Records added before the problem: {{total}}. Select the button again to continue.',
}
type Texts = Record<keyof typeof en, string>
const uk: Texts = {
  'bi.title': 'Імпортувати старі записи з Excel',
  'bi.intro':
    'Виберіть файл, у якому ви вели баланс. Потрібні колонки Date, Balance і S&P500. Інші колонки не використовуються, бо поповнення беруться з Freedom24. Якщо за день є кілька рядків, береться останній.',
  'bi.file': 'Файл Excel (.xlsx)',
  'bi.unreadable':
    'Не вдалося прочитати файл. Виберіть файл .xlsx із колонками Date, Balance і S&P500 у першому рядку першого аркуша.',
  'bi.badRow':
    'У рядку {{row}} немає правильної дати, балансу або рівня S&P 500. Виправте його в Excel і виберіть файл ще раз.',
  'bi.found': 'Нові записи: {{fresh}}. Уже в ZiApp: {{known}}.',
  'bi.known': 'Уже в ZiApp, не зміниться',
  'bi.add': 'Додати записи: {{total}}',
  'bi.adding': 'Додано {{done}} з {{total}}…',
  'bi.done': 'Додано записів: {{total}}.',
  'bi.stopped':
    'Записів додано до помилки: {{total}}. Натисніть кнопку ще раз, щоб продовжити.',
}
const ru: Texts = {
  'bi.title': 'Импортировать старые записи из Excel',
  'bi.intro':
    'Выберите файл, в котором вы вели баланс. Нужны колонки Date, Balance и S&P500. Другие колонки не используются, потому что пополнения берутся из Freedom24. Если за день есть несколько строк, берётся последняя.',
  'bi.file': 'Файл Excel (.xlsx)',
  'bi.unreadable':
    'Не удалось прочитать файл. Выберите файл .xlsx с колонками Date, Balance и S&P500 в первой строке первого листа.',
  'bi.badRow':
    'В строке {{row}} нет правильной даты, баланса или уровня S&P 500. Исправьте её в Excel и выберите файл ещё раз.',
  'bi.found': 'Новые записи: {{fresh}}. Уже в ZiApp: {{known}}.',
  'bi.known': 'Уже в ZiApp, не изменится',
  'bi.add': 'Добавить записи: {{total}}',
  'bi.adding': 'Добавлено {{done}} из {{total}}…',
  'bi.done': 'Добавлено записей: {{total}}.',
  'bi.stopped':
    'Записей добавлено до ошибки: {{total}}. Нажмите кнопку ещё раз, чтобы продолжить.',
}
export const balanceImportResources = { en, uk, ru }
