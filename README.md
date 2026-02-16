# DiaperDad - Community for Fathers

A full-stack community platform built for fathers — featuring forums, support groups, real-time messaging, articles, product reviews, events, and moderation tools.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 14 (App Router), React 18, Tailwind CSS |
| **Backend** | Node.js, Express.js, TypeScript |
| **Database** | PostgreSQL 16 + Prisma ORM |
| **Real-time** | Socket.io (WebSockets) |
| **Auth** | JWT (access + refresh tokens), bcrypt |
| **Containerization** | Docker + docker-compose |

## Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 20+ (for local development)

### Using Docker (Recommended)

```bash
# 1. Clone and navigate to the project
cd dad-platform

# 2. Create environment file
cp .env.example .env

# 3. Start all services
docker-compose up --build

# 4. Run database migrations (in a new terminal)
docker exec dad-platform-backend npx prisma migrate deploy

# 5. Seed the database with sample data
docker exec dad-platform-backend npx prisma db seed
```

The app will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:4000
- **API Health Check**: http://localhost:4000/api/health

### Local Development (Without Docker)

```bash
# 1. Start PostgreSQL (install separately or use Docker)
docker run -d --name dadspace-db -p 5432:5432 \
  -e POSTGRES_USER=dadspace -e POSTGRES_PASSWORD=dadspace123 \
  -e POSTGRES_DB=dadspace postgres:16-alpine

# 2. Setup backend
cd backend
cp ../.env.example ../.env
npm install
npx prisma generate
npx prisma migrate dev --name init
npx prisma db seed
npm run dev

# 3. Setup frontend (in a new terminal)
cd frontend
npm install
npm run dev
```

## Test Accounts

After seeding, these accounts are available:

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@dadspace.com | password123 |
| **Moderator** | mod@dadspace.com | password123 |
| **Author** | author@dadspace.com | password123 |
| **Member** | john@example.com | password123 |
| **Member** | david@example.com | password123 |
| **Member** | marcus@example.com | password123 |
| **Member** | raj@example.com | password123 |
| **Member** | tom@example.com | password123 |
| **Member** | carlos@example.com | password123 |
| **Member** | alex@example.com | password123 |

## Features

### Forums
- Category-based discussions (New Dads, Parenting Tips, Work-Life Balance, Dad Jokes, Health, Relationships)
- Upvoting, commenting with threaded replies
- Anonymous posting support
- Post bookmarking
- Pin important posts

### Support Groups
- Join/leave groups
- Group-specific posts and discussions
- Group announcements
- Member management

### Real-time Messaging
- 1-on-1 and group conversations
- Real-time message delivery via WebSocket
- Typing indicators
- Read receipts

### Articles
- Expert-authored articles
- Category filtering
- Comments on articles
- Author profiles

### Product Reviews
- Dad product reviews with star ratings
- Category browsing (Strollers, Diapers, Toys, Tech)
- Affiliate link tracking

### Events
- In-person and online events
- Event registration with capacity limits
- Event details and attendee lists

### Notifications
- Real-time notifications via WebSocket
- Notification bell with unread count
- Mark as read / mark all read

### Search
- Unified search across posts, groups, articles, and reviews
- Type filtering

### Admin & Moderation
- Content reporting system
- Moderation actions (warn, suspend, ban)
- Admin dashboard with stats
- User management and role assignment
- Audit log

## API Endpoints

### Auth (`/api/auth`)
- `POST /register` — Sign up
- `POST /login` — Log in (returns JWT)
- `POST /logout` — Log out
- `POST /forgot-password` — Request password reset
- `POST /reset-password` — Reset password
- `POST /refresh-token` — Refresh JWT
- `GET /me` — Current user profile

### Users (`/api/users`)
- `GET /:id` — Public profile
- `PUT /me` — Update profile
- `PUT /me/settings` — Update settings
- `DELETE /me` — Delete account
- `GET /me/bookmarks` — Saved posts

### Posts (`/api/posts`)
- `GET /` — List posts (with filters)
- `POST /` — Create post
- `GET /:id` — Post detail
- `PUT /:id` — Edit post
- `DELETE /:id` — Delete post
- `POST /:id/vote` — Vote on post
- `POST /:id/bookmark` — Toggle bookmark
- `GET /:id/comments` — Post comments
- `POST /:id/comments` — Add comment

### Groups (`/api/groups`)
- `GET /` — List groups
- `GET /:id` — Group detail
- `POST /:id/join` — Join group
- `POST /:id/leave` — Leave group
- `GET /:id/posts` — Group posts
- `POST /:id/posts` — Create group post
- `POST /:id/announcements` — Create announcement

### Messages (`/api/messages`)
- `GET /conversations` — List conversations
- `POST /conversations` — Start conversation
- `GET /conversations/:id` — Messages in conversation
- `POST /conversations/:id/messages` — Send message

### Articles (`/api/articles`)
- `GET /` — List articles
- `GET /:id` — Article detail
- `POST /` — Create article (Author/Admin)
- `PUT /:id` — Edit article

### Reviews (`/api/reviews`)
- `GET /` — List reviews
- `GET /categories` — Review categories
- `GET /:id` — Review detail
- `POST /` — Submit review
- `POST /:id/affiliate-click` — Track click

### Events (`/api/events`)
- `GET /` — List events
- `GET /:id` — Event detail
- `POST /` — Create event (Admin/Mod)
- `POST /:id/register` — Register
- `DELETE /:id/register` — Cancel registration

### Notifications (`/api/notifications`)
- `GET /` — List notifications
- `PUT /:id/read` — Mark as read
- `PUT /read-all` — Mark all read
- `GET /count` — Unread count

### Search (`/api/search`)
- `GET /?q=...&type=...` — Unified search

### Moderation (`/api/moderation`)
- `POST /reports` — Submit report
- `GET /reports` — List reports (Mod/Admin)
- `PUT /reports/:id` — Resolve report
- `POST /actions` — Moderation action

### Admin (`/api/admin`)
- `GET /stats` — Dashboard stats
- `GET /users` — User management
- `PUT /users/:id/role` — Change role
- `GET /audit-log` — Audit log

## Project Structure

```
dad-platform/
├── docker-compose.yml
├── .env.example
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   ├── schema.prisma      # Database schema (22 models)
│   │   └── seed.ts            # Comprehensive seed data
│   └── src/
│       ├── index.ts            # Express app entry point
│       ├── config/             # Database, JWT, Socket.io config
│       ├── middleware/         # Auth, RBAC, validation, error handling
│       ├── routes/             # 13 route files
│       ├── services/           # 13 service files (business logic)
│       ├── socket/             # WebSocket handlers
│       └── utils/              # Helpers & constants
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tailwind.config.js
│   ├── next.config.js
│   └── src/
│       ├── app/                # 30+ pages (App Router)
│       ├── components/         # 40+ React components
│       ├── lib/                # API client, socket, utilities
│       ├── hooks/              # Custom React hooks
│       └── context/            # Auth context provider
```

## Environment Variables

See `.env.example` for all required environment variables.

## License

Private - All rights reserved.
