# Gate Companion — Visual Design Direction
**Research and handoff brief · 26 December 2026**

> Purpose: define a distinctive, coherent visual system for Gate Companion that can be implemented incrementally without changing the product's academic logic, data model, or existing student workflows.

## 1. The design thesis

### Quiet Momentum — an editorial study instrument

Gate Companion should feel like a calm, intelligent place to make progress: precise enough for serious preparation, expressive enough to be memorable, and warm enough that students want to return.

The visual identity should come from **typographic character, proportion, rhythm, material-like surfaces, and purposeful motion**—not from decorative dashboards, neon cyberpunk effects, generic SaaS cards, or gamified noise.

The experience has two jobs:
1. Make the next useful study action immediately understandable.
2. Make the larger preparation journey feel navigable and motivating without exaggerating progress or readiness.

The visual signature should be recognisable in a screenshot even when all decorative effects are removed.

### Principles

- **Distinctive, not distracting.** One strong visual idea per screen; everything else supports it.
- **Editorial hierarchy.** Strong page titles and section openings; compact, highly readable interface copy.
- **Quiet surfaces.** Use layout, spacing, dividers, and typography before adding another card.
- **One clear action.** Each screen should have an obvious primary action and a calm secondary path.
- **Progress with evidence.** Visual progress must reflect actual study, practice, revision, or syllabus data—not inferred mastery.
- **Mobile-first ergonomics.** The product must be excellent on a phone, not merely squeezed down from desktop.
- **Fast and respectful.** Motion communicates state; it never delays the student's work.
- **Honest states.** Loading, empty, error, offline, and success states are designed as carefully as populated screens.

## 2. What exists today (code inspection)

Current branch inspected: `v2/product-integration`.

- Main visual stylesheet: `src/styles.css` (large, accumulated stylesheet).
- Main application and navigation: `src/App.tsx`.
- Feature files: `src/features/today/TodayGuide.tsx`, `src/features/topics/TopicSupport.tsx`, `src/features/practice/PracticeCentre.tsx`.
- Entry point: `src/main.tsx`.
- Package currently uses React 19 and Vite 6. No component library or animation library is currently listed in `package.json`.

Current visual baseline:
- Manrope for most interface text; DM Mono for many labels, eyebrows, counters and technical metadata.
- Deep navy background `#0b1020`, bright lime accent `#a8f06a`, pale text `#f4f6fb`, muted blue-grey `#9aa5bd`.
- A 1120px centred shell, sticky horizontal text navigation, frequent bordered translucent cards, 7–16px corner radii.
- Many small labels and helper texts are 9–11px.
- Most styling is authored as hard-coded values in one stylesheet; only a small number of CSS custom properties currently define the theme.

This is a functional baseline, not a visual system yet. The biggest opportunity is not adding more effects; it is replacing scattered styling decisions with a deliberate token system and consistent component rules.

## 3. Proposed visual identity

### Palette direction: Ink / Chalk / Luminous Leaf

Keep the existing dark-first character and lime recognition, but make the colour relationship more mature and less like a generic neon dashboard. Reduce glow and use the accent only where it communicates action, selection, or meaningful progress.

**Dark theme — candidate starting values (test contrast in implementation):**

| Token | Candidate | Role |
|---|---:|---|
| `--canvas` | `#111419` | Main page background |
| `--surface-1` | `#181D24` | Navigation and quiet sections |
| `--surface-2` | `#202731` | Raised panels and menus |
| `--surface-3` | `#29323D` | Selected/active container |
| `--text-primary` | `#F3F1EA` | Main text, warm chalk |
| `--text-secondary` | `#B4BAC2` | Supporting text |
| `--text-muted` | `#89929D` | Low-priority metadata; never essential instructions |
| `--border-subtle` | `#303944` | Quiet separators |
| `--accent` | `#C8EF72` | Primary action and selected state |
| `--accent-strong` | `#D8F99A` | Hover/highlight only |
| `--on-accent` | `#17200D` | Text/icons on accent fills |
| `--info` | `#9CBDEB` | Neutral information |
| `--success` | `#91D4A8` | Confirmed success |
| `--warning` | `#EBC47C` | Caution / due soon |
| `--danger` | `#F08D88` | Error / destructive state |

These are a direction, not an approved final palette. Verify every text/background pairing against WCAG contrast requirements. Do not use the lime accent for small text on a light surface.

**Light theme — optional but recommended for long study sessions and bright environments:**

