-- AlterTable
ALTER TABLE `Movie` ADD COLUMN `posterCheckedAt` DATETIME(3) NULL,
    ADD COLUMN `posterPath` VARCHAR(191) NULL,
    ADD COLUMN `tmdbId` INTEGER NULL;

