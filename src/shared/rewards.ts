export const REWARD_CAP = 3000;
export const MAX_GRAND_CHAMPIONS_PER_YEAR = 3;
export const COMMISSION_RATE = 0.018; // 1.80% monthly commission
export const COMMISSION_MONTHS_DURATION = 12; // 12 months eligibility
export const QUESTION_MAX_POINTS = 25;
export const DAILY_LOGIN_POINTS = 5;
export const REGISTRATION_BONUS_POINTS = 25;
export const REFERRAL_BONUS_POINTS = 50;

export const BUSINESS_QUESTIONS = [
  { id: "idea", label: "What business idea are you considering?", helper: "Name the product or service in one clear sentence.", type: "textarea", placeholder: "I want to help…" },
  { id: "customer", label: "Who exactly would pay for it first?", helper: "The clearer the first customer group, the stronger the signal.", type: "select", options: [{ value: "clear-segment", label: "I can name one specific customer segment", points: 25 }, { value: "broad-segment", label: "I know the general market but not the first segment", points: 15 }, { value: "unsure", label: "I am still exploring who needs it", points: 5 }] },
  { id: "problem", label: "What real problem does the business solve?", helper: "Choose the statement that best describes the urgency of the problem.", type: "select", options: [{ value: "urgent", label: "It is frequent, costly, or urgent for customers", points: 25 }, { value: "useful", label: "It is useful, but customers can work around it", points: 15 }, { value: "assumption", label: "I have not validated that it is a real problem yet", points: 5 }] },
  { id: "solution", label: "How will your solution make the customer’s life better?", helper: "Describe the outcome, not only the features.", type: "textarea", placeholder: "Customers will be able to…" },
  { id: "registration", label: "What is the business registration status?", helper: "This rewards responsible formalization without penalizing early ideas.", type: "select", options: [{ value: "registered", label: "Properly registered and records are maintained", points: 25 }, { value: "in-progress", label: "Registration is in progress", points: 18 }, { value: "planned", label: "Registration is planned before trading", points: 10 }, { value: "not-yet", label: "Not yet; I am still validating the idea", points: 5 }] },
  { id: "validation", label: "What evidence do you have that people want it?", helper: "Evidence beats enthusiasm.", type: "select", options: [{ value: "paying", label: "Paying customers or signed commitments", points: 25 }, { value: "interviews", label: "Customer interviews, pilots, or waitlist evidence", points: 18 }, { value: "interest", label: "Informal interest from friends or social media", points: 10 }, { value: "none", label: "No evidence yet", points: 5 }] },
  { id: "edge", label: "Why would customers choose you?", helper: "Think about a specific advantage that can be defended.", type: "select", options: [{ value: "defensible", label: "I have a clear, defensible advantage", points: 25 }, { value: "focused", label: "I have a focused niche or better experience", points: 18 }, { value: "unclear", label: "I am still figuring this out", points: 8 }] },
  { id: "revenue", label: "How will the business earn revenue?", helper: "A simple path to payment makes an idea more investable and testable.", type: "select", options: [{ value: "clear", label: "Pricing and payment model are clear", points: 25 }, { value: "draft", label: "I have a draft model to test", points: 15 }, { value: "unknown", label: "Revenue is not defined yet", points: 5 }] },
  { id: "next-step", label: "What is the smallest useful test you can run next?", helper: "A concrete next action is worth more than a perfect plan.", type: "textarea", placeholder: "Within the next 7 days, I will…" },
  { id: "readiness", label: "How ready are you to act in the next 30 days?", helper: "Choose your honest level of commitment.", type: "select", options: [{ value: "committed", label: "I have time, an owner, and a 30-day action plan", points: 25 }, { value: "preparing", label: "I am preparing resources and a first test", points: 15 }, { value: "exploring", label: "I am learning before committing", points: 8 }] },
] as const;

export type BusinessAnswers = Record<string, string>;

function textPoints(value: string | undefined) {
  const length = value?.trim().length ?? 0;
  return length >= 40 ? QUESTION_MAX_POINTS : length >= 12 ? 15 : length > 0 ? 5 : 0;
}

export function scoreBusinessAnswers(answers: BusinessAnswers) {
  return BUSINESS_QUESTIONS.reduce((total, question) => {
    const answer = answers[question.id];
    if (question.type === "textarea") return total + textPoints(answer);
    return total + (question.options.find((option) => option.value === answer)?.points ?? 0);
  }, 0);
}

export function rateBusiness(score: number) {
  if (score >= 225) return "Exceptional readiness";
  if (score >= 185) return "Strong potential";
  if (score >= 140) return "Promising idea";
  return "Needs validation";
}
