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
  ADD COLUMN IF NOT EXISTS `paystackSubscriptionCode` VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS `emailVerified` BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS `phoneVerified` BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS `verificationCode` VARCHAR(12) NULL,
  ADD COLUMN IF NOT EXISTS `verificationExpiresAt` DATETIME NULL;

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
  `pendingPoints` INT DEFAULT 0,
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
  ADD COLUMN IF NOT EXISTS `pendingPoints` INT DEFAULT 0,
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
  `cashBalance` DOUBLE DEFAULT 0,
  `pendingCash` DOUBLE DEFAULT 0,
  `commissionBalance` DOUBLE DEFAULT 0,
  `pendingCommission` DOUBLE DEFAULT 0,
  `rewardCreditBalance` DOUBLE DEFAULT 0,
  `pendingRewardCredit` DOUBLE DEFAULT 0,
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
  ADD COLUMN IF NOT EXISTS `cashBalance` DOUBLE DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `pendingCash` DOUBLE DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `commissionBalance` DOUBLE DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `pendingCommission` DOUBLE DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `rewardCreditBalance` DOUBLE DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `pendingRewardCredit` DOUBLE DEFAULT 0,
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

-- 11. Ensure Membership Plans, Subscriptions, Payments, Cards, and Invoices tables exist
CREATE TABLE IF NOT EXISTS `membership_plans` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `slug` VARCHAR(40) NOT NULL UNIQUE,
  `name` VARCHAR(80) NOT NULL,
  `subtitle` VARCHAR(180) NOT NULL,
  `priceMonthly` INT NOT NULL,
  `priceAnnual` INT NOT NULL,
  `entitlements` TEXT NOT NULL,
  `accent` VARCHAR(24) NOT NULL DEFAULT 'blue',
  `featured` BOOLEAN NOT NULL DEFAULT FALSE,
  `active` BOOLEAN NOT NULL DEFAULT TRUE,
  `isStarter` BOOLEAN NOT NULL DEFAULT TRUE,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_plans_active` (`active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `subscriptions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL,
  `planId` INT NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'trialing',
  `billingPeriod` VARCHAR(16) NOT NULL DEFAULT 'monthly',
  `mode` VARCHAR(24) NOT NULL DEFAULT 'test',
  `startedAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `renewsAt` DATETIME NULL,
  `canceledAt` DATETIME NULL,
  INDEX `idx_sub_user_status` (`userId`, `status`),
  CONSTRAINT `fk_sub_user_account` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sub_plan` FOREIGN KEY (`planId`) REFERENCES `membership_plans`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `payments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL,
  `subscriptionId` INT NULL,
  `amount` INT NOT NULL,
  `currency` VARCHAR(8) NOT NULL DEFAULT 'NGN',
  `status` VARCHAR(24) NOT NULL DEFAULT 'test_success',
  `provider` VARCHAR(32) NOT NULL DEFAULT 'mock',
  `idempotencyKey` VARCHAR(120) NOT NULL UNIQUE,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_payments_user` (`userId`),
  CONSTRAINT `fk_payment_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payment_sub` FOREIGN KEY (`subscriptionId`) REFERENCES `subscriptions`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `saved_cards` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL,
  `authorizationCode` VARCHAR(120) NOT NULL,
  `bin` VARCHAR(16) NULL,
  `last4` VARCHAR(8) NOT NULL,
  `expMonth` VARCHAR(4) NOT NULL,
  `expYear` VARCHAR(6) NOT NULL,
  `cardType` VARCHAR(32) NULL,
  `bank` VARCHAR(80) NULL,
  `brand` VARCHAR(32) NULL,
  `signature` VARCHAR(120) NULL,
  `reusable` BOOLEAN NOT NULL DEFAULT TRUE,
  `isDefault` BOOLEAN NOT NULL DEFAULT TRUE,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_cards_user` (`userId`),
  CONSTRAINT `fk_card_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `invoices` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `invoiceNumber` VARCHAR(64) NOT NULL UNIQUE,
  `userId` INT NOT NULL,
  `subscriptionId` INT NULL,
  `amount` INT NOT NULL,
  `currency` VARCHAR(8) NOT NULL DEFAULT 'NGN',
  `status` VARCHAR(24) NOT NULL DEFAULT 'paid',
  `billingPeriod` VARCHAR(16) NOT NULL DEFAULT 'monthly',
  `planName` VARCHAR(80) NOT NULL,
  `dueDate` DATETIME NOT NULL,
  `paidAt` DATETIME NULL,
  `sentAt` DATETIME NULL,
  `paymentReference` VARCHAR(120) NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_invoices_user` (`userId`),
  CONSTRAINT `fk_invoice_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_invoice_sub` FOREIGN KEY (`subscriptionId`) REFERENCES `subscriptions`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `membership_plans` (`id`, `slug`, `name`, `subtitle`, `priceMonthly`, `priceAnnual`, `entitlements`, `accent`, `featured`, `active`, `isStarter`)
