const en = {
  'tx.edit': 'Rates for {{year}}',
  'tx.accountRates':
    'These rates apply to your portfolios for the selected year. Each save creates a dated version.',
  'tx.rateHelp':
    'Enter percentages from 0 to 100 with up to four decimal places.',
  'tx.investmentIncomePercent': 'Investment income tax (%)',
  'tx.militaryPercent': 'Military levy (%)',
  'tx.dividendIncomePercent': 'Dividend income tax (%)',
  'tx.dividends':
    'The tax report uses these rates. If you change them, generate the report again.',
  'tx.saveSettings': 'Save rates for this year',
  'tx.saved': 'Rates saved for {{year}}.',
  'tx.invalidRates':
    'Check the highlighted rates. All three percentages are required, including any zero rates.',
  'tx.revisions': 'Saved versions: {{total}}',
  'tx.savedAt': 'Saved',
  'tx.latest': 'Latest version',
  'tx.noSettings': 'No rates have been saved for {{year}}.',
  'tx.unavailable': 'These tax records are unavailable.',
  'tx.InvalidInput': 'Check the year and percentage values.',
}

const uk: Record<keyof typeof en, string> = {
  'tx.edit': 'Ставки за {{year}} рік',
  'tx.accountRates':
    'Ці ставки діють для ваших портфелів за вибраний рік. Кожне збереження створює нову версію з датою.',
  'tx.rateHelp':
    'Введіть відсотки від 0 до 100 із точністю до чотирьох десяткових знаків.',
  'tx.investmentIncomePercent': 'ПДФО з інвестиційного прибутку (%)',
  'tx.militaryPercent': 'Військовий збір (%)',
  'tx.dividendIncomePercent': 'ПДФО з дивідендів (%)',
  'tx.dividends':
    'Податковий звіт використовує ці ставки. Якщо ви їх зміните, сформуйте звіт ще раз.',
  'tx.saveSettings': 'Зберегти ставки за цей рік',
  'tx.saved': 'Ставки за {{year}} рік збережено.',
  'tx.invalidRates':
    'Перевірте позначені ставки. Заповніть усі три поля, включно з нульовими ставками.',
  'tx.revisions': 'Збережені версії: {{total}}',
  'tx.savedAt': 'Збережено',
  'tx.latest': 'Остання версія',
  'tx.noSettings': 'За {{year}} рік ще не збережено ставок.',
  'tx.unavailable': 'Ці податкові записи недоступні.',
  'tx.InvalidInput': 'Перевірте рік і значення відсотків.',
}

const ru: Record<keyof typeof en, string> = {
  'tx.edit': 'Ставки за {{year}} год',
  'tx.accountRates':
    'Эти ставки действуют для ваших портфелей за выбранный год. При каждом сохранении создаётся новая версия с датой.',
  'tx.rateHelp':
    'Введите проценты от 0 до 100 с точностью до четырёх десятичных знаков.',
  'tx.investmentIncomePercent': 'НДФЛ с инвестиционной прибыли (%)',
  'tx.militaryPercent': 'Военный сбор (%)',
  'tx.dividendIncomePercent': 'НДФЛ с дивидендов (%)',
  'tx.dividends':
    'Налоговый отчёт использует эти ставки. Если вы их измените, сформируйте отчёт ещё раз.',
  'tx.saveSettings': 'Сохранить ставки за этот год',
  'tx.saved': 'Ставки за {{year}} год сохранены.',
  'tx.invalidRates':
    'Проверьте отмеченные ставки. Заполните все три поля, включая нулевые ставки.',
  'tx.revisions': 'Сохранённые версии: {{total}}',
  'tx.savedAt': 'Сохранено',
  'tx.latest': 'Последняя версия',
  'tx.noSettings': 'За {{year}} год ещё нет сохранённых ставок.',
  'tx.unavailable': 'Эти налоговые записи недоступны.',
  'tx.InvalidInput': 'Проверьте год и значения процентов.',
}
export const taxResources = { en, uk, ru }
