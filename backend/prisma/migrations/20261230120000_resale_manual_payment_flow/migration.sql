ALTER TABLE "payments"
    ADD COLUMN "receipt_data" TEXT,
    ADD COLUMN "rejection_reason" TEXT,
    ADD COLUMN "submitted_at" TIMESTAMP(6),
    ADD COLUMN "verified_at" TIMESTAMP(6),
    ADD COLUMN "seller_paid_at" TIMESTAMP(6);

ALTER TABLE "resale_listings"
    ALTER COLUMN "resale_status" TYPE VARCHAR(30);

ALTER TABLE "resale_transactions"
    ALTER COLUMN "transaction_status" TYPE VARCHAR(30);
