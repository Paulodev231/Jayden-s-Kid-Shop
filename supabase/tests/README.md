# Schema tests (for developers)

Runs `schema.sql` against a plain local Postgres with stand-ins for the parts
Supabase provides (`stubs.sql`), then checks pricing, stock, permissions,
status rules and expiry (`test.sql`). Read the output: each block says what to
expect.

```bash
createdb shop_test
psql -d shop_test -f supabase/tests/stubs.sql
psql -d shop_test -f supabase/schema.sql
psql -d shop_test -f supabase/tests/test.sql
dropdb shop_test
```
