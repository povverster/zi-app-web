const en = {
  'ci.title': 'Import deposits and dividends from Freedom24',
  'ci.done': 'Back to the portfolio',
  'ci.intro':
    'Upload two Freedom24 files. You see every change before it is saved. Import your trades first, otherwise the calculated cash will be wrong.',
  'ci.file': 'Cash flow file (.xlsx)',
  'ci.fileHelp':
    'Export both files in English as Excel, for the whole period from the day you opened the account to today. The Trades file shows how many dollars you received for deposits in euros. The limit is 2 MB in total.',
  'ci.check': 'Check files',
  'ci.stopped': 'These files cannot be imported yet. Nothing was saved.',
  'ci.unsupported':
    'ZiApp does not know these operations yet, so the files cannot be imported: {{operations}}',
  'ci.found': 'New operations: {{added}}. Changed operations: {{updated}}.',
  'ci.nothing': 'There is nothing new to import from these files.',
  'ci.unchanged': 'Already in the portfolio without changes: {{total}}.',
  'ci.before':
    'Skipped, because your opening balance already includes them: {{total}}.',
  'ci.unconverted':
    'Deposited but not exchanged for dollars yet, so not included: {{amount}} EUR.',
  'ci.totals': 'Totals in the files',
  'ci.deposits': 'Deposits after fees',
  'ci.depositFees': 'Deposit fees',
  'ci.dividends': 'Dividends after tax',
  'ci.withheldTax': 'Withheld tax',
  'ci.otherFees': 'Other broker fees',
  'ci.balance': 'Cash after the import: {{amount}}',
  'ci.balanceAfter': 'Cash after the replacement: {{amount}}',
  'ci.balanceNow': 'Cash in the portfolio: {{amount}}',
  'ci.compare':
    'Compare it with your cash in Freedom24 on {{date}}. If it is different, some trades or operations are missing.',
  'ci.opening':
    'The calculation starts with {{amount}} on {{date}} and includes the trades of this portfolio.',
  'ci.negative':
    'The cash falls below zero on {{date}}. Some trades or deposits are missing, or the files start later than your account.',
  'ci.added': 'New operations: {{total}}',
  'ci.updated': 'Changed operations: {{total}}',
  'ci.deducted': 'Fee or tax',
  'ci.numbers': 'Broker numbers',
  'ci.fee': 'fee {{amount}}',
  'ci.tax': 'tax {{amount}}',
  'ci.taxBack': 'tax returned {{amount}}',
  'ci.cancelled': 'Cancelled dividend',
  'ci.refund': 'Tax refund',
  'ci.confirmed':
    'Deposits and dividends will be marked as complete through {{date}}. If your files cover a shorter period, export them again first.',
  'ci.import': 'Import operations: {{total}}',
  'ci.confirm': 'Mark as complete',
  'ci.replaceTitle': 'Replace everything with these files',
  'ci.replaceHelp':
    'This imports the changes above, then deletes every deposit, withdrawal, dividend and fee that is not in the files, including those you entered by hand. The opening balance becomes 0 USD. Deleted records cannot be restored.',
  'ci.replaceNothing':
    'There is nothing to delete: everything in this portfolio is also in the files.',
  'ci.toDelete': 'Records that will be deleted: {{total}}',
  'ci.replace': 'Replace everything',
  'ci.replaceWarning':
    'Records that will be deleted: {{deleted}}. Your opening balance will be overwritten. This cannot be undone.',
  'ci.again': 'Check other files',
  'ci.unsupportedFile':
    'The first file is not a Freedom24 cash flow export in English. Nothing was imported.',
  'ci.invalidRow':
    'Row {{subject}} of the cash flow file cannot be read exactly. Nothing was imported.',
  'ci.unsupportedTradesFile':
    'The second file is not a Freedom24 Trades export in English. Nothing was imported.',
  'ci.invalidTradesRow':
    'Row {{subject}} of the Trades file cannot be read exactly, or it is a currency exchange other than euros to dollars. Nothing was imported.',
  'ci.unfunded':
    'Currency exchange {{subject}} in the Trades file sells more euros than were deposited in the cash flow file. Export both files for the whole period since you opened the account.',
  'ci.noOperations': 'The cash flow file has no deposits, dividends or fees.',
  'ci.changed':
    'The portfolio, the catalog or the files changed after the check. Nothing was imported. Check the files again.',
  'ci.failed':
    'The request could not be confirmed. Check the files again to see what is already saved.',
}
const uk: Record<keyof typeof en, string> = {
  'ci.title': 'Імпорт поповнень і дивідендів із Freedom24',
  'ci.done': 'Назад до портфеля',
  'ci.intro':
    'Завантажте два файли з Freedom24. Ви побачите кожну зміну до збереження. Спочатку імпортуйте угоди, інакше розрахований залишок коштів буде неправильним.',
  'ci.file': 'Файл руху коштів, cash flow (.xlsx)',
  'ci.fileHelp':
    'Експортуйте обидва файли англійською у форматі Excel за весь період: від дня відкриття рахунку до сьогодні. Файл Trades показує, скільки доларів ви отримали за поповнення в євро. Загальний обсяг — до 2 МБ.',
  'ci.check': 'Перевірити файли',
  'ci.stopped': 'Ці файли поки не можна імпортувати. Нічого не збережено.',
  'ci.unsupported':
    'ZiApp ще не знає цих операцій, тому файли не можна імпортувати: {{operations}}',
  'ci.found': 'Нові операції: {{added}}. Змінені операції: {{updated}}.',
  'ci.nothing': 'У цих файлах немає нічого нового.',
  'ci.unchanged': 'Уже є в портфелі без змін: {{total}}.',
  'ci.before':
    'Пропущено, бо їх уже враховано в початковому залишку: {{total}}.',
  'ci.unconverted':
    'Поповнено, але ще не обміняно на долари, тому не враховано: {{amount}} EUR.',
  'ci.totals': 'Підсумки у файлах',
  'ci.deposits': 'Поповнення після комісій',
  'ci.depositFees': 'Комісії за поповнення',
  'ci.dividends': 'Дивіденди після податку',
  'ci.withheldTax': 'Утриманий податок',
  'ci.otherFees': 'Інші комісії брокера',
  'ci.balance': 'Залишок коштів після імпорту: {{amount}}',
  'ci.balanceAfter': 'Залишок коштів після заміни: {{amount}}',
  'ci.balanceNow': 'Залишок коштів у портфелі: {{amount}}',
  'ci.compare':
    'Порівняйте його із залишком коштів у Freedom24 на {{date}}. Якщо суми різні, бракує якихось угод або операцій.',
  'ci.opening':
    'Розрахунок починається з {{amount}} на {{date}} і враховує угоди цього портфеля.',
  'ci.negative':
    '{{date}} залишок коштів стає меншим за нуль. Бракує якихось угод чи поповнень, або файли починаються пізніше, ніж відкрито рахунок.',
  'ci.added': 'Нові операції: {{total}}',
  'ci.updated': 'Змінені операції: {{total}}',
  'ci.deducted': 'Комісія або податок',
  'ci.numbers': 'Номери брокера',
  'ci.fee': 'комісія {{amount}}',
  'ci.tax': 'податок {{amount}}',
  'ci.taxBack': 'повернено податку {{amount}}',
  'ci.cancelled': 'Скасовані дивіденди',
  'ci.refund': 'Повернення податку',
  'ci.confirmed':
    'Поповнення й дивіденди буде позначено як повні до {{date}} включно. Якщо ваші файли охоплюють коротший період, спочатку експортуйте їх знову.',
  'ci.import': 'Імпортувати операції: {{total}}',
  'ci.confirm': 'Позначити як повні',
  'ci.replaceTitle': 'Замінити все цими файлами',
  'ci.replaceHelp':
    'Буде імпортовано зміни вище, а потім видалено всі поповнення, виведення, дивіденди й комісії, яких немає у файлах, зокрема введені вручну. Початковий залишок стане 0 USD. Видалені записи не можна відновити.',
  'ci.replaceNothing':
    'Видаляти нічого: усе, що є в цьому портфелі, є й у файлах.',
  'ci.toDelete': 'Записи, які буде видалено: {{total}}',
  'ci.replace': 'Замінити все',
  'ci.replaceWarning':
    'Записи, які буде видалено: {{deleted}}. Ваш початковий залишок буде перезаписано. Скасувати це неможливо.',
  'ci.again': 'Перевірити інші файли',
  'ci.unsupportedFile':
    'Перший файл — не рух коштів (cash flow) із Freedom24 англійською мовою. Нічого не імпортовано.',
  'ci.invalidRow':
    'Рядок {{subject}} файлу руху коштів не вдалося точно прочитати. Нічого не імпортовано.',
  'ci.unsupportedTradesFile':
    'Другий файл — не Trades із Freedom24 англійською мовою. Нічого не імпортовано.',
  'ci.invalidTradesRow':
    'Рядок {{subject}} файлу Trades не вдалося точно прочитати, або це обмін валют, інший ніж євро на долари. Нічого не імпортовано.',
  'ci.unfunded':
    'Обмін валют {{subject}} у файлі Trades продає більше євро, ніж надійшло у файлі руху коштів. Експортуйте обидва файли за весь період від відкриття рахунку.',
  'ci.noOperations':
    'У файлі руху коштів немає поповнень, дивідендів чи комісій.',
  'ci.changed':
    'Портфель, каталог або файли змінилися після перевірки. Нічого не імпортовано. Перевірте файли ще раз.',
  'ci.failed':
    'Не вдалося підтвердити запит. Перевірте файли ще раз, щоб побачити, що вже збережено.',
}
const ru: Record<keyof typeof en, string> = {
  'ci.title': 'Импорт пополнений и дивидендов из Freedom24',
  'ci.done': 'Назад к портфелю',
  'ci.intro':
    'Загрузите два файла из Freedom24. Вы увидите каждое изменение до сохранения. Сначала импортируйте сделки, иначе рассчитанный остаток средств будет неверным.',
  'ci.file': 'Файл движения средств, cash flow (.xlsx)',
  'ci.fileHelp':
    'Экспортируйте оба файла на английском в формате Excel за весь период: со дня открытия счёта до сегодня. Файл Trades показывает, сколько долларов вы получили за пополнения в евро. Общий объём — до 2 МБ.',
  'ci.check': 'Проверить файлы',
  'ci.stopped': 'Эти файлы пока нельзя импортировать. Ничего не сохранено.',
  'ci.unsupported':
    'ZiApp ещё не знает этих операций, поэтому файлы нельзя импортировать: {{operations}}',
  'ci.found': 'Новые операции: {{added}}. Изменённые операции: {{updated}}.',
  'ci.nothing': 'В этих файлах нет ничего нового.',
  'ci.unchanged': 'Уже есть в портфеле без изменений: {{total}}.',
  'ci.before':
    'Пропущено, потому что они уже учтены в начальном остатке: {{total}}.',
  'ci.unconverted':
    'Пополнено, но ещё не обменяно на доллары, поэтому не учтено: {{amount}} EUR.',
  'ci.totals': 'Итоги в файлах',
  'ci.deposits': 'Пополнения после комиссий',
  'ci.depositFees': 'Комиссии за пополнение',
  'ci.dividends': 'Дивиденды после налога',
  'ci.withheldTax': 'Удержанный налог',
  'ci.otherFees': 'Другие комиссии брокера',
  'ci.balance': 'Остаток средств после импорта: {{amount}}',
  'ci.balanceAfter': 'Остаток средств после замены: {{amount}}',
  'ci.balanceNow': 'Остаток средств в портфеле: {{amount}}',
  'ci.compare':
    'Сравните его с остатком средств в Freedom24 на {{date}}. Если суммы разные, не хватает каких-то сделок или операций.',
  'ci.opening':
    'Расчёт начинается с {{amount}} на {{date}} и учитывает сделки этого портфеля.',
  'ci.negative':
    '{{date}} остаток средств становится меньше нуля. Не хватает каких-то сделок или пополнений, либо файлы начинаются позже, чем открыт счёт.',
  'ci.added': 'Новые операции: {{total}}',
  'ci.updated': 'Изменённые операции: {{total}}',
  'ci.deducted': 'Комиссия или налог',
  'ci.numbers': 'Номера брокера',
  'ci.fee': 'комиссия {{amount}}',
  'ci.tax': 'налог {{amount}}',
  'ci.taxBack': 'возвращено налога {{amount}}',
  'ci.cancelled': 'Отменённые дивиденды',
  'ci.refund': 'Возврат налога',
  'ci.confirmed':
    'Пополнения и дивиденды будут отмечены как полные по {{date}} включительно. Если ваши файлы охватывают более короткий период, сначала экспортируйте их заново.',
  'ci.import': 'Импортировать операции: {{total}}',
  'ci.confirm': 'Отметить как полные',
  'ci.replaceTitle': 'Заменить всё этими файлами',
  'ci.replaceHelp':
    'Будут импортированы изменения выше, а затем удалены все пополнения, выводы, дивиденды и комиссии, которых нет в файлах, включая введённые вручную. Начальный остаток станет 0 USD. Удалённые записи нельзя восстановить.',
  'ci.replaceNothing':
    'Удалять нечего: всё, что есть в этом портфеле, есть и в файлах.',
  'ci.toDelete': 'Записи, которые будут удалены: {{total}}',
  'ci.replace': 'Заменить всё',
  'ci.replaceWarning':
    'Записи, которые будут удалены: {{deleted}}. Ваш начальный остаток будет перезаписан. Отменить это невозможно.',
  'ci.again': 'Проверить другие файлы',
  'ci.unsupportedFile':
    'Первый файл — не движение средств (cash flow) из Freedom24 на английском языке. Ничего не импортировано.',
  'ci.invalidRow':
    'Строку {{subject}} файла движения средств не удалось точно прочитать. Ничего не импортировано.',
  'ci.unsupportedTradesFile':
    'Второй файл — не Trades из Freedom24 на английском языке. Ничего не импортировано.',
  'ci.invalidTradesRow':
    'Строку {{subject}} файла Trades не удалось точно прочитать, или это обмен валют, отличный от евро на доллары. Ничего не импортировано.',
  'ci.unfunded':
    'Обмен валют {{subject}} в файле Trades продаёт больше евро, чем поступило в файле движения средств. Экспортируйте оба файла за весь период с открытия счёта.',
  'ci.noOperations':
    'В файле движения средств нет пополнений, дивидендов или комиссий.',
  'ci.changed':
    'Портфель, каталог или файлы изменились после проверки. Ничего не импортировано. Проверьте файлы ещё раз.',
  'ci.failed':
    'Не удалось подтвердить запрос. Проверьте файлы ещё раз, чтобы увидеть, что уже сохранено.',
}
export const cashResources = { en, uk, ru }
