import { prisma } from "./prisma";
import { SEEDED_OPPORTUNITIES } from "./opportunity-constants";
import { INITIAL_COURSES, INITIAL_MENTORS } from "./learning-constants";

let isSynced = false;
let syncInProgress: Promise<void> | null = null;

/**
 * Automatically ensures all required columns and tables exist in MySQL
 * (works across both local XAMPP MySQL and Hostinger production MySQL).
 */
export async function ensureDatabaseSchema(): Promise<void> {
  if (isSynced) return;
  if (syncInProgress) return syncInProgress;

  syncInProgress = (async () => {
    try {
      // 1. Ensure columns exist on users table
      await prisma.$executeRawUnsafe(
        "ALTER TABLE users ADD COLUMN referralCode VARCHAR(32) NULL"
      ).catch(() => {});

      await prisma.$executeRawUnsafe(
        "ALTER TABLE users ADD COLUMN membershipTier VARCHAR(32) DEFAULT 'free'"
      ).catch(() => {});

      await prisma.$executeRawUnsafe(
        "ALTER TABLE users ADD COLUMN referredById INT NULL"
      ).catch(() => {});

      await prisma.$executeRawUnsafe(
        "ALTER TABLE users ADD COLUMN membershipExpiresAt DATETIME NULL"
      ).catch(() => {});

      await prisma.$executeRawUnsafe(
        "ALTER TABLE users ADD COLUMN paystackCustomerCode VARCHAR(255) NULL"
      ).catch(() => {});

      await prisma.$executeRawUnsafe(
        "ALTER TABLE users ADD COLUMN paystackSubscriptionCode VARCHAR(255) NULL"
      ).catch(() => {});

      await prisma.$executeRawUnsafe(
        "ALTER TABLE users ADD COLUMN emailVerified TINYINT(1) NOT NULL DEFAULT 0"
      ).catch(() => {});

      await prisma.$executeRawUnsafe(
        "ALTER TABLE users ADD COLUMN phoneVerified TINYINT(1) NOT NULL DEFAULT 0"
      ).catch(() => {});

      await prisma.$executeRawUnsafe(
        "ALTER TABLE users ADD COLUMN verificationCode VARCHAR(12) NULL"
      ).catch(() => {});

      await prisma.$executeRawUnsafe(
        "ALTER TABLE users ADD COLUMN verificationExpiresAt DATETIME NULL"
      ).catch(() => {});

    // Ensure all existing users have unique referral codes based on membership number (ROX-1001, etc.)
    await prisma.$executeRawUnsafe(
      "UPDATE users SET referralCode = CONCAT('ROX-', (1000 + id)) WHERE referralCode IS NULL OR referralCode = '' OR referralCode = 'ROX-MEMBERSHIP'"
    ).catch(() => {});

    // Add unique index on referralCode if possible
    await prisma.$executeRawUnsafe(
      "ALTER TABLE users ADD UNIQUE INDEX uq_users_referralCode (referralCode)"
    ).catch(() => {});

    // 1b. Ensure membership_plans, subscriptions, payments, saved_cards, and invoices tables exist
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS membership_plans (
        id INT AUTO_INCREMENT PRIMARY KEY,
        slug VARCHAR(40) NOT NULL UNIQUE,
        name VARCHAR(80) NOT NULL,
        subtitle VARCHAR(180) NOT NULL,
        priceMonthly INT NOT NULL,
        priceAnnual INT NOT NULL,
        entitlements TEXT NOT NULL,
        accent VARCHAR(24) NOT NULL DEFAULT 'blue',
        featured BOOLEAN NOT NULL DEFAULT FALSE,
        active BOOLEAN NOT NULL DEFAULT TRUE,
        isStarter BOOLEAN NOT NULL DEFAULT TRUE,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_plans_active (active)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS subscriptions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        planId INT NOT NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'trialing',
        billingPeriod VARCHAR(16) NOT NULL DEFAULT 'monthly',
        mode VARCHAR(24) NOT NULL DEFAULT 'test',
        startedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        renewsAt DATETIME NULL,
        canceledAt DATETIME NULL,
        INDEX idx_sub_user_status (userId, status),
        CONSTRAINT fk_sub_user_account FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_sub_plan FOREIGN KEY (planId) REFERENCES membership_plans(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        subscriptionId INT NULL,
        amount INT NOT NULL,
        currency VARCHAR(8) NOT NULL DEFAULT 'NGN',
        status VARCHAR(24) NOT NULL DEFAULT 'test_success',
        provider VARCHAR(32) NOT NULL DEFAULT 'mock',
        idempotencyKey VARCHAR(120) NOT NULL UNIQUE,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_payments_user (userId),
        CONSTRAINT fk_payment_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_payment_sub FOREIGN KEY (subscriptionId) REFERENCES subscriptions(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS saved_cards (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        authorizationCode VARCHAR(120) NOT NULL,
        bin VARCHAR(16) NULL,
        last4 VARCHAR(8) NOT NULL,
        expMonth VARCHAR(4) NOT NULL,
        expYear VARCHAR(6) NOT NULL,
        cardType VARCHAR(32) NULL,
        bank VARCHAR(80) NULL,
        brand VARCHAR(32) NULL,
        signature VARCHAR(120) NULL,
        reusable BOOLEAN NOT NULL DEFAULT TRUE,
        isDefault BOOLEAN NOT NULL DEFAULT TRUE,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_cards_user (userId),
        CONSTRAINT fk_card_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS invoices (
        id INT AUTO_INCREMENT PRIMARY KEY,
        invoiceNumber VARCHAR(64) NOT NULL UNIQUE,
        userId INT NOT NULL,
        subscriptionId INT NULL,
        amount INT NOT NULL,
        currency VARCHAR(8) NOT NULL DEFAULT 'NGN',
        status VARCHAR(24) NOT NULL DEFAULT 'paid',
        billingPeriod VARCHAR(16) NOT NULL DEFAULT 'monthly',
        planName VARCHAR(80) NOT NULL,
        dueDate DATETIME NOT NULL,
        paidAt DATETIME NULL,
        sentAt DATETIME NULL,
        paymentReference VARCHAR(120) NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_invoices_user (userId),
        CONSTRAINT fk_invoice_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_invoice_sub FOREIGN KEY (subscriptionId) REFERENCES subscriptions(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // Seed core plans if missing
    await prisma.$executeRawUnsafe(`
      INSERT IGNORE INTO membership_plans (id, slug, name, subtitle, priceMonthly, priceAnnual, entitlements, accent, featured, active, isStarter)
      VALUES
      (1, 'free', 'Free', 'A simple starting point for curious builders.', 0, 0, '["Community announcements","Selected technology insights","Public starter content","Basic member profile"]', 'slate', 0, 1, 1),
      (2, 'standard', 'Standard', 'A focused starting point for curious builders.', 1700, 17000, '["Selected technology insights","Community announcements","Free starter classes","Basic member profile","Utility machine co-ownership opportunities","1.80% monthly commission on direct referrals for 12 months"]', 'emerald', 0, 1, 1),
      (3, 'core', 'Pro', 'The practical path from ideas to systems.', 3750, 37500, '["Everything in Standard tier","Core AI learning library & advanced classes","Live workshops & mastermind sessions","Business growth challenges","Utility machine co-ownership opportunities","Grand Champion podium & leaderboard eligibility"]', 'blue', 1, 1, 1),
      (4, 'lifetime', 'Lifetime', 'Pay once for life. Full unlimited access to every feature forever.', 99000, 99000, '["Everything in Pro tier — unlocked for life","One-time ₦99,000 payment with zero renewals","All AI learning courses, workshops & certifications","Full utility machine & community pool opportunities","Priority partner perks & Grand Champion eligibility","Founding Lifetime status on your Techperty Passport"]', 'amber', 1, 1, 1);
    `).catch(() => {});

    // Ensure prices are exact
    await prisma.$executeRawUnsafe(
      "UPDATE membership_plans SET priceMonthly = 1700, priceAnnual = 17000, name = 'Standard' WHERE slug = 'standard'"
    ).catch(() => {});
    await prisma.$executeRawUnsafe(
      "UPDATE membership_plans SET priceMonthly = 3750, priceAnnual = 37500, name = 'Pro' WHERE slug IN ('pro', 'core') OR name = 'Pro'"
    ).catch(() => {});
    await prisma.$executeRawUnsafe(
      `UPDATE membership_plans SET priceMonthly = 99000, priceAnnual = 99000, name = 'Lifetime', active = 1, entitlements = '["Everything in Pro tier — unlocked for life","One-time ₦99,000 payment with zero renewals","All AI learning courses, workshops & certifications","Full utility machine & community pool opportunities","Priority partner perks & Grand Champion eligibility","Founding Lifetime status on your Techperty Passport"]' WHERE slug = 'lifetime'`
    ).catch(() => {});

    // 2. Ensure points_accounts table exists and has all required columns
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS points_accounts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL UNIQUE,
        balance INT DEFAULT 0,
        pendingPoints INT DEFAULT 0,
        lifetimeEarned INT DEFAULT 0,
        annualPoints INT DEFAULT 0,
        programmeYear INT DEFAULT 2026,
        isGrandChampion BOOLEAN DEFAULT FALSE,
        grandChampionRank INT NULL,
        lastDailyClaimAt DATETIME NULL,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_annualPoints (annualPoints),
        CONSTRAINT fk_points_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // Ensure all columns exist if table was already created in earlier schema
    await prisma.$executeRawUnsafe("ALTER TABLE points_accounts ADD COLUMN pendingPoints INT DEFAULT 0").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE points_accounts ADD COLUMN lastDailyClaimAt DATETIME NULL").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE points_accounts ADD COLUMN annualPoints INT DEFAULT 0").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE points_accounts ADD COLUMN programmeYear INT DEFAULT 2026").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE points_accounts ADD COLUMN isGrandChampion BOOLEAN DEFAULT FALSE").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE points_accounts ADD COLUMN grandChampionRank INT NULL").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE points_accounts ADD COLUMN balance INT DEFAULT 0").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE points_accounts ADD COLUMN lifetimeEarned INT DEFAULT 0").catch(() => {});

    // 3. Ensure wallets table exists and has all required columns
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS wallets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL UNIQUE,
        cashBalance DOUBLE DEFAULT 0,
        pendingCash DOUBLE DEFAULT 0,
        commissionBalance DOUBLE DEFAULT 0,
        pendingCommission DOUBLE DEFAULT 0,
        rewardCreditBalance DOUBLE DEFAULT 0,
        pendingRewardCredit DOUBLE DEFAULT 0,
        totalCommissionEarned DOUBLE DEFAULT 0,
        totalWithdrawn DOUBLE DEFAULT 0,
        pendingWithdrawal DOUBLE DEFAULT 0,
        bankName VARCHAR(120) NULL,
        accountNumber VARCHAR(30) NULL,
        accountName VARCHAR(160) NULL,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_wallet_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe("ALTER TABLE wallets ADD COLUMN cashBalance DOUBLE DEFAULT 0").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE wallets ADD COLUMN pendingCash DOUBLE DEFAULT 0").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE wallets ADD COLUMN commissionBalance DOUBLE DEFAULT 0").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE wallets ADD COLUMN pendingCommission DOUBLE DEFAULT 0").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE wallets ADD COLUMN rewardCreditBalance DOUBLE DEFAULT 0").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE wallets ADD COLUMN pendingRewardCredit DOUBLE DEFAULT 0").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE wallets ADD COLUMN totalCommissionEarned DOUBLE DEFAULT 0").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE wallets ADD COLUMN totalWithdrawn DOUBLE DEFAULT 0").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE wallets ADD COLUMN pendingWithdrawal DOUBLE DEFAULT 0").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE wallets ADD COLUMN bankName VARCHAR(120) NULL").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE wallets ADD COLUMN accountNumber VARCHAR(30) NULL").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE wallets ADD COLUMN accountName VARCHAR(160) NULL").catch(() => {});

    // 4. Ensure referrals table exists
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS referrals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        referrerId INT NOT NULL,
        referredUserId INT NOT NULL UNIQUE,
        referralCodeUsed VARCHAR(32) NOT NULL,
        status VARCHAR(32) DEFAULT 'registered',
        commissionEligibleUntil DATETIME NOT NULL,
        totalCommissionPaid DOUBLE DEFAULT 0,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_referrerId (referrerId),
        CONSTRAINT fk_referrals_referrer FOREIGN KEY (referrerId) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_referrals_referred FOREIGN KEY (referredUserId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // 5. Ensure points_ledger table exists
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS points_ledger (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        amount INT NOT NULL,
        reason VARCHAR(180) NOT NULL,
        sourceKey VARCHAR(140) NOT NULL UNIQUE,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_points_ledger_user (userId, createdAt),
        CONSTRAINT fk_points_ledger_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // 6. Ensure grand_champions table exists
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS grand_champions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        programmeYear INT DEFAULT 2026,
        \`rank\` INT NOT NULL,
        userId INT NOT NULL,
        pointsLocked INT DEFAULT 3000,
        rewardTitle VARCHAR(120) DEFAULT 'Grand Champion',
        achievedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_champ_year_rank (programmeYear, \`rank\`),
        UNIQUE KEY uq_champ_year_user (programmeYear, userId),
        INDEX idx_champ_year (programmeYear),
        CONSTRAINT fk_champ_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // 7. Ensure commission_ledgers table exists
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS commission_ledgers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        recipientId INT NOT NULL,
        sourceUserId INT NOT NULL,
        paymentId INT NULL,
        subscriptionPlan VARCHAR(64) NOT NULL,
        paymentAmount DOUBLE NOT NULL,
        commissionRate DOUBLE DEFAULT 0.018,
        commissionAmount DOUBLE NOT NULL,
        monthNumber INT DEFAULT 1,
        status VARCHAR(32) DEFAULT 'credited',
        reference VARCHAR(120) NOT NULL UNIQUE,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_comm_recipient (recipientId, createdAt),
        INDEX idx_comm_source (sourceUserId),
        CONSTRAINT fk_comm_recipient FOREIGN KEY (recipientId) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_comm_source FOREIGN KEY (sourceUserId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // 8. Ensure withdrawal_requests table exists
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS withdrawal_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        amount DOUBLE NOT NULL,
        bankName VARCHAR(120) NOT NULL,
        accountNumber VARCHAR(30) NOT NULL,
        accountName VARCHAR(160) NOT NULL,
        status VARCHAR(32) DEFAULT 'pending',
        adminNote TEXT NULL,
        reference VARCHAR(120) NOT NULL UNIQUE,
        processedAt DATETIME NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_withd_user_status (userId, status),
        INDEX idx_withd_status (status),
        CONSTRAINT fk_withd_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // 9. Ensure reward_tasks table exists
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS reward_tasks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(180) NOT NULL,
        category VARCHAR(64) DEFAULT 'social',
        description TEXT NOT NULL,
        pointsAward INT DEFAULT 10,
        actionUrl VARCHAR(500) NULL,
        isRecurring BOOLEAN DEFAULT FALSE,
        recurrence VARCHAR(32) DEFAULT 'once',
        active BOOLEAN DEFAULT TRUE,
        requiresProof BOOLEAN DEFAULT FALSE,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_task_active (active, category)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // 10. Ensure user_task_submissions table exists
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS user_task_submissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        taskId INT NOT NULL,
        status VARCHAR(32) DEFAULT 'approved',
        proofText TEXT NULL,
        proofUrl VARCHAR(500) NULL,
        pointsAwarded INT DEFAULT 0,
        reviewedAt DATETIME NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_sub_user_task (userId, taskId),
        CONSTRAINT fk_sub_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_sub_task FOREIGN KEY (taskId) REFERENCES reward_tasks(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // 11. Ensure business_assessments table exists
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS business_assessments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        answers TEXT NOT NULL,
        result TEXT NOT NULL,
        score INT DEFAULT 0,
        rating VARCHAR(80) DEFAULT 'Needs validation',
        pointsAwarded INT DEFAULT 0,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_assess_user (userId),
        CONSTRAINT fk_assess_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // 12. Ensure Standard, Pro, and Lifetime membership plan prices are updated in MySQL
    await prisma.$executeRawUnsafe(
      "UPDATE membership_plans SET priceMonthly = 1700, priceAnnual = 17000, name = 'Standard' WHERE slug = 'standard'"
    ).catch(() => {});
    await prisma.$executeRawUnsafe(
      "UPDATE membership_plans SET priceMonthly = 3750, priceAnnual = 37500, name = 'Pro' WHERE slug IN ('pro', 'core') OR name = 'Pro'"
    ).catch(() => {});
    await prisma.$executeRawUnsafe(
      `UPDATE membership_plans SET priceMonthly = 99000, priceAnnual = 99000, name = 'Lifetime', entitlements = '["Everything in Pro tier — unlocked for life","One-time ₦99,000 payment with zero renewals","All AI learning courses, workshops & certifications","Full utility machine & community pool opportunities","Priority partner perks & Grand Champion eligibility","Founding Lifetime status on your Techperty Passport"]' WHERE slug = 'lifetime'`
    ).catch(() => {});

    // 13. Ensure profiles table exists and has all Phase 1 columns
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS profiles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL UNIQUE,
        fullName VARCHAR(160) NOT NULL,
        avatarUrl TEXT NULL,
        phone VARCHAR(40) NULL,
        location VARCHAR(120) NULL,
        bio TEXT NULL,
        interests TEXT NULL,
        skills TEXT NULL,
        education VARCHAR(200) NULL,
        occupation VARCHAR(160) NULL,
        businessName VARCHAR(160) NULL,
        businessStage VARCHAR(80) NULL,
        learningGoals TEXT NULL,
        businessChallenges TEXT NULL,
        preferredTechnologies TEXT NULL,
        coOwnershipInterest BOOLEAN DEFAULT FALSE,
        completionPct INT DEFAULT 20,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_profile_user (userId),
        CONSTRAINT fk_profile_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe("ALTER TABLE profiles ADD COLUMN phone VARCHAR(40) NULL").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE profiles ADD COLUMN bio TEXT NULL").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE profiles ADD COLUMN skills TEXT NULL").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE profiles ADD COLUMN education VARCHAR(200) NULL").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE profiles ADD COLUMN occupation VARCHAR(160) NULL").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE profiles ADD COLUMN businessName VARCHAR(160) NULL").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE profiles ADD COLUMN businessStage VARCHAR(80) NULL").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE profiles ADD COLUMN learningGoals TEXT NULL").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE profiles ADD COLUMN businessChallenges TEXT NULL").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE profiles ADD COLUMN preferredTechnologies TEXT NULL").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE profiles ADD COLUMN coOwnershipInterest BOOLEAN DEFAULT FALSE").catch(() => {});
    await prisma.$executeRawUnsafe("ALTER TABLE profiles ADD COLUMN completionPct INT DEFAULT 20").catch(() => {});

    // 14. Ensure rewards table exists
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS rewards (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(140) NOT NULL,
        description TEXT NOT NULL,
        category VARCHAR(64) DEFAULT 'gadgets',
        imageUrl VARCHAR(1000) NULL,
        pointsRequired INT DEFAULT 100,
        cost INT DEFAULT 100,
        cashComponent INT DEFAULT 0,
        availability INT DEFAULT 10,
        redemptionLimit INT DEFAULT 1,
        expiryDate DATETIME NULL,
        termsAndConditions TEXT NULL,
        status VARCHAR(24) DEFAULT 'available',
        eligibility VARCHAR(100) DEFAULT 'All active members',
        totalClaimed INT DEFAULT 0,
        featured BOOLEAN DEFAULT FALSE,
        isStarter BOOLEAN DEFAULT TRUE,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_reward_cat_status (category, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // 15. Ensure reward_redemptions table exists
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS reward_redemptions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        reference VARCHAR(120) NOT NULL UNIQUE,
        rewardId INT NOT NULL,
        userId INT NOT NULL,
        pointsDeducted INT DEFAULT 0,
        cashPaid INT DEFAULT 0,
        paymentReference VARCHAR(120) NULL,
        status VARCHAR(32) DEFAULT 'pending',
        voucherCode VARCHAR(120) NULL,
        deliveryDetails TEXT NULL,
        collectionLocation VARCHAR(200) NULL,
        adminNotes TEXT NULL,
        approvedAt DATETIME NULL,
        fulfilledAt DATETIME NULL,
        refundedAt DATETIME NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_redemp_user_status (userId, status),
        INDEX idx_redemp_reward (rewardId),
        CONSTRAINT fk_redemp_reward FOREIGN KEY (rewardId) REFERENCES rewards(id) ON DELETE CASCADE,
        CONSTRAINT fk_redemp_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // 16. Ensure financial_ledger_entries table exists
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS financial_ledger_entries (
        id INT AUTO_INCREMENT PRIMARY KEY,
        reference VARCHAR(120) NOT NULL UNIQUE,
        userId INT NOT NULL,
        balanceType VARCHAR(32) NOT NULL,
        entryType VARCHAR(24) NOT NULL,
        amount DOUBLE NOT NULL,
        runningBalance DOUBLE NOT NULL,
        currency VARCHAR(16) DEFAULT 'NGN',
        category VARCHAR(64) NOT NULL,
        description TEXT NOT NULL,
        status VARCHAR(32) DEFAULT 'completed',
        isReversal BOOLEAN DEFAULT FALSE,
        reversalOfReference VARCHAR(120) NULL,
        reversedAt DATETIME NULL,
        sourceKey VARCHAR(160) NULL UNIQUE,
        metadata TEXT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_fin_ledger_user (userId, balanceType, createdAt),
        INDEX idx_fin_ledger_cat (category, status),
        CONSTRAINT fk_fin_ledger_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // 17. Ensure partner ecosystem tables exist safely across all MySQL/MariaDB environments
    await prisma.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS = 0;").catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS partners (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NULL UNIQUE,
        businessName VARCHAR(180) NOT NULL,
        slug VARCHAR(120) NOT NULL UNIQUE,
        logoUrl VARCHAR(1000) NULL,
        coverImageUrl VARCHAR(1000) NULL,
        description TEXT NOT NULL,
        category VARCHAR(64) NOT NULL,
        location VARCHAR(255) NOT NULL,
        city VARCHAR(80) DEFAULT 'Lagos',
        state VARCHAR(80) DEFAULT 'Lagos',
        country VARCHAR(80) DEFAULT 'Nigeria',
        phone VARCHAR(60) NOT NULL,
        email VARCHAR(180) NOT NULL,
        websiteUrl VARCHAR(500) NULL,
        socialLinks TEXT NULL,
        operatingHours VARCHAR(255) NULL,
        verificationStatus VARCHAR(32) DEFAULT 'registered',
        status VARCHAR(32) DEFAULT 'active',
        termsAndConditions TEXT NULL,
        rating DOUBLE DEFAULT 5.0,
        totalReviews INT DEFAULT 0,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_partner_cat_status (category, status),
        INDEX idx_partner_verif (verificationStatus)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS partner_offers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        partnerId INT NOT NULL,
        title VARCHAR(200) NOT NULL,
        description TEXT NOT NULL,
        benefitType VARCHAR(64) NOT NULL,
        discountValue VARCHAR(80) NOT NULL,
        originalPrice DOUBLE NULL,
        discountedPrice DOUBLE NULL,
        eligibilityTier VARCHAR(32) DEFAULT 'all',
        terms TEXT NULL,
        validFrom DATETIME DEFAULT CURRENT_TIMESTAMP,
        validUntil DATETIME NULL,
        maxRedemptionsTotal INT DEFAULT 100,
        maxRedemptionsPerUser INT DEFAULT 1,
        claimedCount INT DEFAULT 0,
        redeemedCount INT DEFAULT 0,
        isActive BOOLEAN DEFAULT TRUE,
        isFeatured BOOLEAN DEFAULT FALSE,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_offer_partner (partnerId, isActive),
        INDEX idx_offer_benefit (benefitType)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS partner_redemptions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        voucherCode VARCHAR(64) NOT NULL UNIQUE,
        qrPayload TEXT NOT NULL,
        partnerId INT NOT NULL,
        offerId INT NOT NULL,
        userId INT NOT NULL,
        status VARCHAR(32) DEFAULT 'claimed',
        claimedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        redeemedAt DATETIME NULL,
        expiresAt DATETIME NULL,
        scannedByUserId INT NULL,
        notes TEXT NULL,
        savingsAmount DOUBLE DEFAULT 0,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_redemp_user_stat (userId, status),
        INDEX idx_redemp_partner_stat (partnerId, status),
        INDEX idx_redemp_voucher (voucherCode)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS partner_favorites (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        partnerId INT NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_user_partner_fav (userId, partnerId),
        INDEX idx_fav_user (userId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS partner_reviews (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        partnerId INT NOT NULL,
        offerId INT NULL,
        rating INT DEFAULT 5,
        review TEXT NULL,
        status VARCHAR(32) DEFAULT 'published',
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_review_partner (partnerId, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS partner_issue_reports (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        partnerId INT NOT NULL,
        redemptionId INT NULL,
        issueCategory VARCHAR(64) NOT NULL,
        description TEXT NOT NULL,
        status VARCHAR(32) DEFAULT 'pending',
        adminNote TEXT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_issue_partner (partnerId, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS partner_support_tickets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        partnerId INT NOT NULL,
        subject VARCHAR(200) NOT NULL,
        category VARCHAR(64) NOT NULL,
        message TEXT NOT NULL,
        priority VARCHAR(24) DEFAULT 'medium',
        status VARCHAR(32) DEFAULT 'open',
        adminReply TEXT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_ticket_partner (partnerId, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // 24. Ensure opportunity_trackers table exists
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS opportunity_trackers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        opportunityId VARCHAR(120) NOT NULL,
        status VARCHAR(40) NOT NULL DEFAULT 'discovered',
        selfReportedOutcome VARCHAR(120) DEFAULT 'Under Review',
        isVerifiedOutcome BOOLEAN DEFAULT FALSE,
        verifiedBy VARCHAR(120) NULL,
        verifiedAt DATETIME NULL,
        documents TEXT NULL,
        notes TEXT NULL,
        reminderDate DATETIME NULL,
        submittedAt DATETIME NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_user_opp (userId, opportunityId),
        INDEX idx_tracker_user (userId),
        INDEX idx_tracker_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // 25. Ensure isOpportunityManager column exists on users table
    await prisma.$executeRawUnsafe(
      "ALTER TABLE users ADD COLUMN isOpportunityManager TINYINT(1) DEFAULT 0"
    ).catch(() => {});

    // 26. Ensure radar_opportunities table exists
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS radar_opportunities (
        id VARCHAR(120) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        organization VARCHAR(255) NOT NULL,
        category VARCHAR(64) NOT NULL,
        categoryLabel VARCHAR(120) NOT NULL,
        location VARCHAR(120) NOT NULL,
        isRemote TINYINT(1) DEFAULT 0,
        eligibility TEXT NOT NULL,
        requiredQualifications TEXT NOT NULL,
        financialValue VARCHAR(120) NULL,
        applicationFee VARCHAR(120) NULL,
        deadline VARCHAR(64) NOT NULL,
        closingDate VARCHAR(64) NOT NULL,
        publicationDate VARCHAR(64) NOT NULL,
        requiredDocuments TEXT NOT NULL,
        applicationInstructions TEXT NOT NULL,
        officialUrl VARCHAR(500) NULL,
        contactDetails VARCHAR(255) NULL,
        verificationStatus VARCHAR(64) NOT NULL DEFAULT 'platform_verified',
        applyType VARCHAR(32) NOT NULL DEFAULT 'both',
        featured TINYINT(1) DEFAULT 0,
        skills TEXT NULL,
        status VARCHAR(32) DEFAULT 'active',
        createdBy VARCHAR(120) NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_radar_cat (category),
        INDEX idx_radar_status (status),
        INDEX idx_radar_feat (featured)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // Auto-seed radar_opportunities if empty
    try {
      const existingOpps = (await prisma.$queryRawUnsafe(
        "SELECT COUNT(*) as count FROM radar_opportunities"
      ).catch(() => [])) as any[];
      const oppCount = Number(existingOpps?.[0]?.count ?? 0);
      if (oppCount === 0) {
        for (const opp of SEEDED_OPPORTUNITIES) {
          await prisma.$executeRawUnsafe(
            `INSERT INTO radar_opportunities (
              id, title, description, organization, category, categoryLabel, location, isRemote,
              eligibility, requiredQualifications, financialValue, applicationFee, deadline,
              closingDate, publicationDate, requiredDocuments, applicationInstructions, officialUrl,
              contactDetails, verificationStatus, applyType, featured, skills, status, createdBy
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE updatedAt = updatedAt`,
            String(opp.id),
            opp.title,
            opp.description,
            opp.organization,
            opp.category,
            opp.categoryLabel,
            opp.location,
            opp.isRemote ? 1 : 0,
            JSON.stringify(opp.eligibility || []),
            JSON.stringify(opp.requiredQualifications || []),
            opp.financialValue || "",
            opp.applicationFee || "",
            opp.deadline || "",
            opp.closingDate || "",
            opp.publicationDate || "",
            JSON.stringify(opp.requiredDocuments || []),
            opp.applicationInstructions || "",
            opp.officialUrl || "",
            opp.contactDetails || "",
            opp.verificationStatus || "platform_verified",
            opp.applyType || "both",
            opp.featured ? 1 : 0,
            JSON.stringify(opp.skills || []),
            "active",
            "Rox Tech Opportunity Desk"
          ).catch(() => {});
        }
      }
    } catch (e) {
      console.warn("[db-sync] radar_opportunities auto-seed note:", e);
    }

    // 27. Ensure owner accounts have admin role and isOpportunityManager in MySQL
    await prisma.$executeRawUnsafe(
      "UPDATE users SET role = 'admin', isOpportunityManager = 1 WHERE email IN ('johnosifriday@gmail.com', 'johnfridayosi@gmail.com')"
    ).catch(() => {});

    // 28. Ensure Complete LMS (Learning Academy) tables exist
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS lms_courses (
        id VARCHAR(120) PRIMARY KEY,
        slug VARCHAR(180) UNIQUE,
        title VARCHAR(255) NOT NULL,
        category VARCHAR(64) NOT NULL,
        categoryLabel VARCHAR(120) NOT NULL,
        description TEXT NOT NULL,
        instructorJson TEXT NOT NULL,
        coverImage VARCHAR(1000) NOT NULL,
        learningObjectivesJson TEXT NOT NULL,
        difficultyLevel VARCHAR(32) NOT NULL DEFAULT 'Beginner',
        duration VARCHAR(64) NOT NULL,
        durationMinutes INT NOT NULL DEFAULT 60,
        assessmentJson MEDIUMTEXT NULL,
        rating DECIMAL(3, 2) DEFAULT 5.00,
        reviewCount INT DEFAULT 0,
        enrolledCount INT DEFAULT 0,
        certificateEligible TINYINT(1) DEFAULT 1,
        published TINYINT(1) DEFAULT 1,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_lms_category (category),
        INDEX idx_lms_published (published)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS lms_modules (
        id VARCHAR(120) PRIMARY KEY,
        courseId VARCHAR(120) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NULL,
        orderIndex INT NOT NULL DEFAULT 1,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_lms_mod_course (courseId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS lms_lessons (
        id VARCHAR(120) PRIMARY KEY,
        moduleId VARCHAR(120) NOT NULL,
        courseId VARCHAR(120) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NULL,
        orderIndex INT NOT NULL DEFAULT 1,
        durationMinutes INT NOT NULL DEFAULT 15,
        type VARCHAR(32) NOT NULL DEFAULT 'video',
        videoUrl VARCHAR(1000) NULL,
        readingContent MEDIUMTEXT NULL,
        quizJson MEDIUMTEXT NULL,
        assignmentJson MEDIUMTEXT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_lms_les_mod (moduleId),
        INDEX idx_lms_les_course (courseId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS lms_enrollments (
        id VARCHAR(120) PRIMARY KEY,
        userId INT NOT NULL,
        courseId VARCHAR(120) NOT NULL,
        progressPct INT DEFAULT 0,
        lastLessonId VARCHAR(120) NULL,
        completedLessonsJson TEXT NULL,
        quizScoresJson TEXT NULL,
        assignmentSubmissionsJson MEDIUMTEXT NULL,
        certificateId VARCHAR(120) NULL,
        enrolledAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        completedAt DATETIME NULL,
        UNIQUE KEY uniq_lms_user_course (userId, courseId),
        INDEX idx_lms_enr_user (userId),
        INDEX idx_lms_enr_course (courseId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS lms_bookmarks (
        id VARCHAR(120) PRIMARY KEY,
        userId INT NOT NULL,
        courseId VARCHAR(120) NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_lms_user_bm (userId, courseId),
        INDEX idx_lms_bm_user (userId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS lms_reviews (
        id VARCHAR(120) PRIMARY KEY,
        courseId VARCHAR(120) NOT NULL,
        userId INT NOT NULL,
        userName VARCHAR(255) NOT NULL,
        userRole VARCHAR(120) NULL,
        rating INT NOT NULL DEFAULT 5,
        comment TEXT NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_lms_rev_course (courseId),
        INDEX idx_lms_rev_user (userId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS lms_certificates (
        id VARCHAR(120) PRIMARY KEY,
        certificateId VARCHAR(120) UNIQUE NOT NULL,
        userId INT NOT NULL,
        memberName VARCHAR(255) NOT NULL,
        courseId VARCHAR(120) NOT NULL,
        courseName VARCHAR(255) NOT NULL,
        completionDate VARCHAR(120) NOT NULL,
        issuingOrganisation VARCHAR(255) NOT NULL,
        verificationUrl VARCHAR(1000) NOT NULL,
        instructorName VARCHAR(255) NOT NULL,
        gradeOrHonor VARCHAR(120) NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_lms_cert_id (certificateId),
        INDEX idx_lms_cert_user (userId),
        INDEX idx_lms_cert_course (courseId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS lms_mentors (
        id VARCHAR(120) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        title VARCHAR(255) NOT NULL,
        avatarUrl VARCHAR(1000) NULL,
        organization VARCHAR(255) NOT NULL,
        expertiseJson TEXT NOT NULL,
        biography TEXT NOT NULL,
        experience TEXT NOT NULL,
        availability VARCHAR(255) NOT NULL,
        servicesJson MEDIUMTEXT NOT NULL,
        pricing VARCHAR(255) NOT NULL,
        rating DECIMAL(3, 2) DEFAULT 5.00,
        reviewsCount INT DEFAULT 0,
        reviewsJson MEDIUMTEXT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS lms_mentor_bookings (
        id VARCHAR(120) PRIMARY KEY,
        userId INT NOT NULL,
        mentorId VARCHAR(120) NOT NULL,
        mentorName VARCHAR(255) NOT NULL,
        service VARCHAR(255) NOT NULL,
        date VARCHAR(64) NOT NULL,
        timeSlot VARCHAR(64) NOT NULL,
        agenda TEXT NOT NULL,
        contactChannel VARCHAR(255) NOT NULL,
        status VARCHAR(32) DEFAULT 'requested',
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_lms_mb_user (userId),
        INDEX idx_lms_mb_mentor (mentorId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // Auto-seed LMS Courses and Mentors if empty
    try {
      const existingLmsCourses = (await prisma.$queryRawUnsafe(
        "SELECT COUNT(*) as count FROM lms_courses"
      ).catch(() => [])) as any[];
      const lmsCourseCount = Number(existingLmsCourses?.[0]?.count ?? 0);

      if (lmsCourseCount === 0) {
        for (const c of INITIAL_COURSES) {
          await prisma.$executeRawUnsafe(
            `INSERT INTO lms_courses (
              id, slug, title, category, categoryLabel, description, instructorJson,
              coverImage, learningObjectivesJson, difficultyLevel, duration, durationMinutes,
              assessmentJson, rating, reviewCount, enrolledCount, certificateEligible, published
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE title = VALUES(title)`,
            c.id,
            c.slug,
            c.title,
            c.category,
            c.categoryLabel,
            c.description,
            JSON.stringify(c.instructor),
            c.coverImage,
            JSON.stringify(c.learningObjectives),
            c.difficultyLevel,
            c.duration,
            c.durationMinutes,
            c.assessment ? JSON.stringify(c.assessment) : null,
            c.rating,
            c.reviewCount,
            c.enrolledCount,
            c.certificateEligible ? 1 : 0,
            c.published ? 1 : 0
          ).catch(() => {});

          for (const m of c.modules) {
            await prisma.$executeRawUnsafe(
              `INSERT INTO lms_modules (id, courseId, title, description, orderIndex)
               VALUES (?, ?, ?, ?, ?)
               ON DUPLICATE KEY UPDATE title = VALUES(title)`,
              m.id,
              m.courseId,
              m.title,
              m.description || "",
              m.orderIndex
            ).catch(() => {});

            for (const l of m.lessons) {
              await prisma.$executeRawUnsafe(
                `INSERT INTO lms_lessons (
                  id, moduleId, courseId, title, description, orderIndex, durationMinutes,
                  type, videoUrl, readingContent, quizJson, assignmentJson
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE title = VALUES(title)`,
                l.id,
                l.moduleId,
                l.courseId,
                l.title,
                l.description || "",
                l.orderIndex,
                l.durationMinutes,
                l.type,
                l.videoUrl || null,
                l.readingContent || null,
                l.quiz ? JSON.stringify(l.quiz) : null,
                l.assignment ? JSON.stringify(l.assignment) : null
              ).catch(() => {});
            }
          }
        }
      }

      const existingMentors = (await prisma.$queryRawUnsafe(
        "SELECT COUNT(*) as count FROM lms_mentors"
      ).catch(() => [])) as any[];
      const mentorCount = Number(existingMentors?.[0]?.count ?? 0);

      if (mentorCount === 0) {
        for (const m of INITIAL_MENTORS) {
          await prisma.$executeRawUnsafe(
            `INSERT INTO lms_mentors (
              id, name, title, avatarUrl, organization, expertiseJson, biography,
              experience, availability, servicesJson, pricing, rating, reviewsCount, reviewsJson
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE name = VALUES(name)`,
            m.id,
            m.name,
            m.title,
            m.avatarUrl,
            m.organization,
            JSON.stringify(m.expertise),
            m.biography,
            m.experience,
            m.availability,
            JSON.stringify(m.services),
            m.pricing,
            m.rating,
            m.reviewsCount,
            JSON.stringify(m.reviews)
          ).catch(() => {});
        }
      }
    } catch (e) {
      console.warn("[db-sync] LMS auto-seed note:", e);
    }

    // 29. Ensure Admin Control Centre tables and columns exist
    await prisma.$executeRawUnsafe(
      "ALTER TABLE users ADD COLUMN adminRole VARCHAR(64) DEFAULT 'member'"
    ).catch(() => {});

    await prisma.$executeRawUnsafe(
      "ALTER TABLE users ADD COLUMN isSuspended TINYINT(1) DEFAULT 0"
    ).catch(() => {});

    await prisma.$executeRawUnsafe(
      "ALTER TABLE users ADD COLUMN suspensionReason VARCHAR(255) NULL"
    ).catch(() => {});

    // Ensure platform owners have super_admin role
    await prisma.$executeRawUnsafe(
      "UPDATE users SET role = 'admin', adminRole = 'super_admin', isOpportunityManager = 1 WHERE email IN ('johnosifriday@gmail.com', 'johnfridayosi@gmail.com')"
    ).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS admin_audit_logs (
        id VARCHAR(120) PRIMARY KEY,
        adminId INT NOT NULL,
        adminName VARCHAR(255) NOT NULL,
        adminEmail VARCHAR(255) NOT NULL,
        actionType VARCHAR(64) NOT NULL,
        category VARCHAR(64) NOT NULL,
        targetEntity VARCHAR(255) NOT NULL,
        details MEDIUMTEXT NOT NULL,
        ipAddress VARCHAR(120) NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_audit_action (actionType),
        INDEX idx_audit_admin (adminId),
        INDEX idx_audit_created (createdAt)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS support_tickets (
        id VARCHAR(120) PRIMARY KEY,
        ticketNumber VARCHAR(64) UNIQUE NOT NULL,
        userId INT NOT NULL,
        userName VARCHAR(255) NOT NULL,
        userEmail VARCHAR(255) NOT NULL,
        category VARCHAR(64) NOT NULL,
        priority VARCHAR(32) DEFAULT 'medium',
        status VARCHAR(32) DEFAULT 'open',
        subject VARCHAR(255) NOT NULL,
        message MEDIUMTEXT NOT NULL,
        assignedToAdminId INT NULL,
        assignedToAdminName VARCHAR(255) NULL,
        responsesJson MEDIUMTEXT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_ticket_user (userId),
        INDEX idx_ticket_status (status),
        INDEX idx_ticket_cat (category)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS admin_system_settings (
        settingKey VARCHAR(120) PRIMARY KEY,
        settingValue MEDIUMTEXT NOT NULL,
        description VARCHAR(255) NULL,
        updatedBy VARCHAR(255) NULL,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // Seed default system settings if empty
    try {
      const settingCountRes = (await prisma.$queryRawUnsafe(
        "SELECT COUNT(*) as cnt FROM admin_system_settings"
      ).catch(() => [])) as any[];
      if (Number(settingCountRes?.[0]?.cnt || 0) === 0) {
        const defaultSettings = [
          { key: "platform_name", value: "Rox Technologies Community (Techperty)", desc: "Public platform brand name" },
          { key: "maintenance_mode", value: "false", desc: "Global maintenance mode flag" },
          { key: "default_currency", value: "NGN", desc: "Default operational transaction currency" },
          { key: "referral_bonus_points", value: "50", desc: "Points awarded to referrer on verified signup" },
          { key: "card_production_fee", value: "2080", desc: "Fee in NGN for NFC Smart Membership Card" },
          { key: "payout_schedule", value: "bi-weekly", desc: "Merchant and commission liquidation schedule" },
          { key: "auto_approve_opportunities", value: "false", desc: "Whether external radar opportunities require manual vetting" },
        ];
        for (const s of defaultSettings) {
          await prisma.$executeRawUnsafe(
            "INSERT INTO admin_system_settings (settingKey, settingValue, description, updatedBy) VALUES (?, ?, ?, 'System Initialization')",
            s.key, s.value, s.desc
          ).catch(() => {});
        }
      }
    } catch (e) {}

    // Seed initial audit log & starter support ticket if empty
    try {
      const ticketCountRes = (await prisma.$queryRawUnsafe(
        "SELECT COUNT(*) as cnt FROM support_tickets"
      ).catch(() => [])) as any[];
      if (Number(ticketCountRes?.[0]?.cnt || 0) === 0) {
        await prisma.$executeRawUnsafe(
          `INSERT INTO support_tickets (
            id, ticketNumber, userId, userName, userEmail, category, priority, status, subject, message, responsesJson
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          "tick-init-1",
          "ROX-TCK-1001",
          1,
          "John Friday (Founder)",
          "johnosifriday@gmail.com",
          "membership",
          "high",
          "resolved",
          "Smart Membership NFC Card Activation Verification",
          "Need verification on batch #44 physical smart membership card distribution and NFC serial binding.",
          JSON.stringify([
            {
              id: "resp-1",
              senderId: 1,
              senderName: "Operations Desk",
              senderRole: "Super Administrator",
              message: "NFC smart cards for batch #44 have been provisioned, encrypted with Rox ID keys, and dispatched.",
              createdAt: new Date().toISOString(),
            }
          ])
        ).catch(() => {});
      }

      const auditCountRes = (await prisma.$queryRawUnsafe(
        "SELECT COUNT(*) as cnt FROM admin_audit_logs"
      ).catch(() => [])) as any[];
      if (Number(auditCountRes?.[0]?.cnt || 0) === 0) {
        await prisma.$executeRawUnsafe(
          `INSERT INTO admin_audit_logs (
            id, adminId, adminName, adminEmail, actionType, category, targetEntity, details, ipAddress
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          "audit-init-1",
          1,
          "Engr. Osii Friday",
          "johnosifriday@gmail.com",
          "system_setting_update",
          "System Governance",
          "Unified Control Centre",
          "Initialized Administrative Control Centre with granular RBAC permissions across all 22 operational modules.",
          "127.0.0.1"
        ).catch(() => {});
      }
    } catch (e) {}

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS community_pool_contributions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        reference VARCHAR(120) NOT NULL UNIQUE,
        userId INT NOT NULL,
        memberName VARCHAR(255) NULL,
        memberEmail VARCHAR(320) NULL,
        amount DOUBLE NOT NULL,
        tenorMonths INT NOT NULL,
        profitRate DOUBLE NOT NULL,
        expectedProfit DOUBLE NOT NULL,
        expectedReturn DOUBLE NOT NULL,
        currency VARCHAR(16) NOT NULL DEFAULT 'NGN',
        paymentStatus VARCHAR(32) NOT NULL DEFAULT 'pending',
        poolStatus VARCHAR(32) NOT NULL DEFAULT 'pending',
        provider VARCHAR(32) NOT NULL DEFAULT 'paystack',
        paidAt DATETIME NULL,
        maturesAt DATETIME NULL,
        notes TEXT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_pool_user (userId),
        INDEX idx_pool_status (poolStatus, paymentStatus)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS community_pool_payout_accounts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL UNIQUE,
        bankCode VARCHAR(32) NOT NULL,
        bankName VARCHAR(160) NOT NULL,
        accountNumber VARCHAR(20) NOT NULL,
        accountName VARCHAR(255) NOT NULL,
        paystackRecipientCode VARCHAR(120) NULL,
        autoPayoutEnabled TINYINT(1) NOT NULL DEFAULT 1,
        verified TINYINT(1) NOT NULL DEFAULT 0,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_pool_payout_user (userId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // Reconcile every individual user's points_accounts & users.points with all summed streaks and ledger entries
    try {
      await prisma.$executeRawUnsafe(`
        INSERT IGNORE INTO points_accounts (userId, balance, lifetimeEarned, annualPoints)
        SELECT id, COALESCE(points, 0), COALESCE(points, 0), LEAST(3000, COALESCE(points, 0))
        FROM users
      `).catch(() => {});

      await prisma.$executeRawUnsafe(`
        UPDATE points_accounts pa
        LEFT JOIN (
          SELECT
            userId,
            COALESCE(SUM(amount), 0) AS ledgerNet,
            COALESCE(SUM(
              CASE
                WHEN amount > 0 AND (
                  LOWER(sourceKey) LIKE 'daily-checkin:%'
                  OR LOWER(sourceKey) LIKE 'daily-login:%'
                  OR LOWER(sourceKey) LIKE 'streak-bonus:%'
                  OR LOWER(reason) LIKE '%streak%'
                  OR LOWER(reason) LIKE '%daily login%'
                  OR LOWER(reason) LIKE '%daily check-in%'
                ) THEN amount
                ELSE 0
              END
            ), 0) AS streakSum
          FROM points_ledger
          GROUP BY userId
        ) pl ON pl.userId = pa.userId
        LEFT JOIN users u ON u.id = pa.userId
        SET
          pa.balance = GREATEST(0, pa.balance, COALESCE(pl.ledgerNet, 0), COALESCE(pl.streakSum, 0), COALESCE(u.points, 0)),
          pa.lifetimeEarned = GREATEST(pa.lifetimeEarned, GREATEST(0, pa.balance, COALESCE(pl.ledgerNet, 0), COALESCE(pl.streakSum, 0), COALESCE(u.points, 0))),
          pa.annualPoints = LEAST(3000, GREATEST(pa.annualPoints, GREATEST(0, pa.balance, COALESCE(pl.ledgerNet, 0), COALESCE(pl.streakSum, 0), COALESCE(u.points, 0))))
      `).catch(() => {});

      await prisma.$executeRawUnsafe(`
        UPDATE users u
        INNER JOIN points_accounts pa ON pa.userId = u.id
        SET u.points = pa.balance
        WHERE COALESCE(u.points, 0) <> pa.balance
      `).catch(() => {});
    } catch (reconErr) {
      console.warn("[DB] Points & streak reconciliation notice:", reconErr);
    }

    await prisma.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS = 1;").catch(() => {});

    isSynced = true;
  } catch (err) {
    console.warn("[DB] Schema auto-sync check caught notice:", err);
  } finally {
    syncInProgress = null;
  }
})();

return syncInProgress;
}
