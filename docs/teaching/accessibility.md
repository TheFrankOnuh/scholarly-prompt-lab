# Accessibility of Teaching Mode

Teaching Mode follows the Lab's existing design system: the same fonts (served by the Lab itself, no remote fonts), colours, controls and focus indicators, in light and dark themes.

## Design

- **Keyboard.** Every control is a native button, link, input, select or details element. The teaching navigation and the sub-navigation are tab lists: arrow keys move between tabs, Home and End go to the first and last group. The presentation view is a modal dialog: Left and Right move between stages, Escape closes it, and focus stays inside it.
- **Focus.** Moving to another area moves focus to its heading, so screen-reader users hear where they are. Status messages (saved, imported, released) are announced in a polite live region.
- **Structure.** Each area has one level-2 heading; tables have captions and header cells; every form field has a visible label; groups of radio buttons are fieldsets with legends.
- **Not colour alone.** Differences, statuses and comparison marks use text, shape and letters as well as colour: struck-through and underlined words in differences, with a text explanation; "Proposed: not released" and "Approved" written out; the dot plot uses ■ B, ● E, ◆ D and ▲ T, and has a full text alternative.
- **Touch.** Controls are at least 40 pixels tall on touch screens.
- **Small screens.** The five teaching groups sit in the Lab's bottom bar on phones and tablets; sub-areas scroll sideways; wide tables scroll inside their own focusable region.
- **Reduced motion.** No animation is used.
- **Languages.** Student and record text is marked so that the interface translation leaves it unchanged. Text fields follow the direction of the script typed into them.

## Automated checks

Run with axe-core 4 (WCAG 2.0, 2.1 and 2.2, levels A and AA) on all sixteen Teaching Mode areas of the Spark 2027 demonstration, at desktop (1440 × 900), tablet (iPad) and phone (iPhone 13) sizes, in light and dark themes (dark at desktop size), with a check for sideways scrolling of the page. Script: `tests/e2e/teaching-accessibility.e2e.js`.

Result on 14 December 2026, after fixes: **no violations, no sideways page scrolling.** The first run found and led to fixes for: the contrast of the "rejected" tag; the report preview in dark mode (now always dark text on a white page, as in the Methods report); accessible names of some buttons that did not contain their visible text (WCAG 2.5.3); and a scrollable dot plot that could not be reached by keyboard.

## Not yet done

Automated checks cannot find every barrier. Teaching Mode has **not** been tested with screen readers (NVDA, JAWS, VoiceOver, TalkBack) or by disabled users. The Lab's [screen-reader test script](../accessibility-testing.md) can be extended with Teaching Mode tasks: open Teaching Mode; open the demonstration; read the comparison for Student B; approve and release a defence question; import a submission; return to Research Mode.
