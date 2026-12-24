import { NextResponse, type NextRequest } from "next/server";

import { callLaravel, LaravelError, toAuthUser, type LaravelUser } from "./backend";
import {
  clearAuthCookies,
  csrfCookieOptions,
  getOrCreateCsrfToken,
  guardMutation,
  jsonError,
  NO_STORE_HEADERS,
  readSessionToken,
  setAuthCookies,
} from "./bff";
import { AUTH_DEVICE_NAME } from "./constants";
import { CSRF_COOKIE_NAME } from "./csrf";
import { safeNextPath } from "./redirects";
import { canAccessPath, getHomePath } from "./roles";
import { invalidateSessionMemo } from "./session";
import type { AuthenticatedResponse, TwoFactorChallengeResponse } from "./types";

interface LaravelAuthData {
  user?: LaravelUser | null;
  token?: unknown;
  two_factor_required?: unknown;
  challenge_token?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

async function readBody(request: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const value: unknown = await request.json();

    return isRecord(value) ? value : null;
  } catch {
    return null;
  }
}

function readString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;

  return value.length > 0 && value.length <= maxLength ? value : null;
}

function readTrimmedString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();

  return trimmed.length > 0 && trimmed.length <= maxLength ? trimmed : null;
}

function buildAuthResponse(data: LaravelAuthData, requestedNext: unknown): NextResponse {
  if (data.two_factor_required === true) {
    const challengeToken =
      typeof data.challenge_token === "string" && data.challenge_token.length > 0
        ? data.challenge_token
        : null;

    if (!challengeToken) {
      return jsonError("Authentication could not be completed.", 502);
    }

    const challenge: TwoFactorChallengeResponse = {
      status: "two_factor_required",
      challengeToken,
    };

    return NextResponse.json(challenge, { headers: NO_STORE_HEADERS });
  }

  const token =
    typeof data.token === "string" && data.token.length > 0 ? data.token : null;

  if (!token || !isRecord(data.user)) {
    return jsonError("Authentication could not be completed.", 502);
  }

  const user = toAuthUser(data.user as LaravelUser);
  const next = safeNextPath(requestedNext);
  const redirectTo =
    next && canAccessPath(next, user.roles) ? next : getHomePath(user.roles);

  const response: AuthenticatedResponse = {
    status: "authenticated",
    user,
    redirectTo,
  };

  const nextResponse = NextResponse.json(response, {
    headers: NO_STORE_HEADERS,
  });

  setAuthCookies(nextResponse, token);

  return nextResponse;
}

function authErrorResponse(error: unknown): NextResponse {
  if (!(error instanceof LaravelError)) {
    return jsonError("The authentication service is unavailable.", 502);
  }

  switch (error.status) {
    case 422:
      return jsonError("The given data was invalid.", 422, {
        errors: error.errors,
      });
    case 429:
      return jsonError("Too many requests. Please try again later.", 429, {
        retryAfterSeconds: error.retryAfterSeconds,
      });
    case 403:
      return jsonError("This account cannot sign in.", 403, {
        errors: {
          account: [error.message === "Your mobile number is awaiting manual verification by FEEDAX."
            ? "manual_verification_pending"
            : error.message === "This mobile number is not verified."
              ? "mobile_unverified"
              : "inactive_or_unverified"],
        },
      });
    case 409:
      return jsonError(error.message, 409);
    case 503:
      return jsonError("The verification code could not be sent.", 503, {
        errors: { delivery: ["failed"] },
      });
    default:
      return jsonError("The authentication service is unavailable.", 502);
  }
}

export async function loginHandler(request: NextRequest): Promise<NextResponse> {
  const rejected = guardMutation(request);
  if (rejected) return rejected;

  const body = await readBody(request);
  if (!body) return jsonError("Invalid request.", 400);

  const mobile = readTrimmedString(body.mobile, 16);
  const password = readString(body.password, 200);

  if (!mobile || !password) {
    return jsonError("Mobile and password are required.", 422, {
      errors: {
        ...(mobile ? {} : { mobile: ["required"] }),
        ...(password ? {} : { password: ["required"] }),
      },
    });
  }

  try {
    const { data } = await callLaravel<LaravelAuthData>("/auth/login", {
      method: "POST",
      body: {
        mobile,
        password,
        device_name: AUTH_DEVICE_NAME,
      },
    });

    return buildAuthResponse(data, body.next);
  } catch (error) {
    return authErrorResponse(error);
  }
}

export async function registerHandler(request: NextRequest): Promise<NextResponse> {
  const rejected = guardMutation(request);
  if (rejected) return rejected;

  const body = await readBody(request);
  if (!body) return jsonError("Invalid request.", 400);

  const name = readTrimmedString(body.name, 150);
  const mobile = readTrimmedString(body.mobile, 20);
  const countryCode = readTrimmedString(body.country_code, 3);
  const code = readTrimmedString(body.code, 6);
  const password = readString(body.password, 200);
  const preferredLanguage = body.preferred_language === "en" ? "en" : "ne";
  const address = isRecord(body.address) ? body.address : null;

  if (!name || !mobile || !address) {
    return jsonError("Name, mobile and address are required.", 422);
  }

  if (body.terms_accepted !== true) {
    return jsonError("You must accept the privacy policy and terms to register.", 422, {
      errors: { terms_accepted: ["accepted"] },
    });
  }

  try {
    const { data } = await callLaravel<LaravelAuthData>("/auth/register", {
      method: "POST",
      body: {
        name,
        mobile,
        ...(countryCode ? { country_code: countryCode.toUpperCase() } : {}),
        ...(code ? { code } : {}),
        ...(password ? { password, password_confirmation: password } : {}),
        preferred_language: preferredLanguage,
        terms_accepted: body.terms_accepted,
        address,
        device_name: AUTH_DEVICE_NAME,
      },
    });

    return buildAuthResponse(data, "/register/status");
  } catch (error) {
    return authErrorResponse(error);
  }
}

