// =========================================================
// Central school configuration.
// Change these values to rebrand the system for another school.
// =========================================================

export const SCHOOL_NAME = "Mount Olivet Methodist Academy";
export const SCHOOL_SHORT_NAME = "MOMA";
export const SCHOOL_LOCATION = "Dansoman, Accra";
export const SCHOOL_TAGLINE = "Your Vote, Your Future, Your Voice";
export const SCHOOL_MOTTO = "The Truth Stands";
export const SCHOOL_LOGO_PATH = "/images/logo.png";

export const ELECTION_ANNOUNCEMENT_TEXT = `Thank you for participating in the ${SCHOOL_NAME} elections. Your vote has been securely recorded.`;

export const SESSION_COOKIE = {
  admin: "moma_admin_session",
  student: "moma_student_session",
} as const;

// ---------- Pass key settings ----------
// Allowed pass-key lengths (number of digits). Longer = harder to guess.
export const PASSKEY_LENGTHS = [6, 8, 10] as const;
export const DEFAULT_PASSKEY_LENGTH = 8;
export const MAX_PASSKEYS_PER_BATCH = 2000;
export const DEFAULT_BATCH_LABEL = "General";

// ---------- Brute-force protection ----------
// A shared school Wi-Fi means many students share one IP address, so the
// voter limit is deliberately generous. Failures are counted per IP.
export const VOTER_LOGIN_MAX_FAILURES = 25;
export const VOTER_LOGIN_WINDOW_MINUTES = 10;
export const ADMIN_LOGIN_MAX_FAILURES = 8;
export const ADMIN_LOGIN_WINDOW_MINUTES = 15;
