-- =============================================================================
-- ROX COMMUNITY / TECHPERTY - HOSTINGER PRODUCTION DATABASE MIGRATION SCRIPT
-- Run this in Hostinger hPanel -> Databases -> phpMyAdmin -> SQL tab
-- Target Database: u972054666_techperty_db
-- =============================================================================

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Add missing columns to `users` table safely
ALTER TABLE `users` 
  ADD COLUMN IF NOT EXISTS `referralCode` VARCHAR(32) NULL,
  ADD COLUMN IF NOT EXISTS `membershipTier` VARCHAR(32) NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS `referredById` INT NULL,
  ADD COLUMN IF NOT EXISTS `membershipExpiresAt` DATETIME NULL,
  ADD COLUMN IF NOT EXISTS `paystackCustomerCode` VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS `paystackSubscriptionCode` VARCHAR(255) NULL;

-- Automatically assign unique membership referral codes (ROX-1001, ROX-1002, etc.) to all accounts
UPDATE `users` 
SET `referralCode` = CONCAT('ROX-', (1000 + `id`)) 
WHERE `referralCode` IS NULL OR `referralCode` = '' OR `referralCode` = 'ROX-MEMBERSHIP';

-- Add unique index on referralCode
ALTER TABLE `users` 
  ADD UNIQUE INDEX IF NOT EXISTS `uq_users_referralCode` (`referralCode`);