export async function otpRequestHandler(request: NextRequest): Promise<NextResponse> {
  const rejected = guardMutation(request);
  if (rejected) return rejected;

  const body = await readBody(request);
  if (!body) return jsonError("Invalid request.", 400);

  const mobile = readTrimmedString(body.mobile, 16);
  const purpose =
    body.purpose === "register"
      ? "register"
      : body.purpose === "reset_password"
        ? "reset_password"
        : "login";
  const password = purpose === "login" ? readString(body.password, 255) : null;

  if (!mobile) {
    return jsonError("A mobile number is required.", 422, {
      errors: { mobile: ["required"] },
    });
  }

  try {
    await callLaravel("/auth/otp/request", {
      method: "POST",
      body: { mobile, purpose, ...(password ? { password } : {}) },
    });

    return NextResponse.json({ status: "sent" }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return authErrorResponse(error);
  }
}

export async function otpVerifyHandler(request: NextRequest): Promise<NextResponse> {
  const rejected = guardMutation(request);
  if (rejected) return rejected;

  const body = await readBody(request);
  if (!body) return jsonError("Invalid request.", 400);

  const mobile = readTrimmedString(body.mobile, 16);
  const code = readTrimmedString(body.code, 6);
  const password = readString(body.password, 255);

  if (!mobile || !code) {
    return jsonError("Mobile and code are required.", 422, {
      errors: {
        ...(mobile ? {} : { mobile: ["required"] }),
        ...(code ? {} : { code: ["required"] }),
      },
    });
  }

  try {
    const { data } = await callLaravel<LaravelAuthData>("/auth/otp/verify", {
      method: "POST",
      body: { mobile, code, ...(password ? { password } : {}), device_name: AUTH_DEVICE_NAME },
    });

    return buildAuthResponse(data, body.next);
  } catch (error) {
    return authErrorResponse(error);
  }
}

export async function passwordResetHandler(request: NextRequest): Promise<NextResponse> {
  const rejected = guardMutation(request);
  if (rejected) return rejected;

  const body = await readBody(request);
  if (!body) return jsonError("Invalid request.", 400);

  const mobile = readTrimmedString(body.mobile, 16);
  const code = readTrimmedString(body.code, 6);
  const password = readString(body.password, 255);
  const passwordConfirmation = readString(body.password_confirmation, 255);

  if (!mobile || !code || !password || !passwordConfirmation) {
    return jsonError("Mobile, code and password are required.", 422);
  }

  try {
    await callLaravel("/auth/password/reset", {
      method: "POST",
      body: {
        mobile,
        code,
        password,
        password_confirmation: passwordConfirmation,
      },
    });

    return NextResponse.json(
      { status: "reset" },
      { headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    return authErrorResponse(error);
  }
}

export async function twoFactorChallengeHandler(
  request: NextRequest,
): Promise<NextResponse> {
  const rejected = guardMutation(request);
  if (rejected) return rejected;

  const body = await readBody(request);
  if (!body) return jsonError("Invalid request.", 400);

  const challengeToken = readTrimmedString(body.challengeToken, 200);
  const code = readTrimmedString(body.code, 6);
  const recoveryCode = readTrimmedString(body.recoveryCode, 40);

  if (!challengeToken) {
    return jsonError("The authentication challenge is missing.", 422, {
      errors: { challenge_token: ["required"] },
    });
  }

  if (!code && !recoveryCode) {
    return jsonError("An authentication code is required.", 422, {
      errors: { code: ["required"] },
    });
  }

  try {
    const { data } = await callLaravel<LaravelAuthData>("/auth/2fa/challenge", {
      method: "POST",
      body: {
        challenge_token: challengeToken,
        ...(code ? { code } : {}),
        ...(recoveryCode ? { recovery_code: recoveryCode } : {}),
        device_name: AUTH_DEVICE_NAME,
      },
    });

    return buildAuthResponse(data, body.next);
  } catch (error) {
    return authErrorResponse(error);
  }
}

export async function logoutHandler(request: NextRequest): Promise<NextResponse> {
  const rejected = guardMutation(request);
  if (rejected) return rejected;

  const token = readSessionToken(request);
  invalidateSessionMemo(token);

  if (token) {
    try {
      await callLaravel("/auth/logout", { method: "POST", token });
    } catch {
      // Clear the local cookie even when revocation is temporarily unavailable.
    }
  }

  const response = NextResponse.json(
    { status: "signed_out" },
    { headers: NO_STORE_HEADERS },
  );

  clearAuthCookies(response);

  return response;
}

export function csrfHandler(request: NextRequest): NextResponse {
  const token = getOrCreateCsrfToken(request);
  const response = NextResponse.json({ token }, { headers: NO_STORE_HEADERS });

  response.cookies.set(CSRF_COOKIE_NAME, token, csrfCookieOptions());

  return response;
}
