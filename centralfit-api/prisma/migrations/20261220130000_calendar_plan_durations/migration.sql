ALTER TABLE "Plan"
ADD COLUMN "durationValue" INTEGER NOT NULL DEFAULT 30,
ADD COLUMN "durationUnit" TEXT NOT NULL DEFAULT 'days';

UPDATE "Plan"
SET "durationValue" = "durationDays";

ALTER TABLE "Plan"
DROP COLUMN "durationDays";
