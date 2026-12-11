export const PASSWORD_RULES = {
    MIN_LENGTH: 8,
    MAX_LENGTH: 72, // matches the backend (bcrypt ignores everything after 72 bytes)
} as const;