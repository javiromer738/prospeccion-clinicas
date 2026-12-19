-- DropIndex
DROP INDEX `PageViewDaily_date_path_source_country_key` ON `PageViewDaily`;

-- CreateIndex
CREATE UNIQUE INDEX `PageViewDaily_date_path_source_country_isDemo_key` ON `PageViewDaily`(`date`, `path`, `source`, `country`, `isDemo`);

