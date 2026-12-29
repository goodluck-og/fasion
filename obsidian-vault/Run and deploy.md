---
tags: [ops]
---
# Run and deploy

**VS Code:** copy `.env.example` to `.env.local`, run `npm install`, press F5.

**Live:** Vercel project `fasion` deploys the `main` branch. After changing an environment variable, redeploy.

> [!warning] Demo lock
> If `NEXT_PUBLIC_DEMO_END_DATE` is set on Vercel, the public pages show "demo has ended" after that day. It is not set for this project.

`localhost` links only work on your own computer. See [[Open tasks]] and [[Accounts and database]].
