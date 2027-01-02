# Light, dark and color themes

Open **My account** and go to **Appearance**. Every user and administrator has their own choice.

- **Overall appearance**: **System** is light or dark like the device. **Light** and **Dark** stay that way on every device.
- **Color theme**: select a circle. The last one is your own color, which you choose with the slider.
- **Restore default** goes back to **System** and the graphite theme.

A choice shows at once, is saved with the account and applies on all devices. Before sign-in and after sign-out, pages are graphite and
light or dark like the device.

## For developers

The API saves `mode`, `theme` and `hue` with the account. See [personal settings](../../zi-app-api/docs/security/authentication.md#personal-settings).

- `src/theme/theme.css` has every color of the app. A theme is a hue, a strength and the lightness of its accent, and all other colors follow
  from them. Use the variables, such as `var(--surface)` and `var(--muted)`, or the classes, such as `bg-surface`. Never write a fixed color,
  because it works in only one of the two modes.
- The sidebar uses the `#brand` drawing in `public/favicon.svg`. Its `.brand-mark` variables in `src/theme/theme.css` follow the accent
  and keep the coin gold and the leaves green. The standalone icon uses graphite and switches to a simpler drawing below 24 px.
- Errors, warnings, success messages and chart lines have a meaning, so they keep their colors in every theme.
- `src/theme/theme.ts` has the list of themes and puts the choice on the page. `src/theme/look-form.tsx` is the form.
- The script in `index.html` shows the colors of the last session before the first paint. They are in `localStorage` only while someone is
  signed in, and contain no account data.

To add a theme, add its name to `themes` in `theme.ts`, its three numbers to `theme.css` and its name in all languages to
`src/i18n/look-resources.ts`. The API needs no change. `tests/e2e/themes.spec.ts` then measures the contrast of every text in both modes.

The browser tests run with light colors on the desktop and dark colors on the phone, so each accessibility check covers both.