VALUES
(1, 'free', 'Free', 'A simple starting point for curious builders.', 0, 0, '["Community announcements","Selected technology insights","Public starter content","Basic member profile"]', 'slate', 0, 1, 1),
(2, 'standard', 'Standard', 'A focused starting point for curious builders.', 1700, 17000, '["Selected technology insights","Community announcements","Free starter classes","Basic member profile","Utility machine co-ownership opportunities","1.80% monthly commission on direct referrals for 12 months"]', 'emerald', 0, 1, 1),
(3, 'core', 'Pro', 'The practical path from ideas to systems.', 3750, 37500, '["Everything in Standard tier","Core AI learning library & advanced classes","Live workshops & mastermind sessions","Business growth challenges","Utility machine co-ownership opportunities","Grand Champion podium & leaderboard eligibility"]', 'blue', 1, 1, 1);

-- Ensure Standard and Pro membership plan prices are updated
UPDATE `membership_plans` SET `priceMonthly` = 1700, `priceAnnual` = 17000, `name` = 'Standard' WHERE `slug` = 'standard';
UPDATE `membership_plans` SET `priceMonthly` = 3750, `priceAnnual` = 37500, `name` = 'Pro' WHERE `slug` IN ('pro', 'core') OR `name` = 'Pro';

-- 12. Create `profiles` table and ensure all Phase 1 columns exist
CREATE TABLE IF NOT EXISTS `profiles` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL UNIQUE,
  `fullName` VARCHAR(160) NOT NULL,
  `avatarUrl` TEXT NULL,
  `phone` VARCHAR(40) NULL,
  `location` VARCHAR(120) NULL,
  `bio` TEXT NULL,
  `interests` TEXT NULL,
  `skills` TEXT NULL,
  `education` VARCHAR(200) NULL,
  `occupation` VARCHAR(160) NULL,
  `businessName` VARCHAR(160) NULL,
  `businessStage` VARCHAR(80) NULL,
  `learningGoals` TEXT NULL,
  `businessChallenges` TEXT NULL,
  `preferredTechnologies` TEXT NULL,
  `coOwnershipInterest` BOOLEAN DEFAULT FALSE,
  `completionPct` INT DEFAULT 20,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_profile_user` (`userId`),
  CONSTRAINT `fk_profile_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `profiles`
  ADD COLUMN IF NOT EXISTS `phone` VARCHAR(40) NULL,
  ADD COLUMN IF NOT EXISTS `bio` TEXT NULL,
  ADD COLUMN IF NOT EXISTS `skills` TEXT NULL,
  ADD COLUMN IF NOT EXISTS `education` VARCHAR(200) NULL,
  ADD COLUMN IF NOT EXISTS `occupation` VARCHAR(160) NULL,
  ADD COLUMN IF NOT EXISTS `businessName` VARCHAR(160) NULL,
  ADD COLUMN IF NOT EXISTS `businessStage` VARCHAR(80) NULL,
  ADD COLUMN IF NOT EXISTS `learningGoals` TEXT NULL,
  ADD COLUMN IF NOT EXISTS `businessChallenges` TEXT NULL,
  ADD COLUMN IF NOT EXISTS `preferredTechnologies` TEXT NULL,
  ADD COLUMN IF NOT EXISTS `coOwnershipInterest` BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS `completionPct` INT DEFAULT 20;

