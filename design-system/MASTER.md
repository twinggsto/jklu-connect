# JKLU CONNECT — Master Design System Specification
**Version:** 2.0.0-PROD  
**Status:** Approved & Implemented  
**Reference Benchmark:** Linear & Cal.com Craft Standard  
**Workspace Root:** `C:\Users\techs\.gemini\antigravity\scratch\Alumini`

---

## 1. Design Philosophy & Visual Principles

JKLU CONNECT is an enterprise-grade alumni networking, mentorship, and career collaboration platform built for JK Lakshmipat University. It blends academic prestige with modern software engineering craft, drawing direct inspiration from the visual discipline of **Linear** and the interaction fluidity of **Cal.com**.

### Core Tenets

1. **Unseen Details Compound (The Emil Principle)**  
   Interfaces should feel so natural that users never have to think about them. Every tactile press, smooth popover origin, sub-200ms transition, and micro-elevation combines into an experience of effortless speed and trust.
2. **Visual Hierarchy Over Visual Noise**  
   Information lives in geometry, typography, and purposeful contrast—not decorative gradients, heavy drop shadows, or unanchored borders. Whitespace is an active structural element.
3. **Calm, High-Density Information Architecture**  
   Complex data (such as audit logs, scheduling calendars, and referral state machines) must be structured with scannable tabular layouts, clear typography, and unambiguous status identifiers.
4. **Privacy & Security by Design**  
   Privacy controls (such as the Contact Privacy Vault and Admin AAL2 Elevation) are first-class visual citizens with distinct, reassuring status cues rather than buried in menus.

---

## 2. Brand Identity & Color Palette

The color system honors the institutional identity of JK Lakshmipat University while elevating it into a contemporary, high-craft palette.

### Brand Primitives

| Token Name | Hex Code | HSL Value | Description / Usage |
| :--- | :--- | :--- | :--- |
| **JKLU Academic Terracotta** | `#D94E28` | `13 72% 50%` | Primary brand action color, key CTAs, brand highlights |
| **Terracotta Hover** | `#C23E1A` | `13 76% 43%` | Primary button hover state |
| **Terracotta Active** | `#A83414` | `13 79% 37%` | Primary button pressed/active state |
| **JKLU Navy** | `#0036A1` | `220 100% 32%` | Institutional header accents, verified alumni crest |
| **JKLU Blue** | `#0099FF` | `204 100% 50%` | Secondary focus cues, link underlines |
| **JKLU Plum** | `#994073` | `325 41% 43%` | Academic mentorship badge indicator |

### Neutral Primitives (Zinc Foundation)

| Token Name | Hex Code | Purpose |
| :--- | :--- | :--- |
| `zinc-50` | `#FAFAFA` | Application canvas background floor |
| `zinc-100` | `#F4F4F5` | Muted container backgrounds, subtle hover pills |
| `zinc-200` | `#E4E4E7` | Card borders, dividers, subtle table gridlines |
| `zinc-300` | `#D4D4D8` | Interactive input borders, control boundaries |
| `zinc-400` | `#A1A1AA` | Placeholder text, disabled icon fills |
| `zinc-500` | `#71717A` | Secondary muted metadata, caption labels |
| `zinc-600` | `#52525B` | Readable secondary labels, table column headers |
| `zinc-700` | `#3F3F46` | Body text in compact UI |
| `zinc-800` | `#27272A` | Emphasized subheaders, active tab labels |
| `zinc-900` | `#18181B` | Primary headings, dark theme elevated surfaces |
| `zinc-950` | `#09090B` | Deep contrast text, dark canvas |

---

## 3. Semantic Color Tokens

Semantic tokens separate presentation from meaning, mapped through Tailwind and CSS custom properties in `src/index.css`.

