const en = {
  'vl.title': 'Value',
  'vl.all': 'All portfolios together',
  'vl.loading': 'Loading the value…',
  'vl.failed':
    'The value could not be calculated. Check the trade quantities and the splits.',
  'vl.now': 'Value now',
  'vl.at': 'Value on {{date}}',
  'vl.gain': 'Profit',
  'vl.better': 'Better than the S&P 500 by',
  'vl.worse': 'Worse than the S&P 500 by',
  'vl.portfolio': 'Your portfolio',
  'vl.portfolios': 'Your portfolios',
  'vl.index': 'Same money in the S&P 500',
  'vl.contributed': 'Money you put in',
  'vl.startAndContributed': 'Start + deposits',
  'vl.day': 'Day in the chart',
  'vl.source':
    'Closing prices from Freedom24. The S&P 500 is the index without dividends.',
  'vl.none': 'There are no trading days in this period.',
  'vl.updating':
    'Prices are being loaded. This can take a few minutes. The page updates itself.',
  'vl.oldPrices':
    'Newer prices could not be loaded, so the values can be wrong. Last known prices: {{list}}.',
  'vl.missingPrices':
    'Prices could not be loaded for {{list}}. The values that need them are not shown.',
  'vl.unusualPrices':
    'The prices of {{list}} do not match your trades, so they are not used. Most often a split is missing. Ask an administrator to check the splits.',
  'vl.more': '{{list}} and {{total}} more',
  'vl.negativeCash':
    'Cash is below zero. A deposit is probably missing, so the profit can be wrong.',
  'vl.needsCash':
    'To see the value and the profit over time, import your deposits and dividends.',
  'vl.withoutCash':
    'Deposits and dividends are missing for {{list}}, so the chart does not include them.',
  'vl.unconfirmed': 'The deposits and dividends are not confirmed yet.',
  'vl.knownThrough':
    'Deposits and dividends are known through {{date}}. Later ones are not included.',
  'vl.owned': 'What you own',
  'vl.close': 'In USD, at the close of {{date}}.',
  'vl.ownedHelp':
    'Profit is the value less what you paid for the units you still own. Sales and dividends are not included.',
  'vl.asset': 'Asset',
  'vl.name': 'Name',
  'vl.share': 'Share',
  'vl.value': 'Value',
  'vl.cash': 'Cash',
  'vl.total': 'Total',
  'vl.showAll': 'Show all: {{total}}',
  'vl.fewer': 'Show fewer',
  'vl.start': 'Your investments will be here',
  'vl.startHelp':
    'Open or create a portfolio and import your files from Freedom24. Then you will see its value, its profit and what it consists of.',
  'vl.problems': 'Prices could not be updated',
  'vl.problemsHelp':
    'Until this works again, people see old values or gaps in their charts, with a notice. ZiApp keeps trying by itself.',
  'vl.answers': 'Show all answers of Freedom24',
  'vl.Unavailable': 'Freedom24 did not answer: {{list}}.',
  'vl.InvalidResponse':
    'ZiApp could not read the answer of Freedom24: {{list}}. If this stays for a day, the service has probably changed.',
  'vl.UnknownSymbol':
    'Freedom24 does not know these symbols: {{list}}. Check them in the catalog.',
  'vl.lastPrice': '{{symbol}} (last price {{date}})',
}
type Texts = Record<keyof typeof en, string>
const uk: Texts = {
  'vl.title': 'Вартість',
  'vl.all': 'Усі портфелі разом',
  'vl.loading': 'Завантаження вартості…',
  'vl.failed':
    'Не вдалося розрахувати вартість. Перевірте кількість в угодах і спліти.',
  'vl.now': 'Вартість зараз',
  'vl.at': 'Вартість на {{date}}',
  'vl.gain': 'Прибуток',
  'vl.better': 'Краще за S&P 500 на',
  'vl.worse': 'Гірше за S&P 500 на',
  'vl.portfolio': 'Ваш портфель',
  'vl.portfolios': 'Ваші портфелі',
  'vl.index': 'Ті самі гроші в S&P 500',
  'vl.contributed': 'Внесені гроші',
  'vl.startAndContributed': 'Початок + поповнення',
  'vl.day': 'День на графіку',
  'vl.source': 'Ціни закриття з Freedom24. S&P 500 — індекс без дивідендів.',
  'vl.none': 'У цьому періоді немає торгових днів.',
  'vl.updating':
    'Ціни завантажуються. Це може тривати кілька хвилин. Сторінка оновиться сама.',
  'vl.oldPrices':
    'Не вдалося завантажити новіші ціни, тому значення можуть бути неправильними. Останні відомі ціни: {{list}}.',
  'vl.missingPrices':
    'Не вдалося завантажити ціни для {{list}}. Значення, для яких вони потрібні, не показано.',
  'vl.unusualPrices':
    'Ціни {{list}} не відповідають вашим угодам, тому їх не використано. Найчастіше бракує спліту. Попросіть адміністратора перевірити спліти.',
  'vl.more': '{{list}} і ще {{total}}',
  'vl.negativeCash':
    'Коштів менше нуля. Мабуть, бракує поповнення, тому прибуток може бути неправильним.',
  'vl.needsCash':
    'Щоб побачити вартість і прибуток у часі, імпортуйте поповнення й дивіденди.',
  'vl.withoutCash':
    'Немає поповнень і дивідендів для {{list}}, тому на графіку їх немає.',
  'vl.unconfirmed': 'Поповнення й дивіденди ще не підтверджено.',
  'vl.knownThrough':
    'Поповнення й дивіденди відомі до {{date}}. Пізніші не враховано.',
  'vl.owned': 'Що у вас є',
  'vl.close': 'У USD, на закриття {{date}}.',
  'vl.ownedHelp':
    'Прибуток — це вартість мінус те, що ви заплатили за папери, які досі маєте. Продажі й дивіденди не враховано.',
  'vl.asset': 'Актив',
  'vl.name': 'Назва',
  'vl.share': 'Частка',
  'vl.value': 'Вартість',
  'vl.cash': 'Кошти',
  'vl.total': 'Разом',
  'vl.showAll': 'Показати всі: {{total}}',
  'vl.fewer': 'Показати менше',
  'vl.start': 'Тут будуть ваші інвестиції',
  'vl.startHelp':
    'Відкрийте або створіть портфель та імпортуйте файли з Freedom24. Після цього тут буде його вартість, прибуток і склад.',
  'vl.problems': 'Не вдалося оновити ціни',
  'vl.problemsHelp':
    'Поки це не запрацює, люди бачать старі значення або пропуски на графіках із поясненням. ZiApp пробує далі самостійно.',
  'vl.answers': 'Показати всі відповіді Freedom24',
  'vl.Unavailable': 'Freedom24 не відповів: {{list}}.',
  'vl.InvalidResponse':
    'ZiApp не зміг прочитати відповідь Freedom24: {{list}}. Якщо так триває добу, сервіс, імовірно, змінився.',
  'vl.UnknownSymbol':
    'Freedom24 не знає цих символів: {{list}}. Перевірте їх у каталозі.',
  'vl.lastPrice': '{{symbol}} (остання ціна {{date}})',
}
const ru: Texts = {
  'vl.title': 'Стоимость',
  'vl.all': 'Все портфели вместе',
  'vl.loading': 'Загрузка стоимости…',
  'vl.failed':
    'Не удалось рассчитать стоимость. Проверьте количество в сделках и сплиты.',
  'vl.now': 'Стоимость сейчас',
  'vl.at': 'Стоимость на {{date}}',
  'vl.gain': 'Прибыль',
  'vl.better': 'Лучше S&P 500 на',
  'vl.worse': 'Хуже S&P 500 на',
  'vl.portfolio': 'Ваш портфель',
  'vl.portfolios': 'Ваши портфели',
  'vl.index': 'Те же деньги в S&P 500',
  'vl.contributed': 'Внесённые деньги',
  'vl.startAndContributed': 'Начало + пополнения',
  'vl.day': 'День на графике',
  'vl.source': 'Цены закрытия из Freedom24. S&P 500 — индекс без дивидендов.',
  'vl.none': 'В этом периоде нет торговых дней.',
  'vl.updating':
    'Цены загружаются. Это может занять несколько минут. Страница обновится сама.',
  'vl.oldPrices':
    'Не удалось загрузить более новые цены, поэтому значения могут быть неверными. Последние известные цены: {{list}}.',
  'vl.missingPrices':
    'Не удалось загрузить цены для {{list}}. Значения, для которых они нужны, не показаны.',
  'vl.unusualPrices':
    'Цены {{list}} не соответствуют вашим сделкам, поэтому они не используются. Чаще всего не хватает сплита. Попросите администратора проверить сплиты.',
  'vl.more': '{{list}} и ещё {{total}}',
  'vl.negativeCash':
    'Денег меньше нуля. Вероятно, не хватает пополнения, поэтому прибыль может быть неверной.',
  'vl.needsCash':
    'Чтобы увидеть стоимость и прибыль во времени, импортируйте пополнения и дивиденды.',
  'vl.withoutCash':
    'Нет пополнений и дивидендов для {{list}}, поэтому на графике их нет.',
  'vl.unconfirmed': 'Пополнения и дивиденды ещё не подтверждены.',
  'vl.knownThrough':
    'Пополнения и дивиденды известны до {{date}}. Более поздние не учтены.',
  'vl.owned': 'Что у вас есть',
  'vl.close': 'В USD, на закрытие {{date}}.',
  'vl.ownedHelp':
    'Прибыль — это стоимость минус то, что вы заплатили за бумаги, которые ещё есть. Продажи и дивиденды не учтены.',
  'vl.asset': 'Актив',
  'vl.name': 'Название',
  'vl.share': 'Доля',
  'vl.value': 'Стоимость',
  'vl.cash': 'Деньги',
  'vl.total': 'Итого',
  'vl.showAll': 'Показать все: {{total}}',
  'vl.fewer': 'Показать меньше',
  'vl.start': 'Здесь будут ваши инвестиции',
  'vl.startHelp':
    'Откройте или создайте портфель и импортируйте файлы из Freedom24. После этого здесь будет его стоимость, прибыль и состав.',
  'vl.problems': 'Не удалось обновить цены',
  'vl.problemsHelp':
    'Пока это не заработает, люди видят старые значения или пробелы на графиках с пояснением. ZiApp продолжает пробовать сам.',
  'vl.answers': 'Показать все ответы Freedom24',
  'vl.Unavailable': 'Freedom24 не ответил: {{list}}.',
  'vl.InvalidResponse':
    'ZiApp не смог прочитать ответ Freedom24: {{list}}. Если так продолжается сутки, сервис, вероятно, изменился.',
  'vl.UnknownSymbol':
    'Freedom24 не знает этих символов: {{list}}. Проверьте их в каталоге.',
  'vl.lastPrice': '{{symbol}} (последняя цена {{date}})',
}
export const valueResources = { en, uk, ru }