-- 13. Create `rewards` table
CREATE TABLE IF NOT EXISTS `rewards` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(140) NOT NULL,
  `description` TEXT NOT NULL,
  `category` VARCHAR(64) DEFAULT 'gadgets',
  `imageUrl` VARCHAR(1000) NULL,
  `pointsRequired` INT DEFAULT 100,
  `cost` INT DEFAULT 100,
  `cashComponent` INT DEFAULT 0,
  `availability` INT DEFAULT 10,
  `redemptionLimit` INT DEFAULT 1,
  `expiryDate` DATETIME NULL,
  `termsAndConditions` TEXT NULL,
  `status` VARCHAR(24) DEFAULT 'available',
  `eligibility` VARCHAR(100) DEFAULT 'All active members',
  `totalClaimed` INT DEFAULT 0,
  `featured` BOOLEAN DEFAULT FALSE,
  `isStarter` BOOLEAN DEFAULT TRUE,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_reward_cat_status` (`category`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Create `reward_redemptions` table
CREATE TABLE IF NOT EXISTS `reward_redemptions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `reference` VARCHAR(120) NOT NULL UNIQUE,
  `rewardId` INT NOT NULL,
  `userId` INT NOT NULL,
  `pointsDeducted` INT DEFAULT 0,
  `cashPaid` INT DEFAULT 0,
  `paymentReference` VARCHAR(120) NULL,
  `status` VARCHAR(32) DEFAULT 'pending',
  `voucherCode` VARCHAR(120) NULL,
  `deliveryDetails` TEXT NULL,
  `collectionLocation` VARCHAR(200) NULL,
  `adminNotes` TEXT NULL,
  `approvedAt` DATETIME NULL,
  `fulfilledAt` DATETIME NULL,
  `refundedAt` DATETIME NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_redemp_user_status` (`userId`, `status`),
  INDEX `idx_redemp_reward` (`rewardId`),
  CONSTRAINT `fk_redemp_reward` FOREIGN KEY (`rewardId`) REFERENCES `rewards`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_redemp_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Create `financial_ledger_entries` table
CREATE TABLE IF NOT EXISTS `financial_ledger_entries` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `reference` VARCHAR(120) NOT NULL UNIQUE,
  `userId` INT NOT NULL,
  `balanceType` VARCHAR(32) NOT NULL,
  `entryType` VARCHAR(24) NOT NULL,
  `amount` DOUBLE NOT NULL,
  `runningBalance` DOUBLE NOT NULL,
  `currency` VARCHAR(16) DEFAULT 'NGN',
  `category` VARCHAR(64) NOT NULL,
  `description` TEXT NOT NULL,
  `status` VARCHAR(32) DEFAULT 'completed',
  `isReversal` BOOLEAN DEFAULT FALSE,
  `reversalOfReference` VARCHAR(120) NULL,
  `reversedAt` DATETIME NULL,
  `sourceKey` VARCHAR(160) NULL UNIQUE,
  `metadata` TEXT NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_fin_ledger_user` (`userId`, `balanceType`, `createdAt`),
  INDEX `idx_fin_ledger_cat` (`category`, `status`),
  CONSTRAINT `fk_fin_ledger_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Create `partners` table
CREATE TABLE IF NOT EXISTS `partners` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NULL UNIQUE,
  `businessName` VARCHAR(180) NOT NULL,
  `slug` VARCHAR(120) NOT NULL UNIQUE,
  `logoUrl` VARCHAR(1000) NULL,
  `coverImageUrl` VARCHAR(1000) NULL,
  `description` TEXT NOT NULL,
  `category` VARCHAR(64) NOT NULL,
  `location` VARCHAR(255) NOT NULL,
  `city` VARCHAR(80) DEFAULT 'Lagos',
  `state` VARCHAR(80) DEFAULT 'Lagos',
  `country` VARCHAR(80) DEFAULT 'Nigeria',
  `phone` VARCHAR(60) NOT NULL,
  `email` VARCHAR(180) NOT NULL,
  `websiteUrl` VARCHAR(500) NULL,
  `socialLinks` TEXT NULL,
  `operatingHours` VARCHAR(255) NULL,
  `verificationStatus` VARCHAR(32) DEFAULT 'registered',
  `status` VARCHAR(32) DEFAULT 'active',
  `termsAndConditions` TEXT NULL,
  `rating` DOUBLE DEFAULT 5.0,
  `totalReviews` INT DEFAULT 0,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_partner_cat_status` (`category`, `status`),
  INDEX `idx_partner_verif` (`verificationStatus`),
  CONSTRAINT `fk_partner_manager` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. Create `partner_offers` table
