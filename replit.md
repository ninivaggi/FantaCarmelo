# Fanta Carmelo - Fantasy Game Application

## Project Overview
Fanta Carmelo is a multi-user weekly fantasy game where two players (Lorenzo and Stefano) compete by drafting and tracking actions performed by "Carmelo" throughout the week. Players earn points based on the accuracy of their predictions and the completion of selected actions.

## Current State
**Phase:** Fully Functional - All features implemented and tested
**Last Updated:** October 21, 2025

## Recent Changes
- October 22, 2025: UI improvements for mobile experience
  - **Ordinamento azioni**: Le azioni drafted nella home sono ora ordinate per punteggio crescente (+1, +2, +3, +5)
  - **Layout storico mobile**: Lo storico usa sempre 2 colonne (Lorenzo/Stefano) anche su smartphone
  - **Fix overflow mobile**: Ridotti padding, gap e dimensioni font per evitare scroll orizzontale
- October 22, 2025: Implemented draft confirmation system with user tags
  - **Campo confirmed**: Aggiunto campo `confirmed` (boolean) allo schema draftedActions
  - **Tag utente nel modale**: Mostra badge con nome utente per azioni selezionate da altri (SOLO nel modale)
  - **Tre stati UI**: Nessun draft (Plus), Draft non confermato (Edit/Conferma), Draft confermato (Check icon)
  - **Modifica draft**: Bottone "Modifica" riapre modale con azioni pre-selezionate, permette di modificarle prima della conferma
  - **Conferma definitiva**: Bottone "Conferma" imposta confirmed=true, mostra solo icona check
  - **Endpoint API**: POST /api/drafts/confirm, DELETE /api/drafts per modifica
  - **Fix invalidazione query**: Corretta invalidazione con chiave completa ["/api/drafts", weekId]
- October 21, 2025: Implemented JSON file persistence system
  - All data (users, actions, weeks, drafts, completions, configs) saved to `data.json` in project root
  - Automatic save after every data modification (create, update, delete operations)
  - Automatic load from file on application startup
  - Data persists across server restarts - no external database required
  - Console logs show "✓ Data loaded from data.json" on startup or "✓ Initialized with default data" on first run
- October 21, 2025: Implemented weekly history system
  - Added "Storico" button in top-right corner of Home page
  - Created Storico page (/storico) showing all concluded weeks
  - Display week number, date, user scores, and action completion status for each historical week
  - Added delete functionality: removing a week from history automatically adjusts user total scores
  - Backend endpoints: GET /api/weeks/history, DELETE /api/weeks/:weekId
  - When week is deleted, all associated drafted actions and completed actions are removed
- October 21, 2025: Fixed configuration persistence and dynamic draft limits
  - **PROBLEMA 1 RISOLTO**: Admin page now loads and displays saved configuration values (not hardcoded defaults)
  - **PROBLEMA 2 RISOLTO**: Draft selection respects saved configuration limits (not fixed at 5 actions)
  - Added visual feedback: non-selectable actions display with 50% opacity in draft dialog
  - Backend validation now uses dynamic configuration instead of hardcoded limits
  - Added category-level validation to ensure correct distribution of selected actions
- October 21, 2025: Reorganized Home and Admin UI for better configuration management
  - Moved "Nuova Settimana" button from Admin to Home (center position between Draft and Azioni buttons)
  - When active week exists, button changes to "Concludi" (red destructive variant)
  - Added config limits preview in Home with colored badges (+1: blue, +2: green, +3: orange, +5: purple)
  - Moved "Salva Configurazione" button in Admin to same row as "Gestione Draft" title
  - Removed week status row and buttons from Admin config section
  - Fixed bug: new weeks now inherit configuration from "default" config
  - Config changes now immediately update preview in Home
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
- **Storage:** File-based JSON persistence (data.json) - no external database required
- **Styling:** Tailwind CSS + shadcn/ui components
- **Fonts:** Inter (primary), JetBrains Mono (numeric/scores)

### Data Schema (JSON File Storage)
All data is stored in `data.json` with the following structure:
- **users**: id, name
- **actions**: id, name, points (1, 2, 3, or 5)
- **weeks**: id, weekNumber, startDate, isActive
- **draftedActions**: id, weekId, userId, actionId, **confirmed** (boolean, default false)
  - **confirmed=false**: Draft salvato ma non confermato, mostra bottoni Edit/Conferma
  - **confirmed=true**: Draft confermato definitivamente, mostra solo icona check
- **completedActions**: id, weekId, userId, actionId
- **weeklyConfigs**: id, weekId, actions1, actions2, actions3, actionsSpecial
  - Stores draft limits per point category
  - Can save default config with weekId="default" before starting a week
  - Backend endpoints: GET /api/config/:weekId, POST /api/config

**Persistence:** File automatically saved after every create/update/delete operation. On server restart, data is loaded from `data.json`.

### Pages Structure
1. **Home (/)**: Main dashboard showing:
   - Three action buttons: Draft config, Nuova Settimana/Concludi, Manage actions
   - Config limits preview with colored badges
   - User cards (Lorenzo, Stefano) with scores and drafted actions
2. **Admin (/admin)**: Administrative panel with two tabs:
   - **Draft config tab**: Configure weekly draft limits (disabled during active week)
   - **Actions tab**: Manage actions (add, edit, delete, change points)

### Key Features
- **Weekly draft system** with configurable limits per action category
  - Default configuration stored with weekId="default"
  - New weeks automatically inherit default configuration
  - Config can be modified in Admin (disabled when week is active)
  - Config limits preview displayed in Home with colored badges
- **Home page controls**:
  - "Nuova Settimana" button creates new week (changes to "Concludi" when week active)
  - Config preview shows current limits (+1: blue, +2: green, +3: orange, +5: purple)
  - User cards show total/weekly scores and drafted actions
- **Admin panel** with week-aware UI:
  - Draft config: Edit limits (disabled during active week), "Salva Configurazione" in header
  - Actions management: Add, edit, delete actions with point values
- **Draft selection with user tags**:
  - Both players can select the same actions (no opponent blocking)
  - In modal: see badge with other player's name on actions they selected
  - Tags visible ONLY in modal, NOT in home preview
- **Three-state draft workflow**:
  - **No draft**: Shows Plus (+) button to start selection
  - **Draft saved, not confirmed**: Shows two buttons "Modifica" and "Conferma"
  - **Draft confirmed**: Shows only check icon (CheckCircle2), cannot be modified
- **Draft editing**: "Modifica" button reopens modal with previously selected actions, allows changes
- **Drafted actions display**: After draft save, selected actions appear under user cards on home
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
