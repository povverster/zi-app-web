const en = {
  'ai.title': 'Import assets from broker files',
  'ai.intro':
    'Upload Freedom24 Excel exports to find stocks and ETFs that are missing from the catalog or have a new name. You see every change before it is saved. Trades, payments and account details in the files are not saved.',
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
    'The files do not include a reliable type or the ISIN of an asset. Fill these in and check each name.',
  'ai.include': 'Add {{symbol}}',
  'ai.save': 'Save selected assets: {{total}}',
  'ai.saved': 'Added: {{added}}. Renamed: {{renamed}}. Deleted: {{deleted}}.',
  'ai.splitHelp':
    'Broker files do not include splits. Select an asset to record a split it has had.',
  'ai.again': 'Check other files',
  'ai.tooLarge': 'The files are too large. The limit is 2 MB in total.',
  'ai.unsupportedFile':
    '“{{subject}}” is not a Freedom24 Trades or cash flow export in English. No files were used.',
  'ai.invalid':
    'Check the files, or the name, type and ISIN of each asset. Nothing was changed.',
  'ai.invalidAsset':
    'Check the name, type and ISIN of {{subject}}. Nothing was changed.',
  'ai.duplicateAsset':
    '{{subject}} or its ISIN is already in the catalog, or repeats in this list. Nothing was changed. Check the files again to see what is still missing.',
  'ai.failed':
    'The request could not be confirmed. Check the files again to see the current catalog.',
  'ai.renamed': 'Names that differ from the files: {{total}}',
  'ai.renamedHelp': 'Clear the box to keep the name from the catalog.',
  'ai.rename': 'Rename {{symbol}}',
  'ai.replaceTitle': 'Replace the catalog with these files',
  'ai.replaceHelp':
    'This saves the selected assets above and then deletes every asset that is not in the files, with its splits and stored prices. Deleted data cannot be restored. If trades or dividends use any of these assets, nothing is deleted.',
  'ai.replaceNothing':
    'There is nothing to delete: these files name every asset in the catalog.',
  'ai.used':
    'Trades or dividends already use these assets, so they cannot be deleted: {{symbols}}. Replacing is possible only with files that include them.',
  'ai.toDelete': 'Assets that will be deleted: {{total}}',
  'ai.splits': 'Recorded splits that will be deleted: {{total}}',
  'ai.replace': 'Replace the catalog',
  'ai.replacePhrase': 'delete assets',
  'ai.replaceWarning':
    'Assets that will be deleted for everyone: {{total}}. This cannot be undone.',
  'ai.inUse':
    'Trades or dividends already use {{subject}}. Nothing was changed.',
  'ai.changed':
    'The catalog changed after the check. Nothing was saved. Check the files again.',
  'ac.title': 'Assets: {{total}}',
  'ac.selectAll': 'Select all unused assets in this list',
  'ac.select': 'Select {{symbol}}',
  'ac.used': 'In use',
  'ac.delete': 'Delete assets',
  'ac.deleteHelp':
    'Select one or more assets in the list above. Assets marked “In use” have trades or dividends, so they cannot be deleted.',
  'ac.deleteSelected': 'Delete selected assets: {{total}}',
  'ac.deleteWarning':
    'These assets will be deleted for everyone, with their splits and stored prices. This cannot be undone.',
  'ac.deleted': 'Assets deleted: {{total}}.',
  'ac.changed':
    'The asset list has changed in the meantime. Nothing was deleted. Check your selection and try again.',
  'ac.failed':
    'The request could not be confirmed. Check the list to see which assets are still there.',
  'ti.title': 'Import trades from Freedom24',
  'ti.intro':
    'Upload your Freedom24 Trades file. You see every change before it is saved. Deposits and dividends have their own import on the portfolio page.',
  'ti.file': 'Trades file (.xlsx)',
  'ti.fileHelp':
    'Export Trades in English as Excel, for the whole period since you opened the account. The limit is 2 MB.',
  'ti.check': 'Check file',
  'ti.stopped': 'This file cannot be imported yet. Nothing was saved.',
  'ti.missing':
    'The catalog does not have these assets. Ask an administrator to add them, then check the file again: {{symbols}}',
  'ti.unsupported':
    'ZiApp supports only US market assets, so a file with these tickers cannot be imported: {{tickers}}',
  'ti.found': 'New trades: {{added}}. Changed trades: {{updated}}.',
  'ti.nothing': 'There is nothing new to import from this file.',
  'ti.unchanged': 'Already in the portfolio without changes: {{total}}.',
  'ti.exchanges': 'Skipped currency exchanges: {{total}}.',
  'ti.added': 'New trades: {{total}}',
  'ti.updated': 'Changed trades: {{total}}',
  'ti.updatedHelp':
    'The broker data differs from your portfolio. The old version stays in the correction history, and the trade needs its NBU rate again.',
  'ti.kept': 'Corrected by you, left as they are: {{total}}',
  'ti.keptHelp':
    'You corrected these trades and the file has not changed since then. Your values are on the left, the file is on the right.',
  'ti.number': 'No. {{number}}',
  'ti.time': 'Time (UTC)',
  'ti.oversold':
    'More units of {{symbols}} would be sold than bought before. Usually a stock split is missing, and an administrator can record it. Otherwise the file does not include the earlier purchases.',
  'ti.import': 'Import trades: {{total}}',
  'ti.replaceTitle': 'Replace all trades with this file',
  'ti.replaceHelp':
    'This imports the changes above, then deletes every trade that is not in the file, including trades you entered by hand, and overwrites your own corrections. Deleted trades cannot be restored. Saved tax reports do not change.',
  'ti.replaceNothing':
    'There is nothing to delete: every trade in this portfolio is also in the file.',
  'ti.outside':
    'Trades outside the period of this file ({{first}} – {{last}}): {{total}}. To keep them, export the whole period from Freedom24 first.',
  'ti.toDelete': 'Trades that will be deleted: {{total}}',
  'ti.replace': 'Replace all trades',
  'ti.replaceWarning':
    'Trades that will be deleted: {{deleted}}. Your corrections that will be overwritten: {{overwritten}}. This cannot be undone.',
  'ti.saved': 'Added: {{added}}. Updated: {{updated}}. Deleted: {{deleted}}.',
  'nr.title': 'NBU rates',
  'nr.pending':
    'Trades without an NBU rate: {{total}}. The rates are needed for profit and tax reports.',
  'nr.start': 'Get NBU rates for all trades',
  'nr.busy': 'Getting rates…',
  'nr.progress': 'Rates added: {{added}} of {{total}}',
  'nr.added': 'Rates added: {{added}}.',
  'nr.left':
    'Trades still without a rate: {{total}}. Open them in the trade history and check their dates.',
  'nr.missing': 'NBU gave no usable rate for: {{dates}}',
  'nr.dividendPending':
    'Dividends without an NBU rate: {{total}}. The rates are needed for the hryvnia amounts.',
  'nr.dividendStart': 'Get NBU rates for all dividends',
  'nr.dividendLeft': 'Dividends still without a rate: {{total}}.',
  'ti.again': 'Check another file',
  'ti.unsupportedFile':
    'This is not a Freedom24 Trades export in English. Nothing was imported.',
  'ti.invalidRow':
    'Row {{subject}} of the file cannot be read exactly. Nothing was imported.',
  'ti.noTrades': 'This file has no stock or ETF trades.',
  'ti.changed':
    'The portfolio, the catalog or the file changed after the check. Nothing was imported. Check the file again.',
  'ti.failed':
    'The request could not be confirmed. Check the file again to see what is already saved.',
}
const uk: Record<keyof typeof en, string> = {
  'ai.title': 'Імпорт активів із файлів брокера',
  'ai.intro':
    'Завантажте файли Excel із Freedom24, щоб знайти акції та ETF, яких немає в каталозі або які змінили назву. Ви побачите кожну зміну до збереження. Угоди, платежі та дані рахунку з файлів не зберігаються.',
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
    'У файлах немає ISIN і надійного типу активу. Заповніть ці поля та перевірте кожну назву.',
  'ai.include': 'Додати {{symbol}}',
  'ai.save': 'Зберегти вибрані активи: {{total}}',
  'ai.saved':
    'Додано: {{added}}. Перейменовано: {{renamed}}. Видалено: {{deleted}}.',
  'ai.splitHelp':
    'У файлах брокера немає сплітів. Виберіть актив, щоб записати його спліт.',
  'ai.again': 'Перевірити інші файли',
  'ai.tooLarge': 'Файли завеликі. Загальний обсяг — до 2 МБ.',
  'ai.unsupportedFile':
    '«{{subject}}» не є файлом Trades або cash_flow із Freedom24 англійською мовою. Жоден файл не використано.',
  'ai.invalid':
    'Перевірте файли або назву, тип та ISIN кожного активу. Нічого не змінено.',
  'ai.invalidAsset':
    'Перевірте назву, тип та ISIN активу {{subject}}. Нічого не змінено.',
  'ai.duplicateAsset':
    '{{subject}} або його ISIN уже є в каталозі чи повторюється в цьому списку. Нічого не змінено. Перевірте файли ще раз, щоб побачити, чого бракує.',
  'ai.failed':
    'Не вдалося підтвердити запит. Перевірте файли ще раз, щоб побачити поточний каталог.',
  'ai.renamed': 'Назви, що відрізняються від файлів: {{total}}',
  'ai.renamedHelp': 'Зніміть позначку, щоб залишити назву з каталогу.',
  'ai.rename': 'Перейменувати {{symbol}}',
  'ai.replaceTitle': 'Замінити каталог цими файлами',
  'ai.replaceHelp':
    'Буде збережено вибрані вище активи, а потім видалено всі активи, яких немає у файлах, разом із їхніми сплітами та збереженими цінами. Видалені дані не можна відновити. Якщо хоча б один із цих активів є в угодах або дивідендах, нічого не буде видалено.',
  'ai.replaceNothing': 'Видаляти нічого: у цих файлах є всі активи каталогу.',
  'ai.used':
    'Ці активи вже є в угодах або дивідендах, тому їх не можна видалити: {{symbols}}. Заміна можлива лише з файлами, у яких вони є.',
  'ai.toDelete': 'Активи, які буде видалено: {{total}}',
  'ai.splits': 'Записані спліти, які буде видалено: {{total}}',
  'ai.replace': 'Замінити каталог',
  'ai.replacePhrase': 'видалити активи',
  'ai.replaceWarning':
    'Активи, які буде видалено для всіх: {{total}}. Скасувати це неможливо.',
  'ai.inUse': '{{subject}} уже є в угодах або дивідендах. Нічого не змінено.',
  'ai.changed':
    'Каталог змінився після перевірки. Нічого не збережено. Перевірте файли ще раз.',
  'ac.title': 'Активи: {{total}}',
  'ac.selectAll': 'Вибрати всі невикористані активи в цьому списку',
  'ac.select': 'Вибрати {{symbol}}',
  'ac.used': 'Використовується',
  'ac.delete': 'Видалити активи',
  'ac.deleteHelp':
    'Виберіть один або кілька активів у списку вище. Активи з позначкою «Використовується» мають угоди або дивіденди, тому їх не можна видалити.',
  'ac.deleteSelected': 'Видалити вибрані активи: {{total}}',
  'ac.deleteWarning':
    'Ці активи буде видалено для всіх разом із їхніми сплітами та збереженими цінами. Цю дію не можна скасувати.',
  'ac.deleted': 'Видалено активів: {{total}}.',
  'ac.changed':
    'Список активів тим часом змінився. Нічого не видалено. Перевірте вибір і спробуйте ще раз.',
  'ac.failed':
    'Не вдалося підтвердити запит. Перевірте список, щоб побачити, які активи залишилися.',
  'ti.title': 'Імпорт угод із Freedom24',
  'ti.intro':
    'Завантажте файл Trades із Freedom24. Ви побачите кожну зміну до збереження. Для поповнень і дивідендів є окремий імпорт на сторінці портфеля.',
  'ti.file': 'Файл Trades (.xlsx)',
  'ti.fileHelp':
    'Експортуйте Trades англійською у форматі Excel за весь період від відкриття рахунку. Обсяг — до 2 МБ.',
  'ti.check': 'Перевірити файл',
  'ti.stopped': 'Цей файл поки не можна імпортувати. Нічого не збережено.',
  'ti.missing':
    'У каталозі немає цих активів. Попросіть адміністратора додати їх, а потім перевірте файл ще раз: {{symbols}}',
  'ti.unsupported':
    'ZiApp підтримує лише активи ринку США, тому файл із цими тікерами не можна імпортувати: {{tickers}}',
  'ti.found': 'Нові угоди: {{added}}. Змінені угоди: {{updated}}.',
  'ti.nothing': 'У цьому файлі немає нічого нового.',
  'ti.unchanged': 'Уже є в портфелі без змін: {{total}}.',
  'ti.exchanges': 'Пропущено обмінів валют: {{total}}.',
  'ti.added': 'Нові угоди: {{total}}',
  'ti.updated': 'Змінені угоди: {{total}}',
  'ti.updatedHelp':
    'Дані брокера відрізняються від портфеля. Стара версія залишиться в історії виправлень, а для угоди знову знадобиться курс НБУ.',
  'ti.kept': 'Виправлені вами, залишаться без змін: {{total}}',
  'ti.keptHelp':
    'Ви виправили ці угоди, а файл відтоді не змінився. Ліворуч — ваші значення, праворуч — значення з файлу.',
  'ti.number': '№ {{number}}',
  'ti.time': 'Час (UTC)',
  'ti.oversold':
    'Проданих одиниць {{symbols}} було б більше, ніж куплених раніше. Зазвичай бракує спліту, який може записати адміністратор. Інакше у файлі немає попередніх купівель.',
  'ti.import': 'Імпортувати угоди: {{total}}',
  'ti.replaceTitle': 'Замінити всі угоди цим файлом',
  'ti.replaceHelp':
    'Буде імпортовано зміни вище, а потім видалено всі угоди, яких немає у файлі, зокрема введені вручну, і перезаписано ваші виправлення. Видалені угоди не можна відновити. Збережені податкові звіти не зміняться.',
  'ti.replaceNothing': 'Видаляти нічого: усі угоди цього портфеля є у файлі.',
  'ti.outside':
    'Угоди поза періодом цього файлу ({{first}} – {{last}}): {{total}}. Щоб зберегти їх, спочатку експортуйте з Freedom24 весь період.',
  'ti.toDelete': 'Угоди, які буде видалено: {{total}}',
  'ti.replace': 'Замінити всі угоди',
  'ti.replaceWarning':
    'Угоди, які буде видалено: {{deleted}}. Ваші виправлення, які буде перезаписано: {{overwritten}}. Скасувати це неможливо.',
  'ti.saved':
    'Додано: {{added}}. Оновлено: {{updated}}. Видалено: {{deleted}}.',
  'nr.title': 'Курси НБУ',
  'nr.pending':
    'Угоди без курсу НБУ: {{total}}. Курси потрібні для розрахунку прибутку та податкових звітів.',
  'nr.start': 'Отримати курси НБУ для всіх угод',
  'nr.busy': 'Отримуємо курси…',
  'nr.progress': 'Додано курсів: {{added}} з {{total}}',
  'nr.added': 'Додано курсів: {{added}}.',
  'nr.left':
    'Угоди, які досі без курсу: {{total}}. Відкрийте їх в історії угод і перевірте дати.',
  'nr.missing': 'НБУ не надав придатного курсу на дати: {{dates}}',
  'nr.dividendPending':
    'Дивіденди без курсу НБУ: {{total}}. Курси потрібні для сум у гривні.',
  'nr.dividendStart': 'Отримати курси НБУ для всіх дивідендів',
  'nr.dividendLeft': 'Дивіденди, які досі без курсу: {{total}}.',
  'ti.again': 'Перевірити інший файл',
  'ti.unsupportedFile':
    'Це не файл Trades із Freedom24 англійською мовою. Нічого не імпортовано.',
  'ti.invalidRow':
    'Рядок {{subject}} файлу не вдалося точно прочитати. Нічого не імпортовано.',
  'ti.noTrades': 'У цьому файлі немає угод з акціями або ETF.',
  'ti.changed':
    'Портфель, каталог або файл змінилися після перевірки. Нічого не імпортовано. Перевірте файл ще раз.',
  'ti.failed':
    'Не вдалося підтвердити запит. Перевірте файл ще раз, щоб побачити, що вже збережено.',
}
const ru: Record<keyof typeof en, string> = {
  'ai.title': 'Импорт активов из файлов брокера',
  'ai.intro':
    'Загрузите файлы Excel из Freedom24, чтобы найти акции и ETF, которых нет в каталоге или у которых изменилось название. Вы увидите каждое изменение до сохранения. Сделки, платежи и данные счёта из файлов не сохраняются.',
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
    'В файлах нет ISIN и надёжного типа актива. Заполните эти поля и проверьте каждое название.',
  'ai.include': 'Добавить {{symbol}}',
  'ai.save': 'Сохранить выбранные активы: {{total}}',
  'ai.saved':
    'Добавлено: {{added}}. Переименовано: {{renamed}}. Удалено: {{deleted}}.',
  'ai.splitHelp':
    'В файлах брокера нет сплитов. Выберите актив, чтобы записать его сплит.',
  'ai.again': 'Проверить другие файлы',
  'ai.tooLarge': 'Файлы слишком большие. Общий объём — до 2 МБ.',
  'ai.unsupportedFile':
    '«{{subject}}» не является файлом Trades или cash_flow из Freedom24 на английском языке. Ни один файл не использован.',
  'ai.invalid':
    'Проверьте файлы или название, тип и ISIN каждого актива. Ничего не изменено.',
  'ai.invalidAsset':
    'Проверьте название, тип и ISIN актива {{subject}}. Ничего не изменено.',
  'ai.duplicateAsset':
    '{{subject}} или его ISIN уже есть в каталоге либо повторяется в этом списке. Ничего не изменено. Проверьте файлы ещё раз, чтобы увидеть, чего не хватает.',
  'ai.failed':
    'Не удалось подтвердить запрос. Проверьте файлы ещё раз, чтобы увидеть текущий каталог.',
  'ai.renamed': 'Названия, которые отличаются от файлов: {{total}}',
  'ai.renamedHelp': 'Снимите отметку, чтобы оставить название из каталога.',
  'ai.rename': 'Переименовать {{symbol}}',
  'ai.replaceTitle': 'Заменить каталог этими файлами',
  'ai.replaceHelp':
    'Будут сохранены выбранные выше активы, а затем удалены все активы, которых нет в файлах, вместе с их сплитами и сохранёнными ценами. Удалённые данные нельзя восстановить. Если хотя бы один из этих активов есть в сделках или дивидендах, ничего не будет удалено.',
  'ai.replaceNothing':
    'Удалять нечего: в этих файлах есть все активы каталога.',
  'ai.used':
    'Эти активы уже есть в сделках или дивидендах, поэтому их нельзя удалить: {{symbols}}. Замена возможна только с файлами, в которых они есть.',
  'ai.toDelete': 'Активы, которые будут удалены: {{total}}',
  'ai.splits': 'Записанные сплиты, которые будут удалены: {{total}}',
  'ai.replace': 'Заменить каталог',
  'ai.replacePhrase': 'удалить активы',
  'ai.replaceWarning':
    'Активы, которые будут удалены для всех: {{total}}. Отменить это невозможно.',
  'ai.inUse':
    '{{subject}} уже есть в сделках или дивидендах. Ничего не изменено.',
  'ai.changed':
    'Каталог изменился после проверки. Ничего не сохранено. Проверьте файлы ещё раз.',
  'ac.title': 'Активы: {{total}}',
  'ac.selectAll': 'Выбрать все неиспользуемые активы в этом списке',
  'ac.select': 'Выбрать {{symbol}}',
  'ac.used': 'Используется',
  'ac.delete': 'Удалить активы',
  'ac.deleteHelp':
    'Выберите один или несколько активов в списке выше. У активов с пометкой «Используется» есть сделки или дивиденды, поэтому их нельзя удалить.',
  'ac.deleteSelected': 'Удалить выбранные активы: {{total}}',
  'ac.deleteWarning':
    'Эти активы будут удалены для всех вместе с их сплитами и сохранёнными ценами. Это действие нельзя отменить.',
  'ac.deleted': 'Удалено активов: {{total}}.',
  'ac.changed':
    'Список активов тем временем изменился. Ничего не удалено. Проверьте выбор и попробуйте ещё раз.',
  'ac.failed':
    'Не удалось подтвердить запрос. Проверьте список, чтобы увидеть, какие активы остались.',
  'ti.title': 'Импорт сделок из Freedom24',
  'ti.intro':
    'Загрузите файл Trades из Freedom24. Вы увидите каждое изменение до сохранения. Для пополнений и дивидендов есть отдельный импорт на странице портфеля.',
  'ti.file': 'Файл Trades (.xlsx)',
  'ti.fileHelp':
    'Экспортируйте Trades на английском в формате Excel за весь период с открытия счёта. Объём — до 2 МБ.',
  'ti.check': 'Проверить файл',
  'ti.stopped': 'Этот файл пока нельзя импортировать. Ничего не сохранено.',
  'ti.missing':
    'В каталоге нет этих активов. Попросите администратора добавить их, а затем проверьте файл ещё раз: {{symbols}}',
  'ti.unsupported':
    'ZiApp поддерживает только активы рынка США, поэтому файл с этими тикерами нельзя импортировать: {{tickers}}',
  'ti.found': 'Новые сделки: {{added}}. Изменённые сделки: {{updated}}.',
  'ti.nothing': 'В этом файле нет ничего нового.',
  'ti.unchanged': 'Уже есть в портфеле без изменений: {{total}}.',
  'ti.exchanges': 'Пропущено обменов валют: {{total}}.',
  'ti.added': 'Новые сделки: {{total}}',
  'ti.updated': 'Изменённые сделки: {{total}}',
  'ti.updatedHelp':
    'Данные брокера отличаются от портфеля. Старая версия останется в истории исправлений, а для сделки снова понадобится курс НБУ.',
  'ti.kept': 'Исправлены вами, останутся без изменений: {{total}}',
  'ti.keptHelp':
    'Вы исправили эти сделки, а файл с тех пор не изменился. Слева — ваши значения, справа — значения из файла.',
  'ti.number': '№ {{number}}',
  'ti.time': 'Время (UTC)',
  'ti.oversold':
    'Проданных единиц {{symbols}} было бы больше, чем купленных раньше. Обычно не хватает сплита, который может записать администратор. Иначе в файле нет более ранних покупок.',
  'ti.import': 'Импортировать сделки: {{total}}',
  'ti.replaceTitle': 'Заменить все сделки этим файлом',
  'ti.replaceHelp':
    'Будут импортированы изменения выше, а затем удалены все сделки, которых нет в файле, включая введённые вручную, и перезаписаны ваши исправления. Удалённые сделки нельзя восстановить. Сохранённые налоговые отчёты не изменятся.',
  'ti.replaceNothing':
    'Удалять нечего: все сделки этого портфеля есть в файле.',
  'ti.outside':
    'Сделки вне периода этого файла ({{first}} – {{last}}): {{total}}. Чтобы сохранить их, сначала экспортируйте из Freedom24 весь период.',
  'ti.toDelete': 'Сделки, которые будут удалены: {{total}}',
  'ti.replace': 'Заменить все сделки',
  'ti.replaceWarning':
    'Сделки, которые будут удалены: {{deleted}}. Ваши исправления, которые будут перезаписаны: {{overwritten}}. Отменить это невозможно.',
  'ti.saved':
    'Добавлено: {{added}}. Обновлено: {{updated}}. Удалено: {{deleted}}.',
  'nr.title': 'Курсы НБУ',
  'nr.pending':
    'Сделки без курса НБУ: {{total}}. Курсы нужны для расчёта прибыли и налоговых отчётов.',
  'nr.start': 'Получить курсы НБУ для всех сделок',
  'nr.busy': 'Получаем курсы…',
  'nr.progress': 'Добавлено курсов: {{added}} из {{total}}',
  'nr.added': 'Добавлено курсов: {{added}}.',
  'nr.left':
    'Сделки, которые всё ещё без курса: {{total}}. Откройте их в истории сделок и проверьте даты.',
  'nr.missing': 'НБУ не предоставил подходящий курс на даты: {{dates}}',
  'nr.dividendPending':
    'Дивиденды без курса НБУ: {{total}}. Курсы нужны для сумм в гривне.',
  'nr.dividendStart': 'Получить курсы НБУ для всех дивидендов',
  'nr.dividendLeft': 'Дивиденды, которые всё ещё без курса: {{total}}.',
  'ti.again': 'Проверить другой файл',
  'ti.unsupportedFile':
    'Это не файл Trades из Freedom24 на английском языке. Ничего не импортировано.',
  'ti.invalidRow':
    'Строку {{subject}} файла не удалось точно прочитать. Ничего не импортировано.',
  'ti.noTrades': 'В этом файле нет сделок с акциями или ETF.',
  'ti.changed':
    'Портфель, каталог или файл изменились после проверки. Ничего не импортировано. Проверьте файл ещё раз.',
  'ti.failed':
    'Не удалось подтвердить запрос. Проверьте файл ещё раз, чтобы увидеть, что уже сохранено.',
}
export const importResources = { en, uk, ru }
