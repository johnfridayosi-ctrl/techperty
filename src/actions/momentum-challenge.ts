"use server";

import fs from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { ensureDatabaseSchema } from "@/lib/db-sync";
import {
  awardPointsWithGrandChampionCheck,
  ensureUserLoyaltyAccount,
} from "@/actions/rewards";
import {
  createInitialChallengeState,
  formatCompletionMessage,
  formatDayPromptText,
  formatGentleGuidance,
  MOMENTUM_CHALLENGE_DAYS,
  MomentumChallengeState,
  validateChallengeAttempt,
} from "@/lib/momentum-challenge";

const DATA_DIR = path.join(process.cwd(), "data");
const FALLBACK_FILE = path.join(DATA_DIR, "momentum-challenges.json");

async function ensureMomentumTable() {
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS momentum_challenges (
        userId INT PRIMARY KEY,
        userName VARCHAR(120) NOT NULL DEFAULT '',
        currentDay INT NOT NULL DEFAULT 1,
        totalPoints INT NOT NULL DEFAULT 0,
        challengeComplete TINYINT(1) NOT NULL DEFAULT 0,
        awaitingName TINYINT(1) NOT NULL DEFAULT 1,
        dayPresented INT NOT NULL DEFAULT 0,
        completedDaysJson TEXT,
        badgesJson TEXT,
        messagesJson LONGTEXT,
        updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    return true;
  } catch (err) {
    console.warn("[MomentumChallenge] DB table setup fallback to JSON:", err);
    return false;
  }
}

async function readFallbackMap(): Promise<Record<string, MomentumChallengeState>> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const raw = await fs.readFile(FALLBACK_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function writeFallbackState(userId: number, state: MomentumChallengeState) {
  const map = await readFallbackMap();
  map[String(userId)] = state;
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FALLBACK_FILE, JSON.stringify(map, null, 2), "utf-8");
}

async function loadStateForUser(userId: number): Promise<MomentumChallengeState> {
  const dbReady = await ensureMomentumTable();
  if (dbReady) {
    try {
      const rows = await prisma.$queryRawUnsafe<any[]>(
        "SELECT * FROM momentum_challenges WHERE userId = ? LIMIT 1",
        userId
      );
      if (rows && rows[0]) {
        const r = rows[0];
        const parsedMsgs = JSON.parse(r.messagesJson || "[]");
        const parsedDays = JSON.parse(r.completedDaysJson || "[]");
        const parsedBadges = JSON.parse(r.badgesJson || "[]");
        return {
          user_name: r.userName || "",
          current_day: Number(r.currentDay || 1),
          total_points: Number(r.totalPoints || 0),
          challenge_complete: Boolean(r.challengeComplete),
          awaiting_name: Boolean(r.awaitingName),
          day_presented: Number(r.dayPresented || 0),
          completed_days: Array.isArray(parsedDays) ? parsedDays : [],
          badges: Array.isArray(parsedBadges) ? parsedBadges : [],
          messages:
            Array.isArray(parsedMsgs) && parsedMsgs.length > 0
              ? parsedMsgs
              : createInitialChallengeState().messages,
        };
      }
    } catch (err) {
      console.warn("[MomentumChallenge] DB read notice:", err);
    }
  } else {
    const map = await readFallbackMap();
    if (map[String(userId)]) {
      return map[String(userId)];
    }
  }

  return createInitialChallengeState();
}

async function saveStateForUser(userId: number, state: MomentumChallengeState) {
  const dbReady = await ensureMomentumTable();
  if (dbReady) {
    try {
      await prisma.$executeRawUnsafe(
        `INSERT INTO momentum_challenges
          (userId, userName, currentDay, totalPoints, challengeComplete, awaitingName, dayPresented, completedDaysJson, badgesJson, messagesJson)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           userName = VALUES(userName),
           currentDay = VALUES(currentDay),
           totalPoints = VALUES(totalPoints),
           challengeComplete = VALUES(challengeComplete),
           awaitingName = VALUES(awaitingName),
           dayPresented = VALUES(dayPresented),
           completedDaysJson = VALUES(completedDaysJson),
           badgesJson = VALUES(badgesJson),
           messagesJson = VALUES(messagesJson)`,
        userId,
        state.user_name,
        state.current_day,
        state.total_points,
        state.challenge_complete ? 1 : 0,
        state.awaiting_name ? 1 : 0,
        state.day_presented,
        JSON.stringify(state.completed_days),
        JSON.stringify(state.badges),
        JSON.stringify(state.messages)
      );
      return;
    } catch (err) {
      console.warn("[MomentumChallenge] DB write fallback:", err);
    }
  }

  await writeFallbackState(userId, state);
}

