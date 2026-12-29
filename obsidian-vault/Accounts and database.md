---
tags: [backend]
---
# Accounts and database

- Routes: `app/api/auth/*`, `app/api/profiles/*`
- Passwords use bcrypt. The session is a 7-day httpOnly cookie signed with `JWT_SECRET`.
- `lib/mongodb.js` connects with `MONGODB_URI`. If it is missing, accounts answer 503 with a clear message and [[Fit check]] keeps working.
- Each account keeps up to 3 body profiles (`models/User.js`).

Setup steps: [[Run and deploy]]. Part of [[Architecture]].