```css
:root {
  /* Canvas & Elevated Surfaces */
  --canvas: 0 0% 98%;             /* #FAFAFA */
  --surface: 0 0% 100%;           /* #FFFFFF */
  --surface-border: 240 5.9% 90%; /* #E4E4E7 */

  /* Text & Hierarchies */
  --text-primary: 240 10% 3.9%;   /* #09090B */
  --text-muted: 240 3.8% 46.1%;   /* #71717A */
  --text-secondary: 240 5.2% 33.9%;/* #52525B */

  /* Brand Primary */
  --primary: 13 72% 50%;          /* #D94E28 */
  --primary-foreground: 0 0% 100%;/* #FFFFFF */
  --primary-hover: 13 76% 43%;    /* #C23E1A */
  --primary-active: 13 79% 37%;   /* #A83414 */

  /* Muted & Secondary Elements */
  --muted: 240 4.8% 95.9%;        /* #F4F4F5 */
  --muted-foreground: 240 3.8% 46.1%;
  --secondary: 240 4.8% 95.9%;
  --secondary-foreground: 240 5.9% 10%;

  /* Status Colors */
  --success: 142 71% 45%;         /* Emerald 600 */
  --success-bg: 144 70% 96%;      /* Emerald 50 */
  --warning: 38 92% 50%;          /* Amber 500 */
  --warning-bg: 48 96% 96%;       /* Amber 50 */
  --destructive: 0 84% 60%;       /* Red 600 */
  --destructive-bg: 0 86% 97%;    /* Red 50 */

  /* Border & Focus */
  --border: 240 5.9% 90%;
  --input: 240 5.9% 90%;
  --ring: 13 72% 50%;             /* Terracotta focus outline */
}
```

---

## 4. Typography System & Hierarchy

The application employs a strict 3-tier font strategy:

1. **Headings:** **Plus Jakarta Sans**  
   Attributes: `font-heading font-semibold tracking-tight`  
   Use: Page titles, section headers, sheet headers, modal titles.
2. **Body & Controls:** **Inter**  
   Attributes: `font-sans text-sm font-normal text-zinc-700`  
   Use: Descriptive text, form labels, button labels, dropdown options.
3. **Technical & Audit Badges:** **JetBrains Mono**  
   Attributes: `font-mono tracking-normal text-xs`  
   Use: TOTP codes, 45-minute booking slot timestamps (`14:00 – 14:45 IST`), cohort tags (`'26`), database UUID identifiers, audit logs, and referral lock states (`Referral Locked: EMPLOYER_ACCEPTED`).

### Typography Scale

| Role | Font Family | Size | Weight | Tracking | Class Utility |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero / H1** | Plus Jakarta Sans | `28px (1.75rem)` | 700 / Bold | `-0.025em` | `font-heading text-2xl font-bold tracking-tight text-zinc-900` |
| **Section / H2** | Plus Jakarta Sans | `20px (1.25rem)` | 600 / Semi | `-0.02em` | `font-heading text-xl font-semibold tracking-tight text-zinc-900` |
| **Card / H3** | Plus Jakarta Sans | `16px (1.00rem)` | 600 / Semi | `-0.015em` | `font-heading text-base font-semibold tracking-tight text-zinc-900` |
| **Body (Base)** | Inter | `14px (0.875rem)` | 400 / Normal | `0` | `font-sans text-sm text-zinc-700` |
| **Control / Button** | Inter | `14px (0.875rem)` | 500 / Medium | `0` | `font-sans text-sm font-medium` |
| **Muted Caption** | Inter | `12px (0.75rem)` | 400 / Normal | `0` | `font-sans text-xs text-zinc-500` |
| **Technical Label** | JetBrains Mono | `12px (0.75rem)` | 500 / Medium | `0` | `font-mono text-xs font-medium` |
| **Micro Monospace** | JetBrains Mono | `11px (0.6875rem)`| 500 / Medium | `+0.02em` | `font-mono text-[11px] uppercase` |

---

## 5. Spacing & Sizing Scale

Adhering strictly to a 4px/8px geometric grid to preserve rhythmic harmony across desktop, tablet, and mobile displays.

- **`space-1` (4px):** Micro gaps between icon and label, inline badges.
- **`space-2` (8px):** Form input padding y, compact list gaps, chip gaps.
- **`space-3` (12px):** Button horizontal padding (sm), card sub-item padding.
- **`space-4` (16px):** Standard card inner content padding, standard button padding x, input field spacing.
- **`space-5` (20px):** Form group vertical spacing.
- **`space-6` (24px):** Card container padding, sheet section padding, table cell horizontal padding.
- **`space-8` (32px):** Page section breaks, grid row gutters.
- **`space-12` (48px):** Page header bottom margins.

---

## 6. Border, Radius & Elevation Tokens

### Canvas & Elevated Surfaces
- **Canvas floor:** `#FAFAFA` (`bg-zinc-50/80`).
- **Elevated cards & sheets:** `#FFFFFF` with `border border-zinc-200/80`.
- **Subtle Elevation Shadow:** `shadow-[0_1px_2px_rgba(15,23,42,0.04)]`.

