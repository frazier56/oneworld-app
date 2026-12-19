-- PROPOSED, NOT APPLIED. Switch ID provider from truora (no keys exist) to veriff (keys pasted 19 Dec).
-- checks_live stays false: no nudge banners. identity_gates all stay enabled=false: nothing blocks.
update public.identity_config set provider='veriff', updated_at=now() where id=true;
