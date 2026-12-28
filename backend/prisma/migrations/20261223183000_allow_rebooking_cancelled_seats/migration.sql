ALTER TABLE "tickets" DROP CONSTRAINT IF EXISTS "unique_ticket_per_seat";
DROP INDEX IF EXISTS "unique_ticket_per_seat";