### Tactile Highlight Utility
All primary terracotta action buttons feature a dual-shadow highlight creating tactile physical depth without heavy drop shadows:
```css
.shadow-tactile-primary {
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.25);
}
```

### Corner Radius
- **`rounded-lg` (`8px`):** Standard for inputs, buttons, and badges.
- **`rounded-xl` (`12px`):** Elevated cards, dropdown menus, popover tooltips.
- **`rounded-2xl` (`16px`):** Right-side sheets, modal dialog containers.
- **`rounded-full` (`9999px`):** User avatars, status indicator pills.

---

## 7. Buttons & Interactive States

Interactive elements follow Emil Kowalski's responsive action laws:
- **Active press feedback:** `active:scale-[0.98]`
- **Transition duration:** `150ms` with curve `cubic-bezier(0.22, 1, 0.36, 1)`.
- **Disabled state:** `opacity-50 pointer-events-none select-none`.
- **Focus ring:** `focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#D94E28] focus-visible:outline-none`.

### Button Variants

1. **`primary` (JKLU Terracotta Action):**
   `bg-[#D94E28] text-white hover:bg-[#C23E1A] active:bg-[#A83414] shadow-[0_1px_2px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.25)]`
2. **`secondary` (Neutral Zinc Surface):**
   `bg-white border border-zinc-200 text-zinc-900 hover:bg-zinc-50 active:bg-zinc-100 shadow-[0_1px_2px_rgba(15,23,42,0.04)]`
3. **`outline` (Subtle Boundary):**
   `border border-zinc-200 bg-transparent text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900`
4. **`ghost` (Border-free):**
   `bg-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900`
5. **`destructive` (Audit / High-Consequence):**
   `bg-red-600 text-white hover:bg-red-700 active:bg-red-800 shadow-sm`

---

## 8. Form Controls & Validation

Form controls are restrained, keyboard-accessible, and stateful.

- **Input / Textarea:**
  - Base: `h-10 px-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg placeholder:text-zinc-400 focus-visible:border-[#D94E28] focus-visible:ring-1 focus-visible:ring-[#D94E28] transition-colors`
  - Error: `border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500`
- **Labels:** `text-sm font-medium text-zinc-900 mb-1.5 flex items-center justify-between`
- **Error Messages:** `text-xs font-medium text-red-600 mt-1 flex items-center gap-1`

---

## 9. Cards, Tables, Sheets, Dialogs & Popovers

### Elevated Card
Built with `bg-white rounded-xl border border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]`. Interactive cards add `hover:border-zinc-300 hover:shadow-md transition-all duration-150 active:scale-[0.99]`.

### High-Density Tables (Admin & Moderation)
- Header: `bg-zinc-50/80 text-xs font-semibold text-zinc-500 uppercase tracking-wider py-3 px-4 border-b border-zinc-200`
- Row: `py-3.5 px-4 text-sm text-zinc-700 border-b border-zinc-100 hover:bg-zinc-50/60 transition-colors`
- Numeric & Timestamp Cells: Aligned with `font-mono text-xs text-zinc-600`

### Right-Side Sheets (Slide-over Panels)
Replaces intrusive centered modals for:
1. **Mentorship Booking:** Cal.com-inspired slot selection, 14-day horizon calendar, +15m buffer notification.
2. **Profile Inspection:** Comprehensive student/alumni drawer with contact vault access.
3. **Referral Request Submission:** Resume upload, notes to alumni, LinkedIn verification.

Technical Sheet parameters:
- Position: Anchored to viewport right (`right-0 top-0 bottom-0`).
- Maximum width: `sm:max-w-md md:max-w-lg lg:max-w-xl`.
- Animation: `translate-x` slide-in over 200ms with `cubic-bezier(0.32, 0.72, 0, 1)` easing.
- Backdrop: `bg-zinc-950/40 backdrop-blur-sm`.

---

## 10. Navigation & Dashboard Layouts

