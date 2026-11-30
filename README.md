# Campus Lost and Found Portal

A full-stack individual project built with HTML5, CSS3, JavaScript, Node.js, Express.js and MongoDB.

## Features
- Responsive home page with recently reported lost/found listings.
- Registration, login, logout and protected routes (JWT in HTTP-only cookie).
- Create item reports with optional image upload.
- Search by keyword; filter by category, location and listing type.
- Sort listings by item date (newest/oldest) — additional feature.
- Submit claims; listing owners can approve/reject claims.
- User dashboard for listings and submitted/received claims.
- Admin dashboard with statistics and listing/claim overview.
- 10 sample item records.
- Postman collection with API test examples.

## Requirements
- Node.js LTS and npm
- MongoDB Community Server running locally OR a MongoDB Atlas connection string
- VS Code (recommended)

## Setup in VS Code (Windows PowerShell)
1. Extract the ZIP and open the `campus-lost-found-portal` folder in VS Code.
2. Open Terminal > New Terminal.
3. Check installation:
   ```powershell
   node -v
   npm -v
   ```
   If `npm` is not recognized, install/reinstall the current Node.js LTS package from https://nodejs.org/, ensure the option to add Node to PATH is enabled, close every VS Code window and reopen it. Then check both commands again.
4. Install packages:
   ```powershell
   npm install
   ```
5. Copy `.env.example` to a new file named `.env`. In VS Code Explorer, right-click `.env.example` > Copy, paste, rename the copy `.env`.
6. Edit `.env`. For local MongoDB, keep:
   `MONGODB_URI=mongodb://127.0.0.1:27017/campus_lost_found`
   Change `JWT_SECRET` to a long random secret. Change the admin password before using this outside a local demo.
7. Make sure MongoDB is running. If using Atlas, replace `MONGODB_URI` with your Atlas connection string and allow your computer's IP in Atlas Network Access.
8. Insert the admin, demo user and 10 sample items:
   ```powershell
   npm run seed
   ```
9. Start the application:
   ```powershell
   npm run dev
   ```
10. Open http://localhost:3000 in your browser.

## Demo accounts
- Admin: `admin@campus.edu` / password from `ADMIN_PASSWORD` in `.env` (default `Admin@12345`)
- Student: `student@campus.edu` / `Student@123`

Change default passwords before deployment. Do not commit `.env`.

## API summary

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register |
| POST | `/api/auth/login` | Public | Login |
| POST | `/api/auth/logout` | Public | Logout |
| GET | `/api/auth/me` | Login | Current user |
| GET | `/api/items` | Public | List/search/filter/sort |
| GET | `/api/items/:id` | Public | Get one item |
| GET | `/api/items/mine` | Login | Own listings |
| POST | `/api/items` | Login | Create item (multipart form) |
| PUT | `/api/items/:id` | Owner/Admin | Update item |
| DELETE | `/api/items/:id` | Owner/Admin | Delete item |
| PATCH | `/api/items/:id/status` | Admin | Update item status |
| POST | `/api/claims` | Login | Submit claim |
| GET | `/api/claims/mine` | Login | Claims submitted by me |
| GET | `/api/claims/received` | Login | Claims on my listings |
| PATCH | `/api/claims/:id/status` | Owner/Admin | Approve/reject claim |
| GET | `/api/admin/stats` | Admin | Dashboard statistics |
| GET | `/api/admin/items` | Admin | All items |
| GET | `/api/admin/claims` | Admin | All claims |
| DELETE | `/api/admin/items/:id` | Admin | Remove listing |

### Search examples
- `/api/items?search=wallet`
- `/api/items?category=Electronics`
- `/api/items?location=Library`
- `/api/items?type=lost&sort=oldest`

## Postman testing
1. Import `postman/Campus-Lost-Found.postman_collection.json` into Postman.
2. Keep `baseUrl` as `http://localhost:3000`.
3. Send the Login demo user request first if you want to manually test authenticated APIs.
4. For cookie-based authentication, Postman normally stores the `Set-Cookie` token automatically for the same host. Keep requests on `localhost` consistently (do not mix `127.0.0.1` and `localhost`).
5. Run the collection with the Collection Runner. Some tests deliberately expect unauthorized or invalid responses. The registration test uses a timestamped email so it can be repeated.
6. Capture screenshots of the collection run, each relevant request/response, and test results for the report.

## Deployment checklist
- Use an approved Node.js hosting service and MongoDB Atlas or another approved persistent database.
- Configure `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `NODE_ENV=production` as hosting environment variables.
- Set the start command to `npm start`.
- Ensure the host supports persistent file storage if using local image uploads. For production, replace local uploads with cloud object storage.
- Use HTTPS in production. Add a CSRF strategy and stricter cookie settings before public production use.
- Never upload `.env`, database credentials, or real student personal information to GitHub.

## Project structure
```text
campus-lost-found-portal/
├── middleware/       # Authentication, admin and upload middleware
├── models/           # Mongoose User, Item and Claim schemas
├── routes/           # REST API routes
├── public/           # HTML, CSS and browser JavaScript
├── postman/          # Postman collection
├── uploads/          # Uploaded item images
├── .env.example
├── seed.js
├── server.js
└── package.json
```

## Important academic note
This is a learning starter implementation. Read and understand the code, customize the UI and feature, test every flow, and disclose AI assistance according to your instructor's rules. Do not submit it without running it, checking it, and being able to explain it in your viva.
