import { z } from "zod";

export const credentialsSchema = z.object({
  email: z.string().trim().max(254, "Email must be 254 characters or fewer.").toLowerCase().pipe(z.email("Enter a valid email address.")),
  password: z.string().min(12, "Password must be at least 12 characters.").max(128, "Password must be 128 characters or fewer."),
});

export const roleSchema = z.object({
  role: z.enum(["OWNER", "GUEST"]),
});

export type Credentials = z.infer<typeof credentialsSchema>;
