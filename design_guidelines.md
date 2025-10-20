# Fanta Carmelo - Design Guidelines

## Design Approach

**Selected Approach:** Design System (Material Design-inspired with custom refinements)

**Justification:** This is a utility-focused, information-dense application where functionality and usability are paramount. The app requires clear information hierarchy for tracking actions, scores, and weekly drafts. Users need quick access to features without visual distraction. A systematic approach ensures consistency across the multi-user experience and maintains clarity on mobile devices.

**Key Design Principles:**
- Mobile-first responsive design (primary use case is smartphones)
- Clear visual hierarchy for scores and actions
- Instant feedback for user interactions (selections, scoring updates)
- High contrast for easy scanning of action lists
- Accessibility and readability in various lighting conditions

## Core Design Elements

### A. Color Palette

**Light Mode:**
- Primary: 212 100% 47% (vibrant blue - for headers, active states)
- Secondary: 142 71% 45% (green - for positive scores, completed actions)
- Background: 0 0% 100% (pure white)
- Surface: 220 13% 97% (light gray for cards)
- Text Primary: 222 47% 11% (near black)
- Text Secondary: 215 16% 47% (gray)
- Border: 214 32% 91% (light borders)
- Error/Warning: 0 84% 60% (red for conflicts)
- Accent: 271 91% 65% (purple for special actions +5)

**Dark Mode:**
- Primary: 212 100% 60% (brighter blue)
- Secondary: 142 71% 55% (brighter green)
- Background: 222 47% 11% (dark navy)
- Surface: 217 33% 17% (elevated dark gray)
- Text Primary: 210 40% 98% (near white)
- Text Secondary: 215 20% 65% (light gray)
- Border: 215 28% 25% (dark borders)
- Error/Warning: 0 84% 65% (brighter red)
- Accent: 271 91% 70% (brighter purple)

### B. Typography

**Font Families:**
- Primary: 'Inter' (Google Fonts) - for all UI text, excellent readability
- Numeric: 'JetBrains Mono' (Google Fonts) - for scores and point values

**Hierarchy:**
- Hero/Page Title: text-4xl font-bold (36px, 700 weight)
- Section Headers: text-2xl font-semibold (24px, 600 weight)
- Card Titles: text-lg font-medium (18px, 500 weight)
- Body Text: text-base font-normal (16px, 400 weight)
- Caption/Meta: text-sm font-normal (14px, 400 weight)
- Score Numbers: text-3xl font-mono font-bold (30px, mono, 700 weight)

### C. Layout System

**Spacing Primitives:** Use Tailwind units of 2, 4, 6, 8, and 12 for consistency
- Small spacing: p-2, m-2 (0.5rem) - between list items
- Medium spacing: p-4, m-4 (1rem) - card padding
- Large spacing: p-6, m-6 (1.5rem) - section separation
- XL spacing: p-8, m-8 (2rem) - page margins
- XXL spacing: p-12, m-12 (3rem) - major section breaks

**Grid System:**
- Mobile: Single column, full-width
- Tablet: 2-column for action lists
- Desktop: max-w-4xl centered container

### D. Component Library

**Navigation:**
- Fixed bottom navigation bar on mobile (Home, Actions, Draft, Leaderboard)
- Top header with user indicator and current week
- Hamburger menu for settings/action management

**Cards:**
- Elevated cards with rounded-lg corners
- Shadow-md for depth
- Border-l-4 with color coding by point value (+1 blue, +2 green, +3 orange, +5 purple)
- Hover state: shadow-lg and subtle scale transform

**Action Items:**
- Large tap targets (min-h-16) for mobile
- Checkbox on left, action name centered, point badge on right
- Selected state: background color change + checkmark animation
- Disabled state (already selected by other user): opacity-50 with lock icon

**Buttons:**
- Primary: Solid background with primary color, white text, rounded-lg, px-6 py-3
- Secondary: Outline variant with border-2, transparent background
- User Selection (Home): Large rounded-xl cards with user name, min-h-32, hover elevation

**Score Display:**
- Large numeric display with monospace font
- Color-coded bars showing relative scores
- Weekly vs Total toggle switch
- Animated counter when scores update

**Lists:**
- Grouped by point value (+1, +2, +3, +5) with section headers
- Alternating subtle background for better scanning
- Swipe actions on mobile for quick selection

**Forms (Action Management):**
- Inline editing for action names
- Dropdown for point value selection
- Delete button with confirmation modal
- Add new action: floating action button (FAB) bottom-right

**Modals:**
- Full-screen on mobile, centered on desktop
- Backdrop with backdrop-blur-sm
- Smooth slide-up animation on mobile

**Draft Interface:**
- Drag-and-drop for action selection (desktop)
- Tap to select with counter (mobile)
- Visual indication of available vs selected actions
- Confirmation step before saving

### E. Interactions & Feedback

**Animations:** Minimal, purposeful only
- Checkbox selection: 200ms ease-in-out scale + checkmark draw
- Score updates: 300ms counter animation
- Card hover: 150ms elevation change
- Page transitions: 200ms fade
- No background animations, no parallax, no decorative motion

**Loading States:**
- Skeleton screens for action lists
- Spinner for score updates
- Progress bar for draft submission

**Real-time Updates:**
- Toast notifications when other user selects an action
- Pulsing indicator on leaderboard when scores change
- Subtle border flash on newly unavailable actions

## Responsive Breakpoints

- Mobile: 320px - 640px (primary design target)
- Tablet: 641px - 1024px
- Desktop: 1025px+ (max-w-4xl container)

## Additional Notes

- Maintain consistent dark mode across all inputs and form fields
- Ensure touch targets are minimum 44x44px for mobile accessibility
- Use system fonts as fallbacks for faster loading
- Implement optimistic UI updates for better perceived performance
- Keep action lists scannable with clear visual grouping and spacing