- **Top Navigation Bar:** Sticky top `h-16 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md z-40 px-6 flex items-center justify-between`.
- **Active Navigation Pill:** `text-sm font-medium text-zinc-900 bg-zinc-100 rounded-md px-3 py-1.5 transition-colors`.
- **Role Badges in Header:** Distinct role pill:
  - Student: `bg-sky-50 text-sky-700 border border-sky-200`
  - Alumni: `bg-amber-50 text-amber-700 border border-amber-200`
  - Admin (AAL2): `bg-emerald-50 text-emerald-800 border border-emerald-300 font-mono text-xs flex items-center gap-1`

---

## 11. Empty States, Loading Skeletons & Errors

- **Skeleton Shimmer:** Smooth 1.5s linear gradient pulse:
  `bg-zinc-200/70 animate-pulse rounded-md`
- **Zero Mock Fallbacks:** Skeletons appear exclusively while Supabase queries execute. No placeholder lorem ipsum data is ever flashed.
- **Empty State Containers:** Minimalist dashed containers with Lucide icon (`size={24}`, `strokeWidth={1.5}`), bold title in Plus Jakarta Sans, short explanatory caption, and primary terracotta action button.

---

## 12. Motion & Interaction Guidelines

### The Emil Kowalski Rules
- **No animation on high-frequency actions:** Keyboard navigation, command palette filtering, search box keystrokes happen instantly without transition delay.
- **Origin-aware Popovers:** Popover menus originate from their trigger element (`transform-origin: top left` or `bottom left`). Modals stay centered.
- **Staggered Entry:** Staggered list items load with `30ms – 50ms` delays via CSS or `motion/react`.
- **Asymmetric Timing:** Enter states are snappy (150ms ease-out); dismissal is immediate (100ms linear or 120ms ease-in).

---

## 13. Responsive Behavior

| Breakpoint | Window Width | Layout Strategy |
| :--- | :--- | :--- |
| **Mobile (`<640px`)** | Single column cards, full-width bottom/side sheets, stacked navigation tabs, horizontal overflow tables with sticky first columns |
| **Tablet (`640px – 1024px`)** | 2-column directory grids, right-side sheets (`480px` max), adaptive search bar |
| **Desktop (`>1024px`)** | 3-column directory/career grids, high-density data tables, persistent sidebar or wide sheet layout |

---

## 14. Accessibility Requirements (WCAG 2.1 AA)

- **Color Contrast:** All body text exceeds `4.5:1` against canvas/surface. Terracotta button text is pure white (`#FFFFFF`), achieving `5.2:1` contrast.
- **Focus Rings:** Unbroken `2px` focus outline with `2px` offset on all keyboard tab stops.
- **Screen Reader Announcements:** All icon-only buttons include `<span className="sr-only">Description</span>`.
- **Motion Reduction:** Handled via Tailwind `motion-reduce:transition-none motion-reduce:animate-none`.

---

## 15. Component Usage Examples

### Primary Terracotta Action Button
```tsx
import { Button } from '@/components/ui/button';
import { Sparkles } from 'lucide-react';

<Button variant="primary" size="md">
  <Sparkles className="mr-2 h-4 w-4" />
  Request Referral
</Button>
```

### Cal.com-Style Slot Indicator
```tsx
<div className="flex items-center justify-between p-3 rounded-lg border border-zinc-200 bg-white hover:border-[#D94E28] transition-colors cursor-pointer">
  <span className="font-mono text-xs font-semibold text-zinc-900">14:00 – 14:45 IST</span>
  <span className="text-[11px] font-medium text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded">
    +15m Buffer
  </span>
</div>
```

---

## 16. Design Anti-Patterns to Avoid

1. **NO Neon Oranges:** Never use blinding `#FF6600`. Use calibrated JKLU Academic Terracotta `#D94E28`.
2. **NO Excessive Drop Shadows:** Never use blurry `shadow-2xl` or tinted colored shadows. Use crisp `shadow-[0_1px_2px_rgba(15,23,42,0.04)]`.
3. **NO Decorative Border Overkill:** Do not wrap every minor item in thick borders. Use whitespace and typography hierarchy.
4. **NO Raw Inline SVG Path Strings:** Use `lucide-react` icons with `size={18}` and `strokeWidth={1.75}`.
5. **NO Unaudited Contact Leaks:** Never display raw phone/email in member cards without explicit bilateral consent or Admin AAL2 audited execution.
6. **NO Faux-Data Loading:** Never show dummy stats while Supabase fetches real data. Always use structured skeleton loaders.

---
*Authorized for JKLU CONNECT Production Frontend Overhaul.*
