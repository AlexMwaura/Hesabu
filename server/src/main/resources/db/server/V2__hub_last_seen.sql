-- When each branch's hub last called the cloud. Hubs sync every few seconds, so a stale value means
-- the hub is off or the shop has no internet, even on a day with no sales.
ALTER TABLE branch ADD COLUMN hub_last_seen_at TIMESTAMPTZ;