CREATE TABLE IF NOT EXISTS `partner_offers` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `partnerId` INT NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `description` TEXT NOT NULL,
  `benefitType` VARCHAR(64) NOT NULL,
  `discountValue` VARCHAR(80) NOT NULL,
  `originalPrice` DOUBLE NULL,
  `discountedPrice` DOUBLE NULL,
  `eligibilityTier` VARCHAR(32) DEFAULT 'all',
  `terms` TEXT NULL,
  `validFrom` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `validUntil` DATETIME NULL,
  `maxRedemptionsTotal` INT DEFAULT 100,
  `maxRedemptionsPerUser` INT DEFAULT 1,
  `claimedCount` INT DEFAULT 0,
  `redeemedCount` INT DEFAULT 0,
  `isActive` BOOLEAN DEFAULT TRUE,
  `isFeatured` BOOLEAN DEFAULT FALSE,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_offer_partner` (`partnerId`, `isActive`),
  INDEX `idx_offer_benefit` (`benefitType`),
  CONSTRAINT `fk_offer_partner` FOREIGN KEY (`partnerId`) REFERENCES `partners`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. Create `partner_redemptions` table
CREATE TABLE IF NOT EXISTS `partner_redemptions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `voucherCode` VARCHAR(64) NOT NULL UNIQUE,
  `qrPayload` TEXT NOT NULL,
  `partnerId` INT NOT NULL,
  `offerId` INT NOT NULL,
  `userId` INT NOT NULL,
  `status` VARCHAR(32) DEFAULT 'claimed',
  `claimedAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `redeemedAt` DATETIME NULL,
  `expiresAt` DATETIME NULL,
  `scannedByUserId` INT NULL,
  `notes` TEXT NULL,
  `savingsAmount` DOUBLE DEFAULT 0,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_redemp_user_stat` (`userId`, `status`),
  INDEX `idx_redemp_partner_stat` (`partnerId`, `status`),
  INDEX `idx_redemp_voucher` (`voucherCode`),
  CONSTRAINT `fk_redemp_partner` FOREIGN KEY (`partnerId`) REFERENCES `partners`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_redemp_offer` FOREIGN KEY (`offerId`) REFERENCES `partner_offers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_redemp_user_rel` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. Create `partner_favorites` table
CREATE TABLE IF NOT EXISTS `partner_favorites` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL,
  `partnerId` INT NOT NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_user_partner_fav` (`userId`, `partnerId`),
  INDEX `idx_fav_user` (`userId`),
  CONSTRAINT `fk_fav_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fav_partner` FOREIGN KEY (`partnerId`) REFERENCES `partners`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. Create `partner_reviews` table
CREATE TABLE IF NOT EXISTS `partner_reviews` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL,
  `partnerId` INT NOT NULL,
  `offerId` INT NULL,
  `rating` INT DEFAULT 5,
  `review` TEXT NULL,
  `status` VARCHAR(32) DEFAULT 'published',
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_review_partner` (`partnerId`, `status`),
  CONSTRAINT `fk_review_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_review_partner` FOREIGN KEY (`partnerId`) REFERENCES `partners`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 21. Create `partner_issue_reports` table
CREATE TABLE IF NOT EXISTS `partner_issue_reports` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL,
  `partnerId` INT NOT NULL,
  `redemptionId` INT NULL,
  `issueCategory` VARCHAR(64) NOT NULL,
  `description` TEXT NOT NULL,
  `status` VARCHAR(32) DEFAULT 'pending',
  `adminNote` TEXT NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_issue_partner` (`partnerId`, `status`),
  CONSTRAINT `fk_issue_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_issue_partner` FOREIGN KEY (`partnerId`) REFERENCES `partners`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 22. Create `partner_support_tickets` table
