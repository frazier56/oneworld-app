# CARFLOW5: no server change needed
Add is a plain INSERT (the existing unique owner constraint turns a second row into error 23505, which the client reads as "a car already exists"). Edit is a PATCH filtered by owner_id AND id. Delete keeps the owner_id AND id filter. All three use the existing owner-only RLS policies (insert, update, delete). No policy, grant, table or function changes.
