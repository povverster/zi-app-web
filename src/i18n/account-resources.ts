const en = {
  'acct.title': 'My account',
  'acct.subtitle':
    'Change your name, the email address you sign in with, your language, your colors or your password.',
  'acct.details': 'Your details',
  'acct.save': 'Save changes',
  'acct.saving': 'Saving…',
  'acct.saved': 'Changes saved.',
  'acct.currentPassword': 'Current password',
  'acct.emailNeedsPassword':
    'Needed to change your email address. Your other devices will be signed out.',
  'acct.password': 'Change password',
  'acct.newPassword': 'New password',
  'acct.repeatPassword': 'Repeat new password',
  'acct.mismatch': 'The passwords do not match.',
  'acct.passwordHelp':
    'You stay signed in here. Your other devices will be signed out.',
  'acct.passwordSaved': 'Password changed. Your other devices were signed out.',
  'acct.emailTaken':
    'Another account already uses this email address. Nothing was changed.',
  'acct.wrongPassword':
    'The current password is not correct. Nothing was changed.',
  'acct.tooMany': 'Too many wrong passwords. Wait 15 minutes and try again.',
  'acct.invalid': 'Check the name and email address. Nothing was changed.',
  'acct.own': 'This is your own account. Change it under My account.',
  'acct.missing': 'This account was not found.',
  'acct.listTitle': 'Accounts',
  'acct.listSubtitle':
    'Everyone else who has an account. Select a person to change their details, reset their password, or disable or delete the account. Portfolios stay private.',
  'acct.openAll': 'Manage accounts',
  'acct.all': 'All accounts',
  'acct.empty': 'There are no other accounts yet.',
  'acct.manage': 'Manage account',
  'acct.status': 'Status',
  'acct.active': 'Active',
  'acct.disabled': 'Disabled',
  'acct.createdOn': 'Account created on {{date}}',
  'acct.editTitle': 'Details and role',
  'acct.signOutHelp':
    'Changing the email address or role signs this person out.',
  'acct.toAdmin':
    'Portfolios this person already has are kept, but cannot be opened while they are an administrator.',
  'acct.confirmAdmin':
    'I confirm this person may manage every other account, including administrators.',
  'acct.toUser':
    'This person will no longer be able to manage accounts or the stock and ETF catalog.',
  'acct.reset': 'Reset password',
  'acct.resetHelp':
    'Set a new password and give it to the person privately. They will be signed out and can change it under My account.',
  'acct.resetSaved': 'New password saved. The person was signed out.',
  'acct.disable': 'Disable account',
  'acct.disableHelp':
    'Disabling signs the person out and stops them signing in. Their portfolios and records are kept, and you can enable the account again.',
  'acct.enable': 'Enable account',
  'acct.enableHelp':
    'The person cannot sign in now. Enable the account to let them in with their existing password. Their portfolios and records are unchanged.',
  'acct.danger': 'Danger zone',
  'acct.delete': 'Delete account',
  'acct.deleteHelp':
    'Deleting permanently removes the account and all its portfolios, trades, cash records and tax settings. To keep them, disable the account instead.',
  'acct.deleteWarning':
    'You are deleting {{name}} ({{email}}) and all their records. This cannot be undone.',
  'acct.typeName': 'Type “{{name}}” to confirm',
  'acct.nameMismatch':
    'The name does not match this account. Reload the page and try again. Nothing was deleted.',
  'acct.deleted': 'The account “{{name}}” was deleted.',
  'acct.cancel': 'Cancel',
}
type AccountTranslation = Record<keyof typeof en, string>
const uk: AccountTranslation = {
  'acct.title': 'Мій обліковий запис',
  'acct.subtitle':
    'Змініть ім’я, електронну пошту для входу, мову, кольори або пароль.',
  'acct.details': 'Ваші дані',
  'acct.save': 'Зберегти зміни',
  'acct.saving': 'Збереження…',
  'acct.saved': 'Зміни збережено.',
  'acct.currentPassword': 'Поточний пароль',
  'acct.emailNeedsPassword':
    'Потрібен для зміни електронної пошти. На інших пристроях сеанси буде завершено.',
  'acct.password': 'Змінити пароль',
  'acct.newPassword': 'Новий пароль',
  'acct.repeatPassword': 'Повторіть новий пароль',
  'acct.mismatch': 'Паролі не збігаються.',
  'acct.passwordHelp':
    'Тут ви залишитеся в системі. На інших пристроях сеанси буде завершено.',
  'acct.passwordSaved': 'Пароль змінено. На інших пристроях сеанси завершено.',
  'acct.emailTaken':
    'Цю електронну пошту вже використовує інший обліковий запис. Нічого не змінено.',
  'acct.wrongPassword': 'Поточний пароль неправильний. Нічого не змінено.',
  'acct.tooMany':
    'Забагато неправильних паролів. Зачекайте 15 хвилин і спробуйте ще раз.',
  'acct.invalid': 'Перевірте ім’я та електронну пошту. Нічого не змінено.',
  'acct.own':
    'Це ваш власний обліковий запис. Змініть його на сторінці «Мій обліковий запис».',
  'acct.missing': 'Цей обліковий запис не знайдено.',
  'acct.listTitle': 'Облікові записи',
  'acct.listSubtitle':
    'Усі інші люди, які мають обліковий запис. Виберіть людину, щоб змінити її дані, скинути пароль, вимкнути або видалити обліковий запис. Портфелі залишаються приватними.',
  'acct.openAll': 'Керувати обліковими записами',
  'acct.all': 'Усі облікові записи',
  'acct.empty': 'Інших облікових записів ще немає.',
  'acct.manage': 'Керування обліковим записом',
  'acct.status': 'Стан',
  'acct.active': 'Активний',
  'acct.disabled': 'Вимкнений',
  'acct.createdOn': 'Обліковий запис створено {{date}}',
  'acct.editTitle': 'Дані та роль',
  'acct.signOutHelp':
    'Після зміни електронної пошти або ролі сеанси цієї людини буде завершено.',
  'acct.toAdmin':
    'Наявні портфелі цієї людини буде збережено, але їх не можна відкрити, поки вона адміністратор.',
  'acct.confirmAdmin':
    'Підтверджую, що ця людина може керувати всіма іншими обліковими записами, зокрема адміністраторів.',
  'acct.toUser':
    'Ця людина більше не зможе керувати обліковими записами та каталогом акцій і ETF.',
  'acct.reset': 'Скинути пароль',
  'acct.resetHelp':
    'Задайте новий пароль і передайте його людині приватно. Її сеанси буде завершено, а пароль вона зможе змінити на сторінці «Мій обліковий запис».',
  'acct.resetSaved': 'Новий пароль збережено. Сеанси цієї людини завершено.',
  'acct.disable': 'Вимкнути обліковий запис',
  'acct.disableHelp':
    'Сеанси людини буде завершено, і вона не зможе увійти. Її портфелі та записи буде збережено, а обліковий запис можна знову ввімкнути.',
  'acct.enable': 'Увімкнути обліковий запис',
  'acct.enableHelp':
    'Зараз людина не може увійти. Увімкніть обліковий запис, щоб вона увійшла зі своїм наявним паролем. Її портфелі та записи не змінено.',
  'acct.danger': 'Небезпечна зона',
  'acct.delete': 'Видалити обліковий запис',
  'acct.deleteHelp':
    'Видалення назавжди прибирає обліковий запис і всі його портфелі, угоди, записи про кошти та податкові ставки. Щоб зберегти їх, краще вимкніть обліковий запис.',
  'acct.deleteWarning':
    'Ви видаляєте {{name}} ({{email}}) і всі записи цієї людини. Скасувати це неможливо.',
  'acct.typeName': 'Введіть «{{name}}» для підтвердження',
  'acct.nameMismatch':
    'Ім’я не збігається з цим обліковим записом. Оновіть сторінку та спробуйте ще раз. Нічого не видалено.',
  'acct.deleted': 'Обліковий запис «{{name}}» видалено.',
  'acct.cancel': 'Скасувати',
}
const ru: AccountTranslation = {
  'acct.title': 'Моя учётная запись',
  'acct.subtitle':
    'Измените имя, электронную почту для входа, язык, цвета или пароль.',
  'acct.details': 'Ваши данные',
  'acct.save': 'Сохранить изменения',
  'acct.saving': 'Сохранение…',
  'acct.saved': 'Изменения сохранены.',
  'acct.currentPassword': 'Текущий пароль',
  'acct.emailNeedsPassword':
    'Нужен для изменения электронной почты. На других устройствах сеансы будут завершены.',
  'acct.password': 'Изменить пароль',
  'acct.newPassword': 'Новый пароль',
  'acct.repeatPassword': 'Повторите новый пароль',
  'acct.mismatch': 'Пароли не совпадают.',
  'acct.passwordHelp':
    'Здесь вы останетесь в системе. На других устройствах сеансы будут завершены.',
  'acct.passwordSaved':
    'Пароль изменён. На других устройствах сеансы завершены.',
  'acct.emailTaken':
    'Эту электронную почту уже использует другая учётная запись. Ничего не изменено.',
  'acct.wrongPassword': 'Текущий пароль неверный. Ничего не изменено.',
  'acct.tooMany':
    'Слишком много неверных паролей. Подождите 15 минут и попробуйте ещё раз.',
  'acct.invalid': 'Проверьте имя и электронную почту. Ничего не изменено.',
  'acct.own':
    'Это ваша собственная учётная запись. Измените её на странице «Моя учётная запись».',
  'acct.missing': 'Эта учётная запись не найдена.',
  'acct.listTitle': 'Учётные записи',
  'acct.listSubtitle':
    'Все остальные люди, у которых есть учётная запись. Выберите человека, чтобы изменить его данные, сбросить пароль, отключить или удалить учётную запись. Портфели остаются приватными.',
  'acct.openAll': 'Управлять учётными записями',
  'acct.all': 'Все учётные записи',
  'acct.empty': 'Других учётных записей пока нет.',
  'acct.manage': 'Управление учётной записью',
  'acct.status': 'Состояние',
  'acct.active': 'Активна',
  'acct.disabled': 'Отключена',
  'acct.createdOn': 'Учётная запись создана {{date}}',
  'acct.editTitle': 'Данные и роль',
  'acct.signOutHelp':
    'После изменения электронной почты или роли сеансы этого человека будут завершены.',
  'acct.toAdmin':
    'Имеющиеся портфели этого человека сохранятся, но их нельзя открыть, пока он администратор.',
  'acct.confirmAdmin':
    'Подтверждаю, что этот человек может управлять всеми другими учётными записями, включая администраторов.',
  'acct.toUser':
    'Этот человек больше не сможет управлять учётными записями и каталогом акций и ETF.',
  'acct.reset': 'Сбросить пароль',
  'acct.resetHelp':
    'Задайте новый пароль и передайте его человеку лично. Его сеансы будут завершены, а пароль он сможет изменить на странице «Моя учётная запись».',
  'acct.resetSaved': 'Новый пароль сохранён. Сеансы этого человека завершены.',
  'acct.disable': 'Отключить учётную запись',
  'acct.disableHelp':
    'Сеансы человека будут завершены, и он не сможет войти. Его портфели и записи сохранятся, а учётную запись можно снова включить.',
  'acct.enable': 'Включить учётную запись',
  'acct.enableHelp':
    'Сейчас человек не может войти. Включите учётную запись, чтобы он вошёл со своим прежним паролем. Его портфели и записи не изменены.',
  'acct.danger': 'Опасная зона',
  'acct.delete': 'Удалить учётную запись',
  'acct.deleteHelp':
    'Удаление навсегда убирает учётную запись и все её портфели, сделки, записи о средствах и налоговые ставки. Чтобы сохранить их, лучше отключите учётную запись.',
  'acct.deleteWarning':
    'Вы удаляете {{name}} ({{email}}) и все записи этого человека. Отменить это невозможно.',
  'acct.typeName': 'Введите «{{name}}» для подтверждения',
  'acct.nameMismatch':
    'Имя не совпадает с этой учётной записью. Обновите страницу и попробуйте ещё раз. Ничего не удалено.',
  'acct.deleted': 'Учётная запись «{{name}}» удалена.',
  'acct.cancel': 'Отмена',
}
export const accountResources = { en, uk, ru }