| Token | Candidate | Role |
|---|---:|---|
| `--canvas` | `#F4F2EC` | Warm paper background |
| `--surface-1` | `#FFFFFF` | Main reading surface |
| `--surface-2` | `#EAE8E1` | Raised/secondary surface |
| `--text-primary` | `#1B2024` | Main text |
| `--text-secondary` | `#535D66` | Supporting text |
| `--text-muted` | `#68727B` | Metadata |
| `--border-subtle` | `#D8D8D0` | Dividers |
| `--accent` | `#526F25` | Accessible action/selection colour |
| `--on-accent` | `#FFFFFF` | Text on dark green accent |

Do not implement two themes by duplicating component CSS. Keep semantic token names stable and map them to different values per theme.

### Colour rules

- Use one dominant brand accent. Do not add a rainbow of subject colours.
- Reserve semantic colours for status, not decoration.
- Status must also have a word/icon/shape; colour alone cannot communicate correctness or urgency.
- Keep backgrounds mostly neutral. Use accent fills sparingly.
- Avoid permanent neon glow, strong gradients behind every card, and low-contrast grey-on-navy copy.
- Use subtle surface steps instead of shadows on every element.

## 4. Typography system

### Recommended pairing to prototype

**Display:** Instrument Serif — use selectively for large page titles, a short editorial phrase, and rare section introductions.

**Interface/body:** Manrope — retain the current family initially. It already gives the UI a clean, geometric voice and avoids a costly full typography migration.

This gives Gate Companion a recognisable editorial signature without turning question text, navigation, forms, or data labels into decorative typography. Instrument Serif is a display voice, not a body font. If it feels too literary in real screens, test Instrument Sans as a single-family alternative before choosing another typeface.

**Remove DM Mono as a default UI voice.** The current widespread monospace labels push the interface toward a technical instrument-panel look. Use Manrope with tabular numerals for timers, counts, dates, and metrics. A monospaced face should only return if a real code/technical-content use case needs it.

### Type scale (starting points)

| Role | Desktop | Mobile | Weight / line height |
|---|---:|---:|---|
| Display / hero | 52–64px | 38–46px | Instrument Serif; 1.0–1.08 |
| Page title | 38–48px | 32–38px | Manrope 700; 1.08–1.15 |
| Section title | 24–28px | 21–24px | Manrope 700; 1.2 |
| Card / item title | 16–19px | 16–18px | Manrope 650–700; 1.3 |
| Body | 15–16px | 15–16px | Manrope 400–500; 1.55–1.7 |
| Supporting | 13–14px | 13–14px | Manrope 400–500; 1.45–1.6 |
| Metadata | 12px minimum | 12px minimum | Manrope 500–600; 1.35 |
| Numeric emphasis | 28–40px | 26–34px | Manrope 650–700; tabular numerals |

Avoid 9px instructional copy, long paragraphs in all-caps, ultra-light weights, and excessive negative tracking. Preserve user text resizing and avoid fixed-height text containers that clip enlarged text.

## 5. Layout, spacing, and shape

### Layout

**Desktop**
- Use a left navigation rail/sidebar for the primary destinations; keep it calm and narrow enough to leave the study canvas dominant.
- Main content max width: approximately 1160–1240px, with a readable content measure for study text.
- Keep one persistent top context area for exam/paper, target year, and account/settings—not a row of competing dashboard metrics.
- Use asymmetric composition sparingly: a strong main column plus a smaller contextual rail for revision due, weekly progress, or helpful links.
- Avoid forcing every feature into a three- or four-column card grid.

**Mobile**
- Replace the horizontally scrolling seven-link strip with a compact bottom navigation for the five highest-frequency destinations: Today, Plan, Learn, Practice, More.
- Put Revise, Progress, and Settings inside a clearly labelled More destination or sheet. Do not hide core functions behind ambiguous icons.
- Respect device safe areas; bottom navigation must not cover form controls, buttons, or the final list item.
- Make topic rows, answer choices, and action controls easy to tap one-handed.

### Spacing scale

Use a consistent 4px base:
- 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80px.
- Page gutter: 24–32px desktop; 16–20px mobile.
- Section spacing: 40–56px desktop; 28–36px mobile.
- Standard control height: 44–48px.
- Mobile touch targets: aim for 44×44px or larger.
- Form field gaps: 8–10px; groups: 18–24px.
- Do not add padding to every wrapper; establish spacing at section boundaries.

### Shape and depth

- Standard panel radius: 12–16px; small control radius: 8–10px; pill only for short status/filters.
- Use a consistent border treatment and only a small number of elevation levels.
- Prefer thin separators and background shifts over enclosing every row in a card.
- Reserve one distinct treatment for the primary next-action area; ordinary lists should remain lists.

