-- Soft delete: keep the user row, mark when it was removed.
ALTER TABLE "user" ADD COLUMN "deletedAt" TIMESTAMP(3);
