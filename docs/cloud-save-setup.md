# Cloud Save Setup

## Local Development

Start the local Supabase stack (requires Docker):

```bash
rtk pnpm supabase:start
rtk pnpm supabase:reset
rtk pnpm test:db
```

Verify the stack is healthy:

```bash
rtk pnpm exec supabase status
```

The output includes the local API URL and publishable/anon key.

Set environment variables in `.env.local` (never committed):

```dotenv
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

View local email at http://127.0.0.1:54324 (Mailpit/Inbucket).

Run the local auth E2E test:

```bash
rtk pnpm test:accounts:local
```

## Hosted Deployment

1. Create a Supabase project.
2. Copy the project URL and publishable key to `.env.local`.
3. Link the project: `rtk pnpm exec supabase link --project-ref <ref>`.
4. The Magic Link email template must contain `{{ .Token }}`, not
   `{{ .ConfirmationURL }}`. Configure this in the Supabase dashboard under
   Authentication → Email Templates → Magic Link.
5. Configure a production SMTP provider for email delivery.
6. After linking and receiving explicit deployment authorization:

```bash
rtk pnpm exec supabase db push
rtk pnpm exec supabase config push
```

7. Verify RLS with two real test accounts after deployment.

## Security

- Never expose `service_role` or secret keys to Vite.
- The publishable/anonymous key is safe to include in the browser bundle.
- RLS policies enforce user isolation at the database level.
- All browser writes include explicit `user_id`.
