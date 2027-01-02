import { balanceImportResources } from './balance-import-resources'
import { balanceResources } from './balance-resources'
import { cashResources } from './cash-resources'
import { importResources } from './import-resources'
import { performanceResources } from './performance-resources'
import { periodResources } from './period-resources'
import { holdingsResources } from './holdings-resources'
import { reportResources } from './report-resources'
import { taxResources } from './tax-resources'
import { tradingResources } from './trading-resources'
import { authResources } from './auth-resources'
import { accountResources } from './account-resources'
import { lookResources } from './look-resources'
import { dividendResources } from './dividend-resources'
import { portfolioResources } from './portfolio-resources'
const en = {
  'brand.subtitle': 'Investment workspace',
  'nav.label': 'Main navigation',
  'nav.menu': 'Menu',
  'nav.workspace': 'WORKSPACE',
  'app.version': 'Version {{version}}',
  'nav.overview': 'Overview',
  'nav.system': 'Connection',
  'nav.portfolios': 'Portfolios',
  'nav.trades': 'Trade history',
  'common.language': 'Language',
  'common.skip': 'Skip to content',
  'common.exact': 'Show exact amounts without rounding',
  'common.scrollTable':
    'Scroll sideways or use the arrow keys to see all columns.',

  'common.back': 'Back to overview',
  'home.eyebrow': 'YOUR INVESTMENT WORKSPACE',
  'home.title': 'Clarity for every investment.',
  'home.subtitle':
    'Your portfolios, trades and tax reports — together in one private workspace.',
  'home.details': 'DESIGNED AROUND YOUR RECORDS',
  'home.portfoliosTitle': 'Your portfolios, organized',
  'home.portfoliosBody':
    'Separate portfolios for different investment goals, with private access to your records.',
  'home.tradesTitle': 'Every trade accounted for',
  'home.tradesBody':
    'Keep purchases, sales and fees together, with FIFO matching and recorded broker dates.',
  'home.reportsTitle': 'Tax reports with every detail',
  'home.reportsBody':
    'Every sale and dividend in UAH and the tax on them, for a year, a quarter or your own dates.',
  'system.eyebrow': 'WORKSPACE CONNECTION',
  'system.title': 'Check what is connected.',
  'system.subtitle':
    'A read-only check of the API and its database connection. It does not load your investments or change any records.',
  'system.action': 'Check connection',
  'system.checking': 'Checking…',
  'system.retry': 'Check again',
  'system.api': 'Application API',
  'system.apiBody': 'Can the browser reach the backend?',
  'system.database': 'Database readiness',
  'system.databaseBody': 'Can the API reach PostgreSQL?',
  'system.unchecked': 'Not checked',
  'system.healthy': 'Available',
  'system.unavailable': 'Unavailable',
  'system.ok':
    'Both checks passed. These checks do not verify your session or migration history.',
  'system.offline':
    'The API could not be reached or did not return a healthy response. Start the backend and try again.',
  'system.dbOffline':
    'The API is available, but database readiness failed. Check PostgreSQL and the API connection settings.',
  'system.versions': 'Versions',
  'system.web': 'Web app',
  'system.versionsBody':
    'The web app and the API are released separately, so the numbers can differ.',
  'system.versionUnknown': 'Unknown. The API may be older than the web app.',
  'system.before': 'Start a check to see the current connection status.',
  'notFound.title': 'This page is not here yet.',
  'notFound.body':
    'The address may be incorrect, or this part of the workspace has not been built yet.',
  'error.title': 'The workspace could not be displayed.',
  'error.body':
    'Reload the page to try again. No investment records have been changed.',
  'error.reload': 'Reload page',
} as const
export type TranslationKey = keyof typeof en
type Translation = Record<TranslationKey, string>
const uk: Translation = {
  'brand.subtitle': 'Інвестиційний простір',
  'nav.label': 'Головна навігація',
  'nav.menu': 'Меню',
  'nav.workspace': 'РОБОЧИЙ ПРОСТІР',
  'app.version': 'Версія {{version}}',
  'nav.overview': 'Огляд',
  'nav.system': 'З’єднання',
  'nav.portfolios': 'Портфелі',
  'nav.trades': 'Історія угод',
  'common.language': 'Мова',
  'common.skip': 'Перейти до вмісту',
  'common.exact': 'Показати точні суми без округлення',
  'common.scrollTable':
    'Прокрутіть таблицю вбік або скористайтеся клавішами зі стрілками, щоб побачити всі стовпці.',

  'common.back': 'Повернутися до огляду',
  'home.eyebrow': 'ВАШ ІНВЕСТИЦІЙНИЙ ПРОСТІР',
  'home.title': 'Ясність у кожній інвестиції.',
  'home.subtitle':
    'Портфелі, угоди та податкові звіти — разом в одному приватному просторі.',
  'home.details': 'НА ОСНОВІ ВАШИХ ЗАПИСІВ',
  'home.portfoliosTitle': 'Портфелі під контролем',
  'home.portfoliosBody':
    'Окремі портфелі для різних інвестиційних цілей із приватним доступом до записів.',
  'home.tradesTitle': 'Кожну угоду враховано',
  'home.tradesBody':
    'Купівлі, продажі та комісії разом, із розрахунком FIFO та збереженням дат брокера.',
  'home.reportsTitle': 'Податкові звіти з усіма деталями',
  'home.reportsBody':
    'Кожен продаж і дивіденд у гривні та податки з них — за рік, квартал або власні дати.',
  'system.eyebrow': 'З’ЄДНАННЯ РОБОЧОГО ПРОСТОРУ',
  'system.title': 'Перевірте підключення.',
  'system.subtitle':
    'Перевірка API та його з’єднання з базою даних лише для читання. Інвестиції не завантажуються, записи не змінюються.',
  'system.action': 'Перевірити з’єднання',
  'system.checking': 'Перевіряємо…',
  'system.retry': 'Перевірити ще раз',
  'system.api': 'API застосунку',
  'system.apiBody': 'Чи може браузер підключитися до сервера?',
  'system.database': 'Готовність бази даних',
  'system.databaseBody': 'Чи може API підключитися до PostgreSQL?',
  'system.unchecked': 'Не перевірено',
  'system.healthy': 'Доступно',
  'system.unavailable': 'Недоступно',
  'system.ok':
    'Обидві перевірки пройдено. Вони не перевіряють сеанс або історію міграцій.',
  'system.offline':
    'API недоступний або не повернув успішну відповідь. Запустіть сервер і повторіть перевірку.',
  'system.dbOffline':
    'API доступний, але база даних не готова. Перевірте PostgreSQL і налаштування з’єднання API.',
  'system.versions': 'Версії',
  'system.web': 'Вебзастосунок',
  'system.versionsBody':
    'Вебзастосунок і API оновлюються окремо, тому номери можуть відрізнятися.',
  'system.versionUnknown': 'Невідомо. Можливо, API старіший за вебзастосунок.',
  'system.before': 'Запустіть перевірку, щоб побачити поточний стан з’єднання.',
  'notFound.title': 'Цієї сторінки поки немає.',
  'notFound.body':
    'Можливо, адреса неправильна або цей розділ ще не розроблено.',
  'error.title': 'Не вдалося показати робочий простір.',
  'error.body':
    'Оновіть сторінку й повторіть спробу. Інвестиційні записи не змінено.',
  'error.reload': 'Оновити сторінку',
}
const ru: Translation = {
  'brand.subtitle': 'Инвестиционное пространство',
  'nav.label': 'Основная навигация',
  'nav.menu': 'Меню',
  'nav.workspace': 'РАБОЧЕЕ ПРОСТРАНСТВО',
  'app.version': 'Версия {{version}}',
  'nav.overview': 'Обзор',
  'nav.system': 'Соединение',
  'nav.portfolios': 'Портфели',
  'nav.trades': 'История сделок',
  'common.language': 'Язык',
  'common.skip': 'Перейти к содержимому',
  'common.exact': 'Показать точные суммы без округления',
  'common.scrollTable':
    'Прокрутите таблицу в сторону или используйте клавиши со стрелками, чтобы увидеть все столбцы.',

  'common.back': 'Вернуться к обзору',
  'home.eyebrow': 'ВАШЕ ИНВЕСТИЦИОННОЕ ПРОСТРАНСТВО',
  'home.title': 'Ясность в каждой инвестиции.',
  'home.subtitle':
    'Портфели, сделки и налоговые отчёты — вместе в одном личном пространстве.',
  'home.details': 'НА ОСНОВЕ ВАШИХ ЗАПИСЕЙ',
  'home.portfoliosTitle': 'Портфели под контролем',
  'home.portfoliosBody':
    'Отдельные портфели для разных инвестиционных целей с личным доступом к записям.',
  'home.tradesTitle': 'Каждая сделка учтена',
  'home.tradesBody':
    'Покупки, продажи и комиссии вместе, с расчётом FIFO и сохранением дат брокера.',
  'home.reportsTitle': 'Налоговые отчёты со всеми деталями',
  'home.reportsBody':
    'Каждая продажа и дивиденд в гривнах и налоги с них — за год, квартал или свои даты.',
  'system.eyebrow': 'СОЕДИНЕНИЕ РАБОЧЕГО ПРОСТРАНСТВА',
  'system.title': 'Проверьте подключение.',
  'system.subtitle':
    'Проверка API и его соединения с базой данных только для чтения. Инвестиции не загружаются, записи не изменяются.',
  'system.action': 'Проверить соединение',
  'system.checking': 'Проверяем…',
  'system.retry': 'Проверить ещё раз',
  'system.api': 'API приложения',
  'system.apiBody': 'Может ли браузер подключиться к серверу?',
  'system.database': 'Готовность базы данных',
  'system.databaseBody': 'Может ли API подключиться к PostgreSQL?',
  'system.unchecked': 'Не проверено',
  'system.healthy': 'Доступно',
  'system.unavailable': 'Недоступно',
  'system.ok':
    'Обе проверки пройдены. Они не проверяют сеанс или историю миграций.',
  'system.offline':
    'API недоступен или не вернул успешный ответ. Запустите сервер и повторите проверку.',
  'system.dbOffline':
    'API доступен, но база данных не готова. Проверьте PostgreSQL и настройки соединения API.',
  'system.versions': 'Версии',
  'system.web': 'Веб-приложение',
  'system.versionsBody':
    'Веб-приложение и API обновляются отдельно, поэтому номера могут отличаться.',
  'system.versionUnknown': 'Неизвестно. Возможно, API старее веб-приложения.',
  'system.before':
    'Запустите проверку, чтобы увидеть текущий статус соединения.',
  'notFound.title': 'Этой страницы пока нет.',
  'notFound.body':
    'Возможно, адрес неверный или этот раздел ещё не разработан.',
  'error.title': 'Не удалось показать рабочее пространство.',
  'error.body':
    'Обновите страницу и попробуйте снова. Инвестиционные записи не изменены.',
  'error.reload': 'Обновить страницу',
}
export const resources = {
  en: {
    translation: {
      ...en,
      ...authResources.en,
      ...accountResources.en,
      ...lookResources.en,
      ...portfolioResources.en,
      ...tradingResources.en,
      ...holdingsResources.en,
      ...periodResources.en,
      ...reportResources.en,
      ...taxResources.en,
      ...performanceResources.en,
      ...importResources.en,
      ...balanceResources.en,
      ...balanceImportResources.en,
      ...dividendResources.en,
      ...cashResources.en,
    },
  },
  uk: {
    translation: {
      ...uk,
      ...authResources.uk,
      ...accountResources.uk,
      ...lookResources.uk,
      ...portfolioResources.uk,
      ...tradingResources.uk,
      ...holdingsResources.uk,
      ...periodResources.uk,
      ...reportResources.uk,
      ...taxResources.uk,
      ...performanceResources.uk,
      ...importResources.uk,
      ...balanceResources.uk,
      ...balanceImportResources.uk,
      ...dividendResources.uk,
      ...cashResources.uk,
    },
  },
  ru: {
    translation: {
      ...ru,
      ...authResources.ru,
      ...accountResources.ru,
      ...lookResources.ru,
      ...portfolioResources.ru,
      ...tradingResources.ru,
      ...holdingsResources.ru,
      ...periodResources.ru,
      ...reportResources.ru,
      ...taxResources.ru,
      ...performanceResources.ru,
      ...importResources.ru,
      ...balanceResources.ru,
      ...balanceImportResources.ru,
      ...dividendResources.ru,
      ...cashResources.ru,
    },
  },
}