## 6. Navigation and screen composition

### Overall information architecture

Keep the current product destinations and ownership intact:
- Today
- Plan
- Learn / Syllabus
- Practice
- Revise
- Progress
- Settings

The design must not change what actions do, how data is stored, or what counts as evidence.

### Today — the anchor screen

Make this the most polished screen:
1. Small contextual greeting and target exam context.
2. One strong **Next useful action** area with action, estimated time, and a plain-language reason.
3. Today's tasks as a clean ordered list, with state and quick actions.
4. Revision due as a compact queue preview.
5. A restrained weekly-progress summary.

Do not turn the top of Today into a wall of stat cards. The student's next step should be visually obvious within a few seconds.

### Plan / 7-day roadmap

- Use a readable vertical day-by-day timeline or compact day selector, not seven tiny cards.
- Distinguish planned minutes from actual completed session minutes.
- Show rescheduled/overdue states with both text and a clear visual marker.
- Keep manual task creation visible and simple.
- Completion should feel satisfying but quiet; no confetti or score inflation.

### Learn / Syllabus

- Use subject groups with clear expand/collapse affordances.
- Topic rows should expose topic name, short description, status, and confidence without crowding.
- Provide search/filter only if it materially helps navigate the syllabus.
- Show coverage as a syllabus fact, not mastery.
- Keep college curriculum mapping and resources secondary to the GATE topic itself.

### Topic study space

- Make the topic title, current status, and learning objective the visual anchor.
- Keep prerequisites, resource links, and college-course mapping in a secondary information area.
- Focus timer/session controls should be visually calm and easy to start/pause/finish.
- Keep long-form explanation readable: sensible line length, generous line height, clear subheadings.

### Practice Centre

- Give the question prompt generous reading width and spacing.
- Answer options should be large selectable rows with obvious selected/focus states.
- Keep submission and evaluation feedback in a stable location.
- Correct/incorrect feedback must be explicit text, not only green/red.
- Do not reveal private answer keys before the protected evaluation flow returns them.
- With no published questions, show a designed empty state explaining that reviewed practice content is being prepared; do not display fake sample questions as live content.

### Revision Centre

- Group items into Due today, Overdue, and Upcoming.
- Quality actions (Again / Hard / Good / Easy) need clear labels and concise explanations.
- Make the next due date and previous review context visible without overloading each row.
- Avoid making spaced repetition look like a game score.

### Progress / Insights

- Separate four truths visually: syllabus coverage, study activity, practice evidence, revision history.
- Use simple charts only when they answer a real question.
- Always label units, date range, and denominator.
- Use empty states instead of zero-value charts when there is no evidence.
- Do not create a single unsupported “readiness” percentage.

### Settings

- Put account, exam context, study availability, timezone, and appearance preferences in clearly named groups.
- Make the appearance preference (system / light / dark) understandable and persistent if implemented.
- Use explicit save feedback and distinguish saved values from unsaved edits.

## 7. Motion and interaction language

Motion should feel precise and responsive—not bouncy everywhere.

| Interaction | Recommended behaviour |
|---|---|
| Button hover/press | 120–160ms colour/opacity/scale feedback; very small movement |
| Focus ring | Immediate, clearly visible; no delayed animation |
| Accordion | 180–240ms height/opacity transition |
| Menu / bottom sheet | 200–260ms with a restrained spring or ease-out |
| Page/section change | 160–220ms opacity + 6–10px movement; avoid long theatrical transitions |
| Progress fill | 400–650ms after real data arrives; do not animate repeatedly on every render |
| Success confirmation | Brief icon/label state; no confetti |
| Loading skeleton | Soft static or very subtle shimmer; disable shimmer for reduced-motion preference |
| Focus timer | No pulsing every second; update numerals calmly |

Rules:
- Animate only transform and opacity where possible; avoid animating large blur/shadow filters.
- Do not block input while a transition runs.
- Respect `prefers-reduced-motion`: remove large movement, parallax, and decorative loops; preserve essential state changes.
- Keep the motion system consistent. A utilitarian study product should use restrained standard motion for most actions; expressive motion can be reserved for one or two meaningful milestones.

## 8. Loading, empty, error, and feedback states

Treat these as first-class components.

### Loading
- **Initial page/data load:** skeletons that match the actual upcoming layout; reserve space to prevent layout shift.
- **Small single action:** inline spinner or button loading label, with the button disabled only while the action is genuinely in flight.
- **Long operation:** progress/status message if actual steps are known. Never invent a percentage or ETA.
- **Background refresh:** keep existing content visible and show a subtle updating indicator.
- **Lazy feature load:** show a local section placeholder, not a blank page.

