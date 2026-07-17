# Employee Management System (EMS)

A full-stack Employee Management System with JWT authentication, role-based
access control, organizational hierarchy, and a dashboard — built for the
Full Stack Developer hiring assignment.

**Stack:** React + TypeScript + Tailwind CSS (frontend) · Node.js + Express (backend) ·
MongoDB + Mongoose (database) · JWT + bcrypt (auth)

---

## 1. Project structure

```
ems/
├── backend/          Express API (JWT auth, RBAC, CRUD, org hierarchy)
│   └── src/
│       ├── config/        Mongo connection
│       ├── models/         Employee model (also the user/auth model)
│       ├── middleware/    auth (JWT), role guard, error handler
│       ├── controllers/   auth, employee, dashboard, org-tree, CSV import
│       ├── routes/        /api/auth, /api/employees, /api/organization
│       └── utils/         validators, seed script
├── frontend/         React + TS + Tailwind SPA
│   └── src/
│       ├── api/             axios client (attaches JWT, handles 401)
│       ├── context/         Auth + Theme (dark mode) providers
│       ├── layouts/         Sidebar app shell
│       ├── pages/           Login, Dashboard, Employees, Employee form/profile, Org chart
│       └── routes/          Protected route / role guard
└── docker-compose.yml  mongo + backend + frontend, one command up
```

## 2. Roles & permissions

| Action                              | Super Admin | HR Manager | Employee        |
|--------------------------------------|:-----------:|:----------:|:---------------:|
| View dashboard & employee list       | ✅           | ✅          | ❌ (own profile only) |
| Create / edit employees              | ✅           | ✅          | ❌ (own limited fields) |
| Delete employees (soft delete)       | ✅           | ❌          | ❌                |
| Assign `SUPER_ADMIN` role            | ✅           | ❌          | ❌                |
| Assign reporting manager             | ✅           | ✅          | ❌                |
| View organization tree               | ✅           | ✅          | ✅                |

An Employee can edit only `name`, `phone`, `profileImage`, and `password` on
their own record — enforced server-side regardless of what the client sends.

## 3. Local setup

### Prerequisites
- Node.js 18+
- MongoDB running locally (or update `MONGO_URI` to point at Atlas/another instance)

### Backend
```bash
cd backend
cp .env.example .env      # edit JWT_SECRET, MONGO_URI as needed
npm install
npm run seed               # creates a Super Admin, HR Manager, and sample employees
npm run dev                 # starts on http://localhost:5000
```

Seeded logins (all set in `src/utils/seed.js`):
| Email             | Password     | Role         |
|-------------------|--------------|--------------|
| admin@ems.com      | Admin@123    | Super Admin  |
| hr@ems.com         | Hr@12345     | HR Manager   |
| dlee@ems.com       | Employee@123 | Employee (manager) |

### Frontend
```bash
cd frontend
cp .env.example .env       # VITE_API_URL, defaults to http://localhost:5000/api
npm install
npm run dev                 # starts on http://localhost:5173
```

### With Docker
```bash
docker-compose up --build
```
This starts MongoDB, the API (port 5000), and the built frontend served via
nginx (port 5173). Run `docker-compose exec backend npm run seed` once to
seed sample data.

### Tests
```bash
cd backend
npm test
```

## 4. API documentation

Base URL: `http://localhost:5000/api`. All routes except `/auth/login` require
`Authorization: Bearer <token>` (the token is also set as an httpOnly cookie
on login).

### Auth
| Method | Route              | Access | Description |
|--------|--------------------|--------|--------------|
| POST   | `/auth/login`       | Public | Returns `{ token, user }` |
| POST   | `/auth/logout`      | Any    | Clears auth cookie |
| GET    | `/auth/me`          | Any    | Returns the current user |

### Employees
| Method | Route                          | Access                | Description |
|--------|--------------------------------|------------------------|--------------|
| GET    | `/employees`                    | Super Admin, HR        | List with `search`, `department`, `role`, `status`, `sortBy`, `sortOrder`, `page`, `limit` |
| POST   | `/employees`                    | Super Admin, HR        | Create employee (HR cannot set role `SUPER_ADMIN`) |
| GET    | `/employees/:id`                 | Self, Super Admin, HR   | Get one employee |
| PUT    | `/employees/:id`                 | Self (limited fields), Super Admin, HR | Update employee |
| DELETE | `/employees/:id`                 | Super Admin only       | Soft delete (`isDeleted: true`, status set to inactive) |
| GET    | `/employees/:id/reportees`        | Any authenticated      | Direct reports of an employee |
| PATCH  | `/employees/:id/manager`          | Super Admin, HR        | Reassign reporting manager; rejects self-reference and circular chains |
| GET    | `/employees/stats/dashboard`      | Super Admin, HR        | Totals, active/inactive, department count + breakdown |
| POST   | `/employees/import` (multipart `file`) | Super Admin, HR   | Bulk-create from CSV (`employeeId,name,email,phone,password,department,designation,salary,joiningDate,role,status`) |

### Organization
| Method | Route                  | Access             | Description |
|--------|-------------------------|--------------------|--------------|
| GET    | `/organization/tree`     | Any authenticated  | Nested reporting tree from root(s) down |

### Validation
Both frontend and backend validate: required fields, email format, phone
format, non-negative salary, valid ISO dates, and enum values for role/status.
Backend validation is authoritative (`express-validator` + Mongoose schema
validation) — the frontend checks exist for a fast, friendly UX.

## 5. Bonus features implemented
- ✅ Pagination (employee list)
- ✅ Soft delete (employees are flagged `isDeleted`, not removed)
- ✅ CSV import
- ✅ Dashboard charts (department bar chart, active/inactive pie chart via Recharts)
- ✅ Dark mode (class-based Tailwind theme, persisted to localStorage)
- ✅ Docker (backend + frontend + mongo via `docker-compose.yml`)
- ✅ Unit tests (Jest + Supertest for auth/health/protected-route behavior)
- ⬜ Live deployment — not deployed in this environment; `docker-compose up`
  reproduces the full stack locally or on any Docker host.

## 6. Notes on design decisions
- The Employee document doubles as the auth/user record (fields: `password`,
  `role`) rather than maintaining a separate `User` collection — matches the
  assignment's single `employees` table implied by the field list, and keeps
  the reporting-manager relationship a simple self-reference.
- Circular reporting is prevented by walking up the proposed manager's chain
  before saving; if the current employee's id appears in that chain, the
  update is rejected with a clear error.
- Soft-deleted employees are excluded from every read query via a shared
  `isDeleted: { $ne: true }` filter, and their direct reports are detached
  (`reportingManager` set to `null`) so the tree never dangles.
