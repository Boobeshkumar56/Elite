# Elite Faculty Portal 🎓

Elite Faculty Portal is a premium, high-fidelity React web application designed for academic coordinators and faculty members. It provides a modern, seamless experience for managing student records, tracking attendance (Normal and Elite cohorts), analyzing performance trends, and managing user access privileges.

Developed with React 19, Vite, Tailwind-free vanilla CSS (utilizing glassmorphism, responsive micro-animations, and CSS variables), Supabase (PostgreSQL), and Clerk for enterprise-grade authentication.

---

## 🚀 Key Features

- **📊 Dashboard Overview**: View database connectivity states, cohort metrics (Elite Batches 1, 2, 3 & Normal students), real-time attendance rate trends, and low attendance flags (below 85%).
- **👥 Student Management**:
  - Organized visual cohorts with collapsible cards.
  - Interactive search and filter controls.
  - Profile inspection drawer with academic metrics.
  - Add single students or batch import via CSV.
  - Drag-and-drop mechanics to reassign students to different batches.
- **📅 Attendance Tracker**:
  - Single-click attendance toggles (`Present`, `Absent`, `OD`).
  - Activity remarks input for On-Duty (`OD`) logs (e.g. placements, sports).
  - Bulk cohort actions (Mark All Present, Mark All Absent).
  - Date-picker attendance logging and auto-save indicators.
  - Advanced Export/Print utility for spreadsheet integrations.
- **🛡️ Admin Console**:
  - Role-based Access Control (RBAC) whitelist configuration.
  - Authorize/revoke access for specific faculty email addresses.
  - Toggle administrator rights.
  - Security locks preventing self-deletion and safeguarding the bootstrap admin.

---

## 🛠️ Tech Stack & Architecture

```mermaid
graph TD
    A[Clerk Auth Guard] -->|Authenticated| B[React Single Page Application]
    B -->|Database State & Whitelist Queries| C[Supabase Client]
    C -->|PostgreSQL Data Sync| D[(Supabase Database)]
    B -->|Navigation & Views| E[Dashboard Overview]
    B -->|Navigation & Views| F[Student Manager]
    B -->|Navigation & Views| G[Attendance Tracker]
    B -->|Navigation & Views| H[Admin Console Whitelist]
    B -->|Styling Engine| I[Vanilla CSS Theme System]
```

- **Frontend**: React 19 (Hooks, Context, Memoization), Vite (Speedy ESM bundler), Lucide React (Icons).
- **Styling**: Premium custom CSS variables, dark-mode styling, glassmorphism card layouts, and CSS keyframe animations.
- **Authentication**: [Clerk React SDK](https://clerk.com) for secure user sessions, OAuth (Google Sign-In), and profile management.
- **Database Backend**: [Supabase PostgreSQL](https://supabase.com) for persistent relational storage, with Realtime capability and SQL-defined schema integrity.

---

## 📋 Database Setup

The backend runs on PostgreSQL. Run the following setup files in your **Supabase SQL Editor**:

1. **Schema Initialization**: Execute [Database.sql](file:///home/boobesh/projects/Elite/Database.sql) to define the base tables:
   - `students` (stores demographics, roll numbers, and batch details).
   - `attendance` (tracks dates, statuses, and remarks with a unique index per student/date).
2. **Migration & Whitelist Setup**: Execute [migration.sql](file:///home/boobesh/projects/Elite/migration.sql) to apply column flexibility and provision the `allowed_faculties` access whitelist.

### Seed Admin Credentials
Be sure to update the email in [migration.sql:L38-39](file:///home/boobesh/projects/Elite/migration.sql#L38-L39) to match your primary administrator's email address before executing:
```sql
INSERT INTO public.allowed_faculties (email, name, is_admin)
VALUES ('your-email@example.com', 'Admin User', TRUE)
ON CONFLICT (email) DO UPDATE SET is_admin = TRUE;
```

---

## ⚙️ Environment Configuration

1. Duplicate the `.env.example` file to create your own local `.env`:
   ```bash
   cp .env.example .env
   ```
2. Populate the environment variables:
   - **`VITE_SUPABASE_URL`**: Your Supabase Project API URL.
   - **`VITE_SUPABASE_ANON_KEY`**: Your Supabase Public Anonymous API Key.
   - **`VITE_CLERK_PUBLISHABLE_KEY`**: Your Clerk Publishable API Key.
   - **`VITE_PRIMARY_ADMIN_EMAIL`**: The email address of the bootstrap administrator (acts as an automatic bypass and cannot be removed).

See [.env.example](file:///home/boobesh/projects/Elite/.env.example) for placeholder definitions.

---

## 💻 Local Development

1. **Install Dependencies**:
   ```bash
   npm install
   ```
2. **Start Development Server**:
   ```bash
   npm run dev
   ```
   Open the browser at [http://localhost:5173](http://localhost:5173).
3. **Build Code Validation & Linting**:
   Ensure zero warnings/errors in compilation:
   ```bash
   npm run lint
   npm run build
   ```

---

## 🛡️ Access Control & Security Model

The system operates a multi-tiered security model to protect student records:

1. **Authentication Guard**: Unauthenticated requests are immediately redirected to the Clerk authentication wrapper.
2. **Whitelist Authorization**: On login, the user's primary email address is checked against the database whitelist (`allowed_faculties`).
   - If not present: Access is restricted, and a clean "Access Denied" screen prompts them to switch accounts.
   - If present: User access is granted.
3. **Admin Privileges**: Whitelisted users with `is_admin = true` or matching the `VITE_PRIMARY_ADMIN_EMAIL` bypass are granted access to the Admin panel to modify whitelists.
4. **Self-Service Lockout**: Administrators are barred from removing their own accounts or revoking their admin rights to prevent system lockouts.

---

## 📂 Project Structure

```
├── .env.example          # Environment variables template
├── .gitignore            # Git exclusion definitions
├── Database.sql          # Base database table definitions
├── migration.sql         # DB fixes, whitelist tables, and seed admin
├── package.json          # Dependency and script definitions
├── vite.config.js        # Vite compilation configuration
├── eslint.config.js      # Strict code standard settings
├── src/
│   ├── main.jsx          # Entry point
│   ├── App.jsx           # App layout, auth gates, and routing
│   ├── App.css           # Global layout & styling variables
│   ├── index.css         # Reset and global utilities
│   ├── lib/
│   │   └── supabaseClient.js  # Supabase client setup
│   └── components/
│       ├── BottomNav.jsx          # Dashboard navbar and profile triggers
│       ├── Login.jsx              # Custom styled Clerk OAuth wrappers
│       ├── DashboardOverview.jsx  # Cohort metrics and system health indicators
│       ├── StudentManager.jsx     # Visual cohorts, drag-and-drop, & CSV imports
│       ├── AttendanceManager.jsx  # Quick attendance tables & reports exporter
│       └── AdminManager.jsx       # Whitelist logs and security managers
└── supabase/
    └── schema.sql        # Reference PostgreSQL schema definitions
```

---

## 📄 License
This project is proprietary and intended for academic administration. All rights reserved.