### Empty
Every empty state should explain:
1. What is empty.
2. Why it is empty, if known.
3. What the student can do next.
4. Whether the absence is temporary or expected.

Examples: no published questions, no revision due, no plan yet, no recorded study sessions.

### Error
- Use plain language and identify whether retry is safe.
- Keep entered form values and unsaved user work.
- Put the retry action next to the failure.
- Do not show raw database messages to students.

### Success
- Confirm what was saved or changed.
- Use short inline confirmation or toast.
- Avoid modal interruptions for routine actions.

## 9. Component inventory to design once and reuse

1. App shell / desktop sidebar / mobile bottom navigation.
2. Page header and contextual exam label.
3. Primary, secondary, quiet, destructive buttons.
4. Text input, select, textarea, checkbox, radio, segmented control.
5. Focus ring and disabled states.
6. Subject accordion and topic row.
7. Task row with lifecycle states.
8. Next-action panel.
9. Progress bar and progress summary.
10. Status pill with icon/text.
11. Resource link row.
12. Prerequisite chip/row.
13. Practice answer option and evaluation feedback.
14. Revision quality action group.
15. Modal / dialog / bottom sheet.
16. Skeleton primitives and feature-specific skeletons.
17. Empty state, error state, offline state.
18. Toast / inline save confirmation.
19. Chart frame, legend, axis labels, no-data state.
20. Form field with label, hint, error, and required state.

Each component needs default, hover, focus-visible, active, selected, disabled, loading, error, and (where relevant) success states. Do not implement states that a component does not actually support.

## 10. Responsive and accessibility acceptance checks

- Keyboard navigation works through every workflow; focus is visible and not hidden behind sticky navigation.
- Text contrast: WCAG AA target of 4.5:1 for normal text and 3:1 for large text.
- Interactive controls have clear non-colour state cues.
- Tap targets are at least 24×24 CSS pixels under WCAG 2.2; target 44×44px for the practical mobile experience.
- Text can be resized to 200% without clipping or loss of functionality.
- Test at 320px, 360px, 390px, 768px, 1024px, and 1440px widths.
- Check landscape mobile and keyboard-open form layouts.
- Check dark and light themes for every component and chart.
- Check reduced-motion setting.
- Check slow network, failed requests, empty datasets, and refresh persistence.
- Check the product with realistic long topic names and long question statements.

## 11. Resource library — where to study and what to use

These are references, not instructions to copy a framework wholesale.

### Core design systems
- **Material Design 3 — colour roles:** https://m3.material.io/styles/color/the-color-system/
  Use for semantic colour roles, surface hierarchy, and consistent light/dark mapping. Do not copy Material's default look.
- **Material Design 3 — typography:** https://m3.material.io/styles/typography/overview
  Use as a reference for role-based type hierarchy and expressive display treatments.
- **Material Design 3 — motion:** https://m3.material.io/styles/motion/overview/how-it-works
  Use to understand standard vs expressive motion and consistent motion tokens. Gate Companion should lean standard.
- **Apple Human Interface Guidelines — typography:** https://developer.apple.com/design/human-interface-guidelines/typography
  Use for legibility, hierarchy, typeface restraint, and dynamic text considerations.
- **Vercel Web Interface Guidelines:** https://vercel.com/design/guidelines
  Use as a practical interaction/accessibility checklist for keyboard operation, focus, hit targets, and responsive form behaviour.

### Tokens, colour and implementation
- **Radix Colors:** https://www.radix-ui.com/colors
  Strong reference for systematic colour scales, alpha colours, and dark/light pairs. Use it to validate a palette rather than choosing colours by eye alone.
- **Tailwind theme variables:** https://tailwindcss.com/docs/theme
  Useful explanation of design tokens as a reusable API. The project is not currently Tailwind-based; the same idea can be implemented with CSS custom properties.
- **Figma Variables:** https://help.figma.com/hc/en-us/articles/15339657135383-Guide-to-variables-in-Figma
  Use variable collections and modes to organise colour, spacing, and typography decisions.
- **Figma variable modes:** https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables
  Reference for light/dark theme modes without duplicating every component.

### Typography
- **Instrument Serif source / licence:** https://github.com/Instrument/instrument-serif
  Candidate display face. Use for large, short display text only.
- **Instrument Sans source:** https://github.com/Instrument/instrument-sans
  Alternative if the serif display voice feels too editorial.
