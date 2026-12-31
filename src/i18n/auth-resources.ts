const en = {
  'auth.eyebrow': 'PRIVATE ACCESS',
  'auth.title': 'Welcome back.',
  'auth.subtitle': 'Sign in to your personal investment workspace.',
  'auth.inviteTitle': 'Access by invitation',
  'auth.inviteBody':
    'Your administrator creates your account. Public registration is not available.',
  'auth.formTitle': 'Sign in to ZiApp',
  'auth.email': 'Email address',
  'auth.password': 'Password',
  'auth.signIn': 'Sign in',
  'auth.signingIn': 'Signing in…',
  'auth.signOut': 'Sign out',
  'auth.signingOut': 'Signing out…',
  'auth.passwordHelp':
    'Need access or help with your password? Contact your administrator.',
  'auth.loading': 'Checking your session…',
  'auth.loadingBody': 'Please wait while your account access is verified.',
  'auth.unavailable': 'Your session could not be checked.',
  'auth.network':
    'The request could not be confirmed. Check the connection and try again. For account creation, verify the account before retrying.',
  'auth.retry': 'Try again',
  'auth.expired': 'Your session has ended. Please sign in again.',
  'auth.invalidLogin':
    'Unable to sign in. Check your email and password. Your account may be inactive or temporarily locked; contact your administrator if needed.',
  'auth.csrfError':
    'The security check failed. Try again to request a new security token.',
  'auth.forbidden': 'Access restricted',
  'auth.forbiddenBody': 'Only a super administrator can manage accounts.',
  'auth.userOnlyBody':
    'Super administrators do not have portfolios. Sign in with a regular user account to open this page.',
  'auth.rateLimited': 'Too many attempts. Wait before trying again.',
  'auth.signedIn': 'Signed in as',
  'auth.account': 'Account',
  'accounts.nav': 'Accounts',
  'accounts.eyebrow': 'ADMINISTRATION',
  'accounts.title': 'Give someone access.',
  'accounts.subtitle':
    'Create an active account. Users have their own private portfolios; super administrators only manage the app.',
  'accounts.details': 'New account details',
  'accounts.name': 'Display name',
  'accounts.role': 'Role',
  'accounts.user': 'User',
  'accounts.admin': 'Super administrator',
  'accounts.language': 'Preferred language',
  'accounts.create': 'Create account',
  'accounts.creating': 'Creating account…',
  'accounts.confirmAdmin':
    'I confirm this account is only for administration: it can create other accounts, including super administrators, and has no portfolios.',
  'accounts.repeatPassword': 'Repeat password',
  'accounts.passwordRules':
    'Use 12–256 characters, including uppercase and lowercase Latin letters, a digit and a symbol.',
  'accounts.required': 'Enter a display name and email address.',
  'accounts.rejected':
    'The account was not created. Check the details and password rules; this email may already be in use.',
  'accounts.created': 'Account created',
  'accounts.shareSafely':
    'Share the credentials privately. The password is not displayed or stored in this browser.',
  'accounts.noEmail':
    'No invitation email is sent. The person can change the password later under My account.',
  'admin.title': 'Manage ZiApp.',
  'admin.subtitle':
    'This account is for administration only. Portfolios belong to regular user accounts.',
  'admin.accountsTitle': 'Accounts',
  'admin.accountsBody':
    'Give people access, change their details or role, reset a password or disable an account.',
  'admin.catalogTitle': 'Stock and ETF catalog',
  'admin.catalogBody':
    'Add the stocks and ETFs that users can trade, and record their splits.',
  'home.sessionTitle': 'Your account is connected',
  'home.sessionBody':
    'Sign-in and account access are ready. Portfolio and reporting screens are the next stages; no financial data is loaded here yet.',
  'home.sessionAction': 'Check the connection',
}
type AuthTranslation = Record<keyof typeof en, string>
const uk: AuthTranslation = {
  'auth.eyebrow': 'ПРИВАТНИЙ ДОСТУП',
  'auth.title': 'З поверненням.',
  'auth.subtitle': 'Увійдіть у свій особистий інвестиційний простір.',
  'auth.inviteTitle': 'Доступ за запрошенням',
  'auth.inviteBody':
    'Обліковий запис створює адміністратор. Публічної реєстрації немає.',
  'auth.formTitle': 'Вхід до ZiApp',
  'auth.email': 'Електронна пошта',
  'auth.password': 'Пароль',
  'auth.signIn': 'Увійти',
  'auth.signingIn': 'Вхід…',
  'auth.signOut': 'Вийти',
  'auth.signingOut': 'Вихід…',
  'auth.passwordHelp':
    'Потрібен доступ або допомога з паролем? Зверніться до адміністратора.',
  'auth.loading': 'Перевірка сеансу…',
  'auth.loadingBody':
    'Зачекайте, поки перевіряється доступ до облікового запису.',
  'auth.unavailable': 'Не вдалося перевірити сеанс.',
  'auth.network':
    'Не вдалося підтвердити результат запиту. Перевірте з’єднання та повторіть спробу. Перед повторним створенням перевірте, чи вже існує обліковий запис.',
  'auth.retry': 'Спробувати ще раз',
  'auth.expired': 'Ваш сеанс завершено. Увійдіть знову.',
  'auth.invalidLogin':
    'Не вдалося увійти. Перевірте пошту та пароль. Обліковий запис може бути неактивним або тимчасово заблокованим; за потреби зверніться до адміністратора.',
  'auth.csrfError':
    'Перевірка безпеки не пройдена. Повторіть спробу, щоб отримати новий токен безпеки.',
  'auth.forbidden': 'Доступ обмежено',
  'auth.forbiddenBody':
    'Керувати обліковими записами може лише суперадміністратор.',
  'auth.userOnlyBody':
    'Суперадміністратори не мають портфелів. Щоб відкрити цю сторінку, увійдіть зі звичайним обліковим записом користувача.',
  'auth.rateLimited': 'Забагато спроб. Зачекайте перед наступною спробою.',
  'auth.signedIn': 'Ви увійшли як',
  'auth.account': 'Обліковий запис',
  'accounts.nav': 'Облікові записи',
  'accounts.eyebrow': 'АДМІНІСТРУВАННЯ',
  'accounts.title': 'Надайте доступ.',
  'accounts.subtitle':
    'Створіть активний обліковий запис. Користувачі мають власні приватні портфелі, а суперадміністратори лише керують застосунком.',
  'accounts.details': 'Дані нового облікового запису',
  'accounts.name': 'Ім’я для відображення',
  'accounts.role': 'Роль',
  'accounts.user': 'Користувач',
  'accounts.admin': 'Суперадміністратор',
  'accounts.language': 'Бажана мова',
  'accounts.create': 'Створити обліковий запис',
  'accounts.creating': 'Створення…',
  'accounts.confirmAdmin':
    'Підтверджую, що цей обліковий запис лише для адміністрування: він може створювати інші облікові записи, зокрема суперадміністраторів, і не має портфелів.',
  'accounts.repeatPassword': 'Повторіть пароль',
  'accounts.passwordRules':
    'Від 12 до 256 символів: великі й малі латинські літери, цифра та спеціальний символ.',
  'accounts.required': 'Вкажіть ім’я та електронну пошту.',
  'accounts.rejected':
    'Обліковий запис не створено. Перевірте дані та вимоги до пароля; ця пошта вже може використовуватися.',
  'accounts.created': 'Обліковий запис створено',
  'accounts.shareSafely':
    'Передайте дані для входу приватно. Пароль не відображається та не зберігається в цьому браузері.',
  'accounts.noEmail':
    'Лист із запрошенням не надсилається. Пізніше людина зможе змінити пароль на сторінці «Мій обліковий запис».',
  'admin.title': 'Керування ZiApp.',
  'admin.subtitle':
    'Цей обліковий запис лише для адміністрування. Портфелі належать звичайним користувачам.',
  'admin.accountsTitle': 'Облікові записи',
  'admin.accountsBody':
    'Надавайте доступ, змінюйте дані чи роль, скидайте паролі або вимикайте облікові записи.',
  'admin.catalogTitle': 'Каталог акцій та ETF',
  'admin.catalogBody':
    'Додавайте акції та ETF, доступні користувачам для угод, і записуйте їхні спліти.',
  'home.sessionTitle': 'Ваш обліковий запис підключено',
  'home.sessionBody':
    'Вхід і доступ до облікового запису готові. Екрани портфелів і звітності — наступні етапи; фінансові дані тут ще не завантажуються.',
  'home.sessionAction': 'Перевірити з’єднання',
}
const ru: AuthTranslation = {
  'auth.eyebrow': 'ЛИЧНЫЙ ДОСТУП',
  'auth.title': 'С возвращением.',
  'auth.subtitle': 'Войдите в своё личное инвестиционное пространство.',
  'auth.inviteTitle': 'Доступ по приглашению',
  'auth.inviteBody':
    'Учётную запись создаёт администратор. Публичной регистрации нет.',
  'auth.formTitle': 'Вход в ZiApp',
  'auth.email': 'Электронная почта',
  'auth.password': 'Пароль',
  'auth.signIn': 'Войти',
  'auth.signingIn': 'Вход…',
  'auth.signOut': 'Выйти',
  'auth.signingOut': 'Выход…',
  'auth.passwordHelp':
    'Нужен доступ или помощь с паролем? Обратитесь к администратору.',
  'auth.loading': 'Проверка сеанса…',
  'auth.loadingBody': 'Подождите, пока проверяется доступ к учётной записи.',
  'auth.unavailable': 'Не удалось проверить сеанс.',
  'auth.network':
    'Не удалось подтвердить результат запроса. Проверьте соединение и повторите попытку. Перед повторным созданием проверьте, существует ли уже учётная запись.',
  'auth.retry': 'Попробовать ещё раз',
  'auth.expired': 'Ваш сеанс завершён. Войдите снова.',
  'auth.invalidLogin':
    'Не удалось войти. Проверьте почту и пароль. Учётная запись может быть неактивной или временно заблокированной; при необходимости обратитесь к администратору.',
  'auth.csrfError':
    'Проверка безопасности не пройдена. Повторите попытку, чтобы получить новый токен безопасности.',
  'auth.forbidden': 'Доступ ограничен',
  'auth.forbiddenBody':
    'Управлять учётными записями может только суперадминистратор.',
  'auth.userOnlyBody':
    'У суперадминистраторов нет портфелей. Чтобы открыть эту страницу, войдите с обычной учётной записью пользователя.',
  'auth.rateLimited':
    'Слишком много попыток. Подождите перед следующей попыткой.',
  'auth.signedIn': 'Вы вошли как',
  'auth.account': 'Учётная запись',
  'accounts.nav': 'Учётные записи',
  'accounts.eyebrow': 'АДМИНИСТРИРОВАНИЕ',
  'accounts.title': 'Предоставьте доступ.',
  'accounts.subtitle':
    'Создайте активную учётную запись. У пользователей есть собственные личные портфели, а суперадминистраторы только управляют приложением.',
  'accounts.details': 'Данные новой учётной записи',
  'accounts.name': 'Отображаемое имя',
  'accounts.role': 'Роль',
  'accounts.user': 'Пользователь',
  'accounts.admin': 'Суперадминистратор',
  'accounts.language': 'Предпочитаемый язык',
  'accounts.create': 'Создать учётную запись',
  'accounts.creating': 'Создание…',
  'accounts.confirmAdmin':
    'Подтверждаю, что эта учётная запись только для администрирования: она может создавать другие учётные записи, включая суперадминистраторов, и не имеет портфелей.',
  'accounts.repeatPassword': 'Повторите пароль',
  'accounts.passwordRules':
    'От 12 до 256 символов: прописные и строчные латинские буквы, цифра и специальный символ.',
  'accounts.required': 'Укажите имя и электронную почту.',
  'accounts.rejected':
    'Учётная запись не создана. Проверьте данные и требования к паролю; эта почта уже может использоваться.',
  'accounts.created': 'Учётная запись создана',
  'accounts.shareSafely':
    'Передайте данные для входа лично. Пароль не отображается и не сохраняется в этом браузере.',
  'accounts.noEmail':
    'Письмо с приглашением не отправляется. Позже человек сможет изменить пароль на странице «Моя учётная запись».',
  'admin.title': 'Управление ZiApp.',
  'admin.subtitle':
    'Эта учётная запись только для администрирования. Портфели принадлежат обычным пользователям.',
  'admin.accountsTitle': 'Учётные записи',
  'admin.accountsBody':
    'Предоставляйте доступ, меняйте данные или роль, сбрасывайте пароли или отключайте учётные записи.',
  'admin.catalogTitle': 'Каталог акций и ETF',
  'admin.catalogBody':
    'Добавляйте акции и ETF, доступные пользователям для сделок, и записывайте их сплиты.',
  'home.sessionTitle': 'Ваша учётная запись подключена',
  'home.sessionBody':
    'Вход и доступ к учётной записи готовы. Экраны портфелей и отчётности — следующие этапы; финансовые данные здесь ещё не загружаются.',
  'home.sessionAction': 'Проверить соединение',
}
export const authResources = { en, uk, ru }
