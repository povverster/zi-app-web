const en = {
  'ai.title': 'Add assets from broker files',
  'ai.intro':
    'Upload Freedom24 Excel exports to find stocks and ETFs that are missing from the catalog. Only the assets you add are saved. Trades, payments and account details in the files are not.',
  'ai.files': 'Excel files (.xlsx)',
  'ai.filesHelp':
    'Choose Trades and cash_flow together, exported in English. Asset names come from the dividends in the cash flow file. The limit is 2 MB in total.',
  'ai.check': 'Check files',
  'ai.checking': 'Checking…',
  'ai.missing': 'Missing from the catalog: {{total}}',
  'ai.existing': 'Already in the catalog: {{total}}',
  'ai.complete': 'The catalog already has every US asset from these files.',
  'ai.empty': 'These files do not name any stocks or ETFs.',
  'ai.unsupported':
    'These tickers are not US market assets, so they cannot be added: {{tickers}}',
  'ai.fillIn':
    'The files do not say which exchange an asset trades on, its ISIN or a reliable type. Fill these in and check each name.',
  'ai.include': 'Add {{symbol}}',
  'ai.chooseType': 'Choose a type',
  'ai.save': 'Add selected assets: {{total}}',
  'ai.saved': 'Added to the catalog: {{total}}',
  'ai.splitHelp':
    'Broker files do not include splits. Select an asset to record a split it has had.',
  'ai.again': 'Check other files',
  'ai.tooLarge': 'The files are too large. The limit is 2 MB in total.',
  'ai.unsupportedFile':
    '“{{subject}}” is not a Freedom24 Trades or cash flow export in English. No files were used.',
  'ai.invalid':
    'Check the files, or the name, exchange, type and ISIN of each asset. Nothing was added.',
  'ai.invalidAsset':
    'Check the name, exchange, type and ISIN of {{subject}}. Nothing was added.',
  'ai.duplicate':
    'The catalog already has one of these assets, or its ISIN. Nothing was added. Check the files again to see what is still missing.',
  'ai.duplicateAsset':
    '{{subject}} repeats another asset in this list, or its ISIN. Nothing was added.',
  'ai.failed':
    'The request could not be confirmed. Check the files again to see what is still missing.',
}
const uk: Record<keyof typeof en, string> = {
  'ai.title': 'Додати активи з файлів брокера',
  'ai.intro':
    'Завантажте файли Excel із Freedom24, щоб знайти акції та ETF, яких немає в каталозі. Зберігаються лише активи, які ви додасте. Угоди, платежі та дані рахунку з файлів не зберігаються.',
  'ai.files': 'Файли Excel (.xlsx)',
  'ai.filesHelp':
    'Виберіть разом файли Trades і cash_flow, експортовані англійською. Назви активів беруться з дивідендів у файлі cash_flow. Загальний обсяг — до 2 МБ.',
  'ai.check': 'Перевірити файли',
  'ai.checking': 'Перевірка…',
  'ai.missing': 'Немає в каталозі: {{total}}',
  'ai.existing': 'Уже в каталозі: {{total}}',
  'ai.complete': 'У каталозі вже є всі активи США з цих файлів.',
  'ai.empty': 'У цих файлах немає акцій або ETF.',
  'ai.unsupported':
    'Ці тікери не належать до ринку США, тому їх не можна додати: {{tickers}}',
  'ai.fillIn':
    'У файлах немає біржі, ISIN і надійного типу активу. Заповніть ці поля та перевірте кожну назву.',
  'ai.include': 'Додати {{symbol}}',
  'ai.chooseType': 'Виберіть тип',
  'ai.save': 'Додати вибрані активи: {{total}}',
  'ai.saved': 'Додано до каталогу: {{total}}',
  'ai.splitHelp':
    'У файлах брокера немає сплітів. Виберіть актив, щоб записати його спліт.',
  'ai.again': 'Перевірити інші файли',
  'ai.tooLarge': 'Файли завеликі. Загальний обсяг — до 2 МБ.',
  'ai.unsupportedFile':
    '«{{subject}}» не є файлом Trades або cash_flow із Freedom24 англійською мовою. Жоден файл не використано.',
  'ai.invalid':
    'Перевірте файли або назву, біржу, тип та ISIN кожного активу. Нічого не додано.',
  'ai.invalidAsset':
    'Перевірте назву, біржу, тип та ISIN активу {{subject}}. Нічого не додано.',
  'ai.duplicate':
    'Один із цих активів або його ISIN уже є в каталозі. Нічого не додано. Перевірте файли ще раз, щоб побачити, чого бракує.',
  'ai.duplicateAsset':
    '{{subject}} або його ISIN повторюється в цьому списку. Нічого не додано.',
  'ai.failed':
    'Не вдалося підтвердити запит. Перевірте файли ще раз, щоб побачити, чого бракує.',
}
const ru: Record<keyof typeof en, string> = {
  'ai.title': 'Добавить активы из файлов брокера',
  'ai.intro':
    'Загрузите файлы Excel из Freedom24, чтобы найти акции и ETF, которых нет в каталоге. Сохраняются только активы, которые вы добавите. Сделки, платежи и данные счёта из файлов не сохраняются.',
  'ai.files': 'Файлы Excel (.xlsx)',
  'ai.filesHelp':
    'Выберите вместе файлы Trades и cash_flow, экспортированные на английском. Названия активов берутся из дивидендов в файле cash_flow. Общий объём — до 2 МБ.',
  'ai.check': 'Проверить файлы',
  'ai.checking': 'Проверка…',
  'ai.missing': 'Нет в каталоге: {{total}}',
  'ai.existing': 'Уже в каталоге: {{total}}',
  'ai.complete': 'В каталоге уже есть все активы США из этих файлов.',
  'ai.empty': 'В этих файлах нет акций или ETF.',
  'ai.unsupported':
    'Эти тикеры не относятся к рынку США, поэтому их нельзя добавить: {{tickers}}',
  'ai.fillIn':
    'В файлах нет биржи, ISIN и надёжного типа актива. Заполните эти поля и проверьте каждое название.',
  'ai.include': 'Добавить {{symbol}}',
  'ai.chooseType': 'Выберите тип',
  'ai.save': 'Добавить выбранные активы: {{total}}',
  'ai.saved': 'Добавлено в каталог: {{total}}',
  'ai.splitHelp':
    'В файлах брокера нет сплитов. Выберите актив, чтобы записать его сплит.',
  'ai.again': 'Проверить другие файлы',
  'ai.tooLarge': 'Файлы слишком большие. Общий объём — до 2 МБ.',
  'ai.unsupportedFile':
    '«{{subject}}» не является файлом Trades или cash_flow из Freedom24 на английском языке. Ни один файл не использован.',
  'ai.invalid':
    'Проверьте файлы или название, биржу, тип и ISIN каждого актива. Ничего не добавлено.',
  'ai.invalidAsset':
    'Проверьте название, биржу, тип и ISIN актива {{subject}}. Ничего не добавлено.',
  'ai.duplicate':
    'Один из этих активов или его ISIN уже есть в каталоге. Ничего не добавлено. Проверьте файлы ещё раз, чтобы увидеть, чего не хватает.',
  'ai.duplicateAsset':
    '{{subject}} или его ISIN повторяется в этом списке. Ничего не добавлено.',
  'ai.failed':
    'Не удалось подтвердить запрос. Проверьте файлы ещё раз, чтобы увидеть, чего не хватает.',
}
export const importResources = { en, uk, ru }