async function unlockUserBadge(
  userId: number,
  slug: string,
  name: string,
  description: string,
  color: string
) {
  try {
    let badge = await prisma.badge.findUnique({ where: { slug } }).catch(() => null);
    if (!badge) {
      badge = await prisma.badge.create({
        data: { slug, name, description, color },
      });
    }
    await prisma.userBadge
      .upsert({
        where: { userId_badgeId: { userId, badgeId: badge.id } },
        create: { userId, badgeId: badge.id },
        update: {},
      })
      .catch(() => null);
  } catch (err) {
    console.warn("[MomentumChallenge] Badge assignment skipped:", err);
  }
}

export async function getMomentumChallengeStateAction(clientToken?: string) {
  const user = clientToken ? await getCurrentUser(clientToken) : await getCurrentUser();
  if (!user) {
    return {
      authenticated: false,
      state: createInitialChallengeState(),
    };
  }

  const state = await loadStateForUser(user.id);
  return {
    authenticated: true,
    state,
  };
}

export async function submitMomentumMessageAction(input: {
  message?: string;
  actionType?: "reply" | "present_day" | "restart";
  clientToken?: string;
}) {
  const user = input.clientToken
    ? await getCurrentUser(input.clientToken)
    : await getCurrentUser();

  if (!user) {
    throw new Error("Please sign in to participate and earn Techperty Points.");
  }

  let state = await loadStateForUser(user.id);
  const now = new Date().toISOString();

  // Optional reset if user wants to replay the dialogue (idempotent sourceKeys prevent double-awarding DB points)
  if (input.actionType === "restart") {
    const fresh = createInitialChallengeState();
    await saveStateForUser(user.id, fresh);
    return {
      state: fresh,
      pointsAwarded: 0,
    };
  }

  // Present the next active single day when user clicks "Start Day X" / resumes
  if (input.actionType === "present_day") {
    if (state.challenge_complete) {
      return { state, pointsAwarded: 0 };
    }
    if (state.awaiting_name) {
      return { state, pointsAwarded: 0 };
    }
    const spec =
      MOMENTUM_CHALLENGE_DAYS.find((d) => d.day === state.current_day) ||
      MOMENTUM_CHALLENGE_DAYS[0];

    if (state.day_presented < spec.day) {
      state = {
        ...state,
        day_presented: spec.day,
        messages: [
          ...state.messages,
          {
            id: `coach_day_${spec.day}_${Date.now()}`,
            role: "coach",
            text: formatDayPromptText(spec, state.user_name),
            day: spec.day,
            createdAt: now,
          },
        ],
      };
      await saveStateForUser(user.id, state);
    }
    return { state, pointsAwarded: 0 };
  }

  const rawText = (input.message || "").trim();
  if (!rawText) {
    throw new Error("Please enter a response before sending.");
  }

  const userMsg = {
    id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    role: "user" as const,
    text: rawText,
    createdAt: now,
  };

  // Step A: Waiting for user's name -> greet & immediately present Day 1
  if (state.awaiting_name) {
    // Extract clean name (handle "My name is Ada" / "I am Tunde" / "John")
    const cleanedName = rawText
      .replace(/^(my name is|i am|i'm|call me|it's|hi[, ]+i'm)\s+/i, "")
      .replace(/[.!?]+$/, "")
      .trim()
      .slice(0, 60);

    if (cleanedName.length < 2) {
      const retryState: MomentumChallengeState = {
        ...state,
        messages: [
          ...state.messages,
          userMsg,
          {
            id: `coach_name_retry_${Date.now()}`,
            role: "coach",
            text: "Please share your first name (at least 2 characters) so I can personalize your 7-Day Techperty Momentum Challenge!",
            createdAt: now,
          },
        ],
      };
      await saveStateForUser(user.id, retryState);
      return { state: retryState, pointsAwarded: 0 };
    }

    const day1 = MOMENTUM_CHALLENGE_DAYS[0];
    const nextState: MomentumChallengeState = {
      ...state,
      user_name: cleanedName,
      awaiting_name: false,
      current_day: 1,
      day_presented: 1,
      messages: [
        ...state.messages,
        userMsg,
        {
          id: `coach_day_1_${Date.now()}`,
          role: "coach",
          text: formatDayPromptText(day1, cleanedName),
          day: 1,
          createdAt: now,
        },
      ],
    };
    await saveStateForUser(user.id, nextState);
    return { state: nextState, pointsAwarded: 0 };
  }

  // Step B: Challenge already complete
  if (state.challenge_complete) {
    const doneState: MomentumChallengeState = {
      ...state,
      messages: [
        ...state.messages,
        userMsg,
        {
          id: `coach_done_${Date.now()}`,
          role: "coach",
          text: formatCompletionMessage(state.user_name || "Builder", state.total_points),
          createdAt: now,
        },
      ],
    };
    await saveStateForUser(user.id, doneState);
    return { state: doneState, pointsAwarded: 0 };
  }

  const currentSpec =
    MOMENTUM_CHALLENGE_DAYS.find((d) => d.day === state.current_day) ||
    MOMENTUM_CHALLENGE_DAYS[0];

  // If current_day was not presented yet (user came back tomorrow and typed "ready" / "hi" / etc.)
  if (state.day_presented < currentSpec.day) {
    const presentedState: MomentumChallengeState = {
      ...state,
      day_presented: currentSpec.day,
      messages: [
        ...state.messages,
        userMsg,
        {
          id: `coach_day_${currentSpec.day}_${Date.now()}`,
          role: "coach",
          text: formatDayPromptText(currentSpec, state.user_name),
          day: currentSpec.day,
          createdAt: now,
        },
      ],
    };
    await saveStateForUser(user.id, presentedState);
    return { state: presentedState, pointsAwarded: 0 };
  }

  // Step C: Validate current day's verification response
  const validation = validateChallengeAttempt(rawText, currentSpec);
  if (!validation.valid) {
    const guidance = formatGentleGuidance(currentSpec);
    const rejectedState: MomentumChallengeState = {
      ...state,
      messages: [
        ...state.messages,
        userMsg,
        {
          id: `coach_retry_${Date.now()}`,
          role: "coach",
          text: guidance,
          day: currentSpec.day,
          createdAt: now,
        },
      ],
    };
    await saveStateForUser(user.id, rejectedState);
    return { state: rejectedState, pointsAwarded: 0 };
  }

  // Step D: Approved! Award real Techperty Points & unlock badges in database
  await ensureDatabaseSchema();
  await ensureUserLoyaltyAccount(user.id);

  const sourceKey = `momentum-challenge:${user.id}:day-${currentSpec.day}`;
  const reason = `7-Day Momentum Challenge — Day ${currentSpec.day}: ${currentSpec.title}`;
  const awardRes = await awardPointsWithGrandChampionCheck(
    user.id,
    currentSpec.points,
    reason,
    sourceKey
  );

  // Also ensure users.points reflects updated balance
  const actualAccount = await prisma.pointsAccount
    .findUnique({ where: { userId: user.id } })
    .catch(() => null);
  if (actualAccount) {
    await prisma
      .$executeRawUnsafe(
        "UPDATE users SET points = ? WHERE id = ?",
        actualAccount.balance,
        user.id
      )
      .catch(() => {});
  }

  const nextBadges = [...state.badges];
  if (currentSpec.badge && currentSpec.badgeSlug) {
    await unlockUserBadge(
      user.id,
      currentSpec.badgeSlug,
      currentSpec.badge,
      `Earned during Day ${currentSpec.day} of the 7-Day Techperty Momentum Challenge.`,
      currentSpec.day === 7 ? "purple" : "emerald"
    );
    if (!nextBadges.includes(currentSpec.badge)) {
      nextBadges.push(currentSpec.badge);
    }
  }

  const nextCompletedDays = state.completed_days.includes(currentSpec.day)
    ? state.completed_days
    : [...state.completed_days, currentSpec.day];

  const earnedThisStep = awardRes.awarded;
  const nextTotalPoints = state.total_points + earnedThisStep;
  const isFinalDay = currentSpec.day >= 7;

  let coachReply: string;
  if (isFinalDay) {
    coachReply = formatCompletionMessage(state.user_name || "Builder", nextTotalPoints);
  } else {
    const nextDayNum = currentSpec.day + 1;
    const badgeNotice = currentSpec.badge ? ` and unlocked the ${currentSpec.badge}` : "";
    const pointsNote =
      earnedThisStep > 0
        ? `you've earned +${earnedThisStep} Techperty Points${badgeNotice}.`
        : awardRes.message === "Already awarded"
        ? `you've completed this step (points for Day ${currentSpec.day} were already credited to your ledger${badgeNotice}).`
        : `you've completed this step (annual points cap reached${badgeNotice}).`;
    coachReply =
      `Strong work, ${state.user_name || "Builder"}! Approved — ${pointsNote}\n\n` +
      `Challenge Total: ${nextTotalPoints} points (Day ${currentSpec.day}/7 complete).\n` +
      `I'll see you tomorrow for Day ${nextDayNum}!`;
  }

  const updatedState: MomentumChallengeState = {
    ...state,
    current_day: isFinalDay ? 7 : currentSpec.day + 1,
    total_points: nextTotalPoints,
    challenge_complete: isFinalDay,
    completed_days: nextCompletedDays,
    badges: nextBadges,
    messages: [
      ...state.messages,
      userMsg,
      {
        id: `coach_pass_${currentSpec.day}_${Date.now()}`,
        role: "coach",
        text: coachReply,
        day: currentSpec.day,
        pointsAwarded: earnedThisStep > 0 ? earnedThisStep : undefined,
        badgeUnlocked: currentSpec.badge,
        createdAt: now,
      },
    ],
  };

  await saveStateForUser(user.id, updatedState);

  try {
    revalidatePath("/workspace");
    revalidatePath("/admin");
  } catch {}

  return {
    state: updatedState,
    pointsAwarded: earnedThisStep,
    walletBalance: actualAccount?.balance,
  };
}