- **Current Manrope specimen:** https://www.sharanda.com/manrope
  Retain initially for body/UI; test its weight range and readability at real mobile sizes.

### Icons
- **Lucide icon library:** https://lucide.dev/icons/
- **Lucide React implementation:** https://lucide.dev/guide/react
- **Lucide design rules:** https://lucide.dev/contribute/icons/design-principles
  Use one consistent icon family. The current project has no icon package in its package manifest; if adopting Lucide React, add only the package and icons actually needed. Standardise 20–24px size and consistent stroke. Do not mix emoji, filled icons, and multiple icon libraries in navigation.

### Motion and loading
- **Motion for React — transitions:** https://motion.dev/docs/react-transitions
  Optional library if the project needs coordinated layout/gesture transitions. Do not add it just for button hover effects; CSS is sufficient for simple states.
- **Motion for React — accessibility:** https://motion.dev/docs/react-accessibility
  Reference for reduced-motion support.
- **MDN — prefers-reduced-motion:** https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion
  Browser-level reduced-motion implementation reference.
- **NN/g — Skeleton Screens 101:** https://www.nngroup.com/articles/skeleton-screens/
  Use to choose between skeletons, spinners, and progress indicators based on wait and content shape.
- **Braid Design System — Skeleton Loader:** https://seek-oss.github.io/braid-design-system/patterns/skeleton-loader/
  Practical guidance for matching skeletons to final layout and not using skeletons for empty/error states.

### Accessibility
- **W3C WCAG 2.2:** https://www.w3.org/TR/WCAG22/
  Source of truth for contrast, resizing, focus, target size, and interaction requirements.
- **Vercel Web Interface Guidelines:** https://vercel.com/design/guidelines
  Practical implementation checklist.

## 12. Suggested implementation order

Do not redesign all screens at once. Establish the system first, then migrate in controlled slices.

**Phase A — foundation**
1. Add semantic CSS variables for colour, type, spacing, radius, border, elevation, and motion.
2. Add the display/body font pairing and remove DM Mono from ordinary labels.
3. Replace raw colour literals in global/common components with semantic tokens.
4. Define focus, disabled, selected, loading, and error states.
5. Add theme mode architecture (dark first; light theme can follow once dark tokens are stable).

**Phase B — shell and mobile**
1. Rework desktop navigation and mobile navigation.
2. Set responsive content width/gutters.
3. Standardise page header and section rhythm.
4. Verify sticky elements, safe areas, and keyboard access.

**Phase C — shared components**
1. Buttons and fields.
2. Task/topic/resource rows.
3. Status, progress, and feedback.
4. Dialog/sheet, skeleton, empty and error states.

**Phase D — feature surfaces**
1. Today first.
2. Plan and roadmap.
3. Learn/syllabus and topic study.
4. Practice and revision.
5. Progress and settings.

**Phase E — quality**
1. Mobile and desktop screenshot review.
2. Accessibility and reduced-motion review.
3. Slow-network, empty, and error-state review.
4. Performance check for font loading, animation, and bundle size.

## 13. Do not introduce

- Starfields, orbit/coordinate visuals, particles, terminal-like labels, or observatory motifs.
- Monospaced text as a decorative UI language.
- Neon glow around every panel, heavy blur, glassmorphism on every surface, or excessive gradients.
- A card for every row or every metric.
- Tiny 9px labels and low-contrast helper text.
- Bouncy motion on routine actions, perpetual background animations, parallax, or confetti.
- Generic stock illustrations or decorative AI/chatbot widgets.
- Fake activity, fake questions, mastery claims, rank predictions, or unsupported readiness scores.
- A new UI framework or component library until the existing implementation has been audited against the chosen system.

## 14. Definition of done

The visual system is ready when:
- Every screen uses the same semantic colour/type/spacing tokens.
- The product is recognisable without relying on a decorative background.
- Today makes the next action obvious.
- A student can study, answer, revise, and navigate comfortably on a 360px-wide phone.
- No essential text falls below the chosen readable minimum.
- Loading, empty, error, success, selected, disabled, and focus states are consistent.
- Motion is purposeful and reduced-motion-safe.
- Progress visualisations preserve the product's evidence distinctions.
- No academic, account, planning, or assessment behaviour changes as a side effect of the visual pass.

---

**Implementation boundary:** This document is a design handoff only. It does not change application styles, feature behaviour, database content, or production deployment. Prototype the palette and typography on Today first, review it on a real phone, then apply the tokens to the remaining surfaces.
