import { z } from "zod";

export const transactionSchema = z.object({
  title: z.string().trim().min(1, "Add a description").max(100, "Use 100 characters or fewer"),
  amount: z.string()
    .trim()
    .regex(/^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/, "Enter an amount with up to 2 decimal places")
    .refine((value) => Number(value) > 0, "Amount must be greater than zero"),
  type: z.enum(["INCOME", "EXPENSE"]),
  category: z.string().trim().min(1, "Choose a category").max(40),
  date: z.iso.date("Enter a valid date"),
});

export type TransactionInput = z.infer<typeof transactionSchema>;
