import { z } from "zod";
import { PASSWORD_RULES } from "../constants";

const emailField = z.string().trim().toLowerCase().min(1, "Enter your email").email("Enter a valid email");

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password"),
});

export const registerSchema = z.object({
  email: emailField,
  password: z
    .string()
    .min(PASSWORD_RULES.MIN_LENGTH, `Password must be at least ${PASSWORD_RULES.MIN_LENGTH} characters`)
    .max(PASSWORD_RULES.MAX_LENGTH, `Password must be at most ${PASSWORD_RULES.MAX_LENGTH} characters`),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;