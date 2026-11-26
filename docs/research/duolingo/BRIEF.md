# Duolingo UI Inspection Brief

Extracted via Playwright (`google-chrome`, headless) on `https://www.duolingo.com` (public landing, guest lesson, and exit-lesson modal) at `1280x800` and `360x740`.

## Screenshots Captured
- `landing/landing-1280.png` — Public landing page (1280px)
- `lesson/lesson-question-1280.png` — Live lesson question state (1280px)
- `lesson/lesson-selected-1280.png` — Live lesson selected option state (1280px)
- `lesson/lesson-checked-1280.png` — Live lesson checked feedback bar (1280px)
- `lesson/lesson-360.png` — Live lesson mobile layout (360px)
- `modals/exit-1280.png` — Live exit-lesson confirmation modal (1280px)

## Extracted Computed Styles (Exact Values)

| Element | Width / Height | Typography | Radius / Border | Spacing / Motion |
|---|---|---|---|---|
| Landing H1 | `max-w: 480px`, `h: 88px` | `32px`, weight `700` | — | — |
| Landing Primary CTA | `w: 330px`, `h: 50px` | `15px`, weight `700`, `uppercase`, `letter-spacing: 0.8px` | `12px`, `border: 0 0 4px` | `padding: 0 16px` |
| Landing Secondary CTA | `w: 330px`, `h: 50px` | `15px`, weight `700`, `uppercase`, `letter-spacing: 0.8px` | `12px`, `border: 2px 2px 4px` | `padding: 0 16px` |
| Lesson Progress Bar | `h: 16px` (`w: 886px` @ 1280px) | — | pill (`9999px`) | smooth width/transform fill |
| Lesson Close (`×`) | `18px` glyph inside hit target | — | — | `transition: filter 0.2s` |
| Lesson H1 | `max-w: 600px`, `h: 40px` | `32px`, weight `700`, `line-height: 40px` | — | — |
| Lesson Answer Card | `border-radius: 12px` | `19px`, `line-height: 20px` | `border: 2px 2px 4px` | `padding: 24px`, bottom edge sinks on press |
| Lesson Check / Continue Button | `min-w: 150px`, `h: 50px` | `17px`, weight `700`, `line-height: 20.4px`, `uppercase`, `letter-spacing: 0.8px` | `16px`, `border: 0 0 4px` | `padding: 0 16px` |
| Lesson Footer Bar | `h: 140px` (desktop) | Verdict H2: `24px`, weight `700`, `line-height: 30px` | `border-top: 2px` (`0` when checked) | `transition: max-height 0.3s ease-in-out` |
| Exit Modal | `~380px` wide white card | Centered bold title (`20px–24px`), centered stacked buttons | `20px` radius, no corner `×` | Full-width 3D primary button + flat uppercase danger link button below |

## Signed-In `/learn` Inspection (`1280x800` and `360x740`)

Inspected live in a signed-in browser session on `https://www.duolingo.com/learn` at both desktop (`1280x800`) and mobile (`360x740`).

### Desktop (`1280x800`)
| Element | Width / Height | Spacing / Layout | Notes |
|---|---|---|---|
| Left Sidebar | `256 x 800 px` | `16px` horizontal padding; `92px` logo header; `8px` gap between `52px`-tall nav items | `32x32` icons with `20px` gap to uppercase label |
| 3-Column Shell | `256px` sidebar + `1024px` main (`560px` feed + `48px` gap + `368px` rail) | `24px` top padding, `24px` left/right outer padding | Sticky right rail at `top: 24px` |
| Right Rail Stats Bar | `368 x 44 px` | `24px` gap below stats bar to first card | `~17px` gap between stat items |
| Right Rail Cards | `368px` wide | `20px` padding (`328px` inner width), `16px` gap between cards | Headings `28px` line-height; Promo CTA `328 x 50 px`; Daily Quests progress bar `18px` tall (`3px` highlight stripe) |
| Unit Banner | `560 x 118 px` | `16px` padding; `6px` gap between uppercase label (`24px` lh) and title (`28px` lh) | Guidebook/Continue button `148 x 54 px` (`24px` icon + `12px` gap) |
| Path Nodes & Curve | `70px` wide nodes (`70 x 65` visual face + 3D lip) | Sinusoidal offsets: `0, +45, +70, +45, 0, -45, -70, -45` px | Vertical gaps: `12px` (`11.85px`) on shallow steps, `20px` (`20.38px`) on peak steps |

### Mobile (`360x740`)
| Element | Width / Height | Spacing / Layout | Notes |
|---|---|---|---|
| Mobile Top Bar | `360 x 58 px` | `10px–12px` horizontal padding | Fixed top bar with stats |
| Mobile Unit Banner | `328 x 98 px` | `16px` horizontal margin (`px-4`), `16px` left / `12px` top padding | Split layout: title (`~22px` lh) on left + `56px`-wide icon-only button (`24px` icon) on right behind a vertical divider |
| Mobile Path Nodes | Same `70px` nodes & `[0, ±45, ±70, ±45]` zigzag | Same `12px` / `20px` vertical rhythm | Centered in `360px` column |
| Fixed Bottom Nav | `360 x 82 px` | `16px` horizontal padding, `48px`-tall active pill item | Fixed at bottom with rounded active indicator |
