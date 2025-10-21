# Fanta Carmelo - Fantasy Game Application

## Project Overview
Fanta Carmelo is a multi-user weekly fantasy game where two players (Lorenzo and Stefano) compete by drafting and tracking actions performed by "Carmelo" throughout the week. Players earn points based on the accuracy of their predictions and the completion of selected actions.

## Current State
**Phase:** Fully Functional - All features implemented and tested
**Last Updated:** October 21, 2025

## Recent Changes
- October 21, 2025: Implemented action completion toggle system in Home page
  - Drafted actions are now clickable to toggle completion state (AZIONE AVVENUTA / AZIONE NON AVVENUTA)
  - Completed actions display colored left border matching their point value
  - Scores automatically update to reflect only completed actions
  - State persists across page refreshes
- October 21, 2025: Implemented weekly configuration system with backend storage and API endpoints
- October 21, 2025: Enhanced Admin page with week-aware UI (locked config during active weeks, dual buttons)
- October 21, 2025: Simplified action selection dialog UI (single checkbox instead of double indicators)
- October 21, 2025: Added drafted actions display under user cards on home page
- October 21, 2025: Removed opponent action blocking - both players can select identical actions
- October 20, 2025: Complete schema definition for users, actions, weeks, drafted actions, and completed actions
- October 20, 2025: Design system configured with custom color palette matching design guidelines

## Project Architecture

### Tech Stack
- **Frontend:** React + TypeScript, Wouter (routing), TanStack Query (data fetching)
- **Backend:** Express.js, TypeScript
- **Storage:** In-memory storage (MemStorage)
- **Styling:** Tailwind CSS + shadcn/ui components
- **Fonts:** Inter (primary), JetBrains Mono (numeric/scores)

### Database Schema (In-Memory Storage)
- **users**: id, name
- **actions**: id, name, points (1, 2, 3, or 5)
- **weeks**: id, weekNumber, startDate, isActive
- **draftedActions**: id, weekId, userId, actionId
- **completedActions**: id, weekId, userId, actionId
- **weeklyConfigs**: id, weekId, actions1, actions2, actions3, actionsSpecial
  - Stores draft limits per point category
  - Can save default config with weekId="default" before starting a week
  - Backend endpoints: GET /api/config/:weekId, POST /api/config

### Pages Structure
1. **Home (/)**: User selection screen (Lorenzo, Stefano, or Admin)
2. **Actions (/actions)**: View and mark completed actions for the current week
3. **Draft (/draft)**: Weekly draft interface - select actions based on admin-configured limits with mutual exclusion
4. **Leaderboard (/leaderboard)**: Weekly and total season standings
5. **Admin (/admin)**: Manage actions (add, edit, delete, change points) and configure weekly draft limits

### Key Features
- **Weekly draft system** with configurable limits per action category
- **Admin panel** with week-aware UI:
  - No active week: config inputs enabled, "Salva Configurazione" visible
  - Active week: config locked (50% opacity, disabled), "Annulla Settimana" + "Concludi Settimana" buttons
- **Action selection**: Both players can select the same actions (no opponent blocking)
- **Drafted actions display**: After draft confirmation, selected actions appear under user cards on home
- **Action completion tracking**:
  - Click drafted actions to toggle between AZIONE AVVENUTA (completed) and AZIONE NON AVVENUTA (not completed)
  - Completed actions show colored left border matching point value (blue=+1, green=+2, orange=+3, purple=+5)
  - Non-completed actions have no colored border
  - Scores automatically update based on completed actions only
- **Single checkbox UI**: Clean action selection interface (removed duplicate selection indicators)
- **Point tracking**: actions worth +1, +2, +3, or +5 points
- **Real-time scoring updates** that reflect only completed actions
- **Fully responsive** design for mobile and desktop
- **Dark mode support**
- **50+ predefined actions** across 4 point categories
- **Admin mode** for managing actions and weekly configurations

### Color Scheme
- Primary (Blue): Headers, active states - hsl(212 100% 47%)
- Secondary (Green): Positive scores, completed actions - hsl(142 71% 45%)
- Accent (Purple): Special +5 point actions - hsl(271 91% 65%)
- Chart-3 (Orange): +3 point actions - hsl(24 100% 50%)

### Default Actions (50+ total)
**+1 Points (14 actions):** mal di culo da sgabello, beve un bicchiere d'acqua, doveva andare in palestra, etc.
**+2 Points (14 actions):** beve caffè mai, beve monster tutti i giorni, viene in ufficio tutti i giorni, etc.
**+3 Points (16 actions):** beve monster mai, mangia una banana, non ordina da mangiare, etc.
**+5 Points SPECIAL (8 actions):** va in chiesa, formiche in casa, litiga con un creator, scopa, etc.

## User Preferences
- Mobile-first design with large touch targets (min 44px)
- Italian language interface
- Clean, modern aesthetic with subtle animations
- High contrast for easy scanning on mobile devices
- Consistent spacing using Tailwind units (2, 4, 6, 8, 12)

## Development Notes
- Storage interface uses in-memory storage (MemStorage) as per requirements
- Users are identified by name ("Lorenzo", "Stefano", "Admin") without authentication
- Current user stored in localStorage
- Theme preference (light/dark) stored in localStorage
- All API routes prefixed with /api
- Uses TanStack Query for data fetching and caching
- Optimistic UI updates for better perceived performance
- Admin can configure weekly draft limits (actions per category)
- Draft page enforces limits based on admin configuration

## Next Steps
1. Implement backend API routes and storage interface
2. Connect frontend to backend with proper data fetching
3. Test all user journeys end-to-end
4. Ensure multi-device concurrent access works correctly
