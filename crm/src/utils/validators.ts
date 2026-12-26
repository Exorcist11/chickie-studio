import { z } from "zod";

export const PHONE_PATTERN = /^(0|\+84)[0-9]{9,10}$/;

export const requiredText = (max: number) =>
  z.string().trim().min(1, "validation.required").max(max, "validation.tooLong");

export const optionalText = (max: number) => z.string().trim().max(max, "validation.tooLong");

export const positiveMoney = z.number().positive("validation.positive");

export const phone = z.string().trim().regex(PHONE_PATTERN, "validation.phone");

export const optionalEmail = z.string().trim().email("validation.email").or(z.literal(""));