CREATE TABLE IF NOT EXISTS `partner_support_tickets` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `partnerId` INT NOT NULL,
  `subject` VARCHAR(200) NOT NULL,
  `category` VARCHAR(64) NOT NULL,
  `message` TEXT NOT NULL,
  `priority` VARCHAR(24) DEFAULT 'medium',
  `status` VARCHAR(32) DEFAULT 'open',
  `adminReply` TEXT NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_ticket_partner` (`partnerId`, `status`),
  CONSTRAINT `fk_ticket_partner` FOREIGN KEY (`partnerId`) REFERENCES `partners`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 23. Create `opportunity_trackers` table
CREATE TABLE IF NOT EXISTS `opportunity_trackers` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL,
  `opportunityId` VARCHAR(120) NOT NULL,
  `status` VARCHAR(40) NOT NULL DEFAULT 'discovered',
  `selfReportedOutcome` VARCHAR(120) DEFAULT 'Under Review',
  `isVerifiedOutcome` BOOLEAN DEFAULT FALSE,
  `verifiedBy` VARCHAR(120) NULL,
  `verifiedAt` DATETIME NULL,
  `documents` TEXT NULL,
  `notes` TEXT NULL,
  `reminderDate` DATETIME NULL,
  `submittedAt` DATETIME NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_user_opp` (`userId`, `opportunityId`),
  INDEX `idx_tracker_user` (`userId`),
  INDEX `idx_tracker_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 24. Ensure `isOpportunityManager` column exists on `users`
ALTER TABLE `users` ADD COLUMN `isOpportunityManager` TINYINT(1) DEFAULT 0;

-- 25. Create `radar_opportunities` table
CREATE TABLE IF NOT EXISTS `radar_opportunities` (
  `id` VARCHAR(120) PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT NOT NULL,
  `organization` VARCHAR(255) NOT NULL,
  `category` VARCHAR(64) NOT NULL,
  `categoryLabel` VARCHAR(120) NOT NULL,
  `location` VARCHAR(120) NOT NULL,
  `isRemote` TINYINT(1) DEFAULT 0,
  `eligibility` TEXT NOT NULL,
  `requiredQualifications` TEXT NOT NULL,
  `financialValue` VARCHAR(120) NULL,
  `applicationFee` VARCHAR(120) NULL,
  `deadline` VARCHAR(64) NOT NULL,
  `closingDate` VARCHAR(64) NOT NULL,
  `publicationDate` VARCHAR(64) NOT NULL,
  `requiredDocuments` TEXT NOT NULL,
  `applicationInstructions` TEXT NOT NULL,
  `officialUrl` VARCHAR(500) NULL,
  `contactDetails` VARCHAR(255) NULL,
  `verificationStatus` VARCHAR(64) NOT NULL DEFAULT 'platform_verified',
  `applyType` VARCHAR(32) NOT NULL DEFAULT 'both',
  `featured` TINYINT(1) DEFAULT 0,
  `skills` TEXT NULL,
  `status` VARCHAR(32) DEFAULT 'active',
  `createdBy` VARCHAR(120) NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_radar_cat` (`category`),
  INDEX `idx_radar_status` (`status`),
  INDEX `idx_radar_feat` (`featured`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 26. Ensure owner accounts have admin and opportunity manager privileges
UPDATE `users` SET `role` = 'admin', `isOpportunityManager` = 1 WHERE `email` IN ('johnosifriday@gmail.com', 'johnfridayosi@gmail.com');

-- 27. Complete Learning Management System (LMS) Tables
CREATE TABLE IF NOT EXISTS `lms_courses` (
  `id` VARCHAR(120) PRIMARY KEY,
  `slug` VARCHAR(180) UNIQUE,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(64) NOT NULL,
  `categoryLabel` VARCHAR(120) NOT NULL,
  `description` TEXT NOT NULL,
  `instructorJson` TEXT NOT NULL,
  `coverImage` VARCHAR(1000) NOT NULL,
  `learningObjectivesJson` TEXT NOT NULL,
  `difficultyLevel` VARCHAR(32) NOT NULL DEFAULT 'Beginner',
  `duration` VARCHAR(64) NOT NULL,
  `durationMinutes` INT NOT NULL DEFAULT 60,
  `assessmentJson` MEDIUMTEXT NULL,
  `rating` DECIMAL(3, 2) DEFAULT 5.00,
  `reviewCount` INT DEFAULT 0,
  `enrolledCount` INT DEFAULT 0,
  `certificateEligible` TINYINT(1) DEFAULT 1,
  `published` TINYINT(1) DEFAULT 1,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_lms_category` (`category`),
  INDEX `idx_lms_published` (`published`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `lms_modules` (
  `id` VARCHAR(120) PRIMARY KEY,
  `courseId` VARCHAR(120) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT NULL,
  `orderIndex` INT NOT NULL DEFAULT 1,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_lms_mod_course` (`courseId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `lms_lessons` (
  `id` VARCHAR(120) PRIMARY KEY,
  `moduleId` VARCHAR(120) NOT NULL,
  `courseId` VARCHAR(120) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT NULL,
  `orderIndex` INT NOT NULL DEFAULT 1,
  `durationMinutes` INT NOT NULL DEFAULT 15,
  `type` VARCHAR(32) NOT NULL DEFAULT 'video',
  `videoUrl` VARCHAR(1000) NULL,
  `readingContent` MEDIUMTEXT NULL,
  `quizJson` MEDIUMTEXT NULL,
  `assignmentJson` MEDIUMTEXT NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_lms_les_mod` (`moduleId`),
  INDEX `idx_lms_les_course` (`courseId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `lms_enrollments` (
  `id` VARCHAR(120) PRIMARY KEY,
  `userId` INT NOT NULL,
  `courseId` VARCHAR(120) NOT NULL,
  `progressPct` INT DEFAULT 0,
  `lastLessonId` VARCHAR(120) NULL,
  `completedLessonsJson` TEXT NULL,
  `quizScoresJson` TEXT NULL,
  `assignmentSubmissionsJson` MEDIUMTEXT NULL,
  `certificateId` VARCHAR(120) NULL,
  `enrolledAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `completedAt` DATETIME NULL,
  UNIQUE KEY `uniq_lms_user_course` (`userId`, `courseId`),
  INDEX `idx_lms_enr_user` (`userId`),
  INDEX `idx_lms_enr_course` (`courseId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `lms_bookmarks` (
  `id` VARCHAR(120) PRIMARY KEY,
  `userId` INT NOT NULL,
  `courseId` VARCHAR(120) NOT NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_lms_user_bm` (`userId`, `courseId`),
  INDEX `idx_lms_bm_user` (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `lms_reviews` (
  `id` VARCHAR(120) PRIMARY KEY,
  `courseId` VARCHAR(120) NOT NULL,
  `userId` INT NOT NULL,
  `userName` VARCHAR(255) NOT NULL,
  `userRole` VARCHAR(120) NULL,
  `rating` INT NOT NULL DEFAULT 5,
  `comment` TEXT NOT NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_lms_rev_course` (`courseId`),
  INDEX `idx_lms_rev_user` (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `lms_certificates` (
  `id` VARCHAR(120) PRIMARY KEY,
  `certificateId` VARCHAR(120) UNIQUE NOT NULL,
  `userId` INT NOT NULL,
  `memberName` VARCHAR(255) NOT NULL,
  `courseId` VARCHAR(120) NOT NULL,
  `courseName` VARCHAR(255) NOT NULL,
  `completionDate` VARCHAR(120) NOT NULL,
  `issuingOrganisation` VARCHAR(255) NOT NULL,
  `verificationUrl` VARCHAR(1000) NOT NULL,
  `instructorName` VARCHAR(255) NOT NULL,
  `gradeOrHonor` VARCHAR(120) NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_lms_cert_id` (`certificateId`),
  INDEX `idx_lms_cert_user` (`userId`),
  INDEX `idx_lms_cert_course` (`courseId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `lms_mentors` (
  `id` VARCHAR(120) PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `avatarUrl` VARCHAR(1000) NULL,
  `organization` VARCHAR(255) NOT NULL,
  `expertiseJson` TEXT NOT NULL,
  `biography` TEXT NOT NULL,
  `experience` TEXT NOT NULL,
  `availability` VARCHAR(255) NOT NULL,
  `servicesJson` MEDIUMTEXT NOT NULL,
  `pricing` VARCHAR(255) NOT NULL,
  `rating` DECIMAL(3, 2) DEFAULT 5.00,
  `reviewsCount` INT DEFAULT 0,
  `reviewsJson` MEDIUMTEXT NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `lms_mentor_bookings` (
  `id` VARCHAR(120) PRIMARY KEY,
  `userId` INT NOT NULL,
  `mentorId` VARCHAR(120) NOT NULL,
  `mentorName` VARCHAR(255) NOT NULL,
  `service` VARCHAR(255) NOT NULL,
  `date` VARCHAR(64) NOT NULL,
  `timeSlot` VARCHAR(64) NOT NULL,
  `agenda` TEXT NOT NULL,
  `contactChannel` VARCHAR(255) NOT NULL,
  `status` VARCHAR(32) DEFAULT 'requested',
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_lms_mb_user` (`userId`),
  INDEX `idx_lms_mb_mentor` (`mentorId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 28. Unified Admin Control Centre (Audit Logs, Support Tickets, System Settings & RBAC)
ALTER TABLE `users` ADD COLUMN `adminRole` VARCHAR(64) DEFAULT 'member';
ALTER TABLE `users` ADD COLUMN `isSuspended` TINYINT(1) DEFAULT 0;
ALTER TABLE `users` ADD COLUMN `suspensionReason` VARCHAR(255) NULL;

UPDATE `users` SET `role` = 'admin', `adminRole` = 'super_admin', `isOpportunityManager` = 1 WHERE `email` IN ('johnosifriday@gmail.com', 'johnfridayosi@gmail.com');

CREATE TABLE IF NOT EXISTS `admin_audit_logs` (
  `id` VARCHAR(120) PRIMARY KEY,
  `adminId` INT NOT NULL,
  `adminName` VARCHAR(255) NOT NULL,
  `adminEmail` VARCHAR(255) NOT NULL,
  `actionType` VARCHAR(64) NOT NULL,
  `category` VARCHAR(64) NOT NULL,
  `targetEntity` VARCHAR(255) NOT NULL,
  `details` MEDIUMTEXT NOT NULL,
  `ipAddress` VARCHAR(120) NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_audit_action` (`actionType`),
  INDEX `idx_audit_admin` (`adminId`),
  INDEX `idx_audit_created` (`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `support_tickets` (
  `id` VARCHAR(120) PRIMARY KEY,
  `ticketNumber` VARCHAR(64) UNIQUE NOT NULL,
  `userId` INT NOT NULL,
  `userName` VARCHAR(255) NOT NULL,
  `userEmail` VARCHAR(255) NOT NULL,
  `category` VARCHAR(64) NOT NULL,
  `priority` VARCHAR(32) DEFAULT 'medium',
  `status` VARCHAR(32) DEFAULT 'open',
  `subject` VARCHAR(255) NOT NULL,
  `message` MEDIUMTEXT NOT NULL,
  `assignedToAdminId` INT NULL,
  `assignedToAdminName` VARCHAR(255) NULL,
  `responsesJson` MEDIUMTEXT NULL,
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_ticket_user` (`userId`),
  INDEX `idx_ticket_status` (`status`),
  INDEX `idx_ticket_cat` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_system_settings` (
  `settingKey` VARCHAR(120) PRIMARY KEY,
  `settingValue` MEDIUMTEXT NOT NULL,
  `description` VARCHAR(255) NULL,
  `updatedBy` VARCHAR(255) NULL,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- Finished! All tables, columns, and membership tier prices are now synchronized.