-- 2. Create `points_accounts` table
CREATE TABLE IF NOT EXISTS `points_accounts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL UNIQUE,
  `balance` INT DEFAULT 0,
  `lifetimeEarned` INT DEFAULT 0,
  `annualPoints` INT DEFAULT 0,
  `programmeYear` INT DEFAULT 2026,
  `isGrandChampion` BOOLEAN DEFAULT FALSE,
  `grandChampionRank` INT NULL,
  `lastDailyClaimAt` DATETIME NULL,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_annualPoints` (`annualPoints`),
  CONSTRAINT `fk_points_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Ensure all columns exist on `points_accounts` if table already exists
ALTER TABLE `points_accounts`
  ADD COLUMN IF NOT EXISTS `lastDailyClaimAt` DATETIME NULL,
  ADD COLUMN IF NOT EXISTS `annualPoints` INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `programmeYear` INT DEFAULT 2026,
  ADD COLUMN IF NOT EXISTS `isGrandChampion` BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS `grandChampionRank` INT NULL,
  ADD COLUMN IF NOT EXISTS `balance` INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `lifetimeEarned` INT DEFAULT 0;

-- 3. Create `wallets` table
CREATE TABLE IF NOT EXISTS `wallets` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL UNIQUE,
  `commissionBalance` DOUBLE DEFAULT 0,
  `totalCommissionEarned` DOUBLE DEFAULT 0,
  `totalWithdrawn` DOUBLE DEFAULT 0,
  `pendingWithdrawal` DOUBLE DEFAULT 0,
  `bankName` VARCHAR(120) NULL,
  `accountNumber` VARCHAR(30) NULL,
  `accountName` VARCHAR(160) NULL,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_wallet_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Ensure all columns exist on `wallets` if table already exists
ALTER TABLE `wallets`
  ADD COLUMN IF NOT EXISTS `commissionBalance` DOUBLE DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `totalCommissionEarned` DOUBLE DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `totalWithdrawn` DOUBLE DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `pendingWithdrawal` DOUBLE DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `bankName` VARCHAR(120) NULL,
  ADD COLUMN IF NOT EXISTS `accountNumber` VARCHAR(30) NULL,
  ADD COLUMN IF NOT EXISTS `accountName` VARCHAR(160) NULL;

-- 4. Create `referrals` table
CREATE TABLE IF NOT EXISTS `referrals` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `referrerId` INT NOT NULL,
  `referredUserId` INT NOT NULL UNIQUE,
  `referralCodeUsed` VARCHAR(32) NOT NULL,
  `status` VARCHAR(32) DEFAULT 'registered',
  `commissionEligibleUntil` DATETIME NOT NULL,
  `totalCommissionPaid` DOUBLE DEFAULT 0,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_referrerId` (`referrerId`),
  CONSTRAINT `fk_referrals_referrer` FOREIGN KEY (`referrerId`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_referrals_referred` FOREIGN KEY (`referredUserId`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Create `points_ledger` table
CREATE TABLE IF NOT EXISTS `points_ledger` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL,
  `amount` INT NOT NULL,
  `reason` VARCHAR(180) NOT NULL,
  `sourceKey` VARCHAR(140) NOT NULL UNIQUE,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_points_ledger_user` (`userId`, `createdAt`),
  CONSTRAINT `fk_points_ledger_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Create `grand_champions` table
CREATE TABLE IF NOT EXISTS `grand_champions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `programmeYear` INT DEFAULT 2026,
  `rank` INT NOT NULL,
  `userId` INT NOT NULL,
  `pointsLocked` INT DEFAULT 3000,
  `rewardTitle` VARCHAR(120) DEFAULT 'Grand Champion',
  `achievedAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_champ_year_rank` (`programmeYear`, `rank`),
  UNIQUE KEY `uq_champ_year_user` (`programmeYear`, `userId`),
  INDEX `idx_champ_year` (`programmeYear`),
  CONSTRAINT `fk_champ_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Create `commission_ledgers` table
CREATE TABLE IF NOT EXISTS `commission_ledgers` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `recipientId` INT NOT NULL,
  `sourceUserId` INT NOT NULL,
  `paymentId` INT NULL,
  `subscriptionPlan` VARCHAR(64) NOT NULL,
  `paymentAmount` DOUBLE NOT NULL,
  `commissionRate` DOUBLE DEFAULT 0.018,
  `commissionAmount` DOUBLE NOT NULL,
  `monthNumber` INT DEFAULT 1,
  `status` VARCHAR(32) DEFAULT 'credited',
  `reference` VARCHAR(120) NOT NULL UNIQUE,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_comm_recipient` (`recipientId`, `createdAt`),
  INDEX `idx_comm_source` (`sourceUserId`),
  CONSTRAINT `fk_comm_recipient` FOREIGN KEY (`recipientId`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_comm_source` FOREIGN KEY (`sourceUserId`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Create `withdrawal_requests` table
CREATE TABLE IF NOT EXISTS `withdrawal_requests` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL,
  `amount` DOUBLE NOT NULL,
  `bankName` VARCHAR(120) NOT NULL,
  `accountNumber` VARCHAR(30) NOT NULL,
  `accountName` VARCHAR(160) NOT NULL,
  `status` VARCHAR(32) DEFAULT 'pending',
  `adminNote` TEXT NULL,
  `reference` VARCHAR(120) NOT NULL UNIQUE,
  `processedAt` DATETIME NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_withd_user_status` (`userId`, `status`),
  INDEX `idx_withd_status` (`status`),
  CONSTRAINT `fk_withd_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Create `reward_tasks` table
CREATE TABLE IF NOT EXISTS `reward_tasks` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(180) NOT NULL,
  `category` VARCHAR(64) DEFAULT 'social',
  `description` TEXT NOT NULL,
  `pointsAward` INT DEFAULT 10,
  `actionUrl` VARCHAR(500) NULL,
  `isRecurring` BOOLEAN DEFAULT FALSE,
  `recurrence` VARCHAR(32) DEFAULT 'once',
  `active` BOOLEAN DEFAULT TRUE,
  `requiresProof` BOOLEAN DEFAULT FALSE,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_task_active` (`active`, `category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Create `user_task_submissions` table
CREATE TABLE IF NOT EXISTS `user_task_submissions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL,
  `taskId` INT NOT NULL,
  `status` VARCHAR(32) DEFAULT 'approved',
  `proofText` TEXT NULL,
  `proofUrl` VARCHAR(500) NULL,
  `pointsAwarded` INT DEFAULT 0,
  `reviewedAt` DATETIME NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_sub_user_task` (`userId`, `taskId`),
  CONSTRAINT `fk_sub_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sub_task` FOREIGN KEY (`taskId`) REFERENCES `reward_tasks`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Ensure Standard and Pro membership plan prices are updated
UPDATE `membership_plans` SET `priceMonthly` = 1700, `priceAnnual` = 17000, `name` = 'Standard' WHERE `slug` = 'standard';
UPDATE `membership_plans` SET `priceMonthly` = 3750, `priceAnnual` = 37500, `name` = 'Pro' WHERE `slug` IN ('pro', 'core') OR `name` = 'Pro';

SET FOREIGN_KEY_CHECKS = 1;

-- Finished! All tables, columns, and membership tier prices are now synchronized.
