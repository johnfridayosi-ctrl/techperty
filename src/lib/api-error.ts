import { NextResponse } from "next/server";

/**
 * Maps thrown action errors (including session auth codes 10001/10002)
 * into consistent JSON error responses.
 */
export function apiErrorResponse(error: any, fallbackMessage = "Internal server error", defaultStatus = 500) {
  const message = error?.message || fallbackMessage;
  let status = defaultStatus;

  if (message.includes("10001") || message.includes("Please login") || message.includes("Unauthorized")) {
    status = 401;
  } else if (message.includes("10002") || message.includes("required permission") || message.includes("Access denied")) {
    status = 403;
  } else if (
    message.includes("required") ||
    message.includes("not found") ||
    message.includes("Invalid") ||
    message.includes("cannot") ||
    message.includes("already") ||
    message.includes("Maximum")
  ) {
    status = 400;
  }

  return NextResponse.json({ success: false, error: message }, { status });
}
