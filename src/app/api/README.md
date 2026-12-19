API route overview

- POST /api/auth/register, /api/auth/login, /api/auth/logout, GET /api/auth/me
- GET/POST /api/visits; DELETE /api/visits/:id
- POST /api/briefing (requires current visit reason)
- POST /api/demo/seed (synthetic demo records only)
- DELETE /api/account (deletes MongoDB records and attempts Geniffy space erasure)

All patient endpoints require an HTTP-only session cookie and scope database queries to the authenticated user.
