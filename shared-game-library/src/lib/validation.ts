import { z } from "zod";

const optionalUrlSchema = z
  .string()
  .trim()
  .refine((value: string) => value === "" || /^https?:\/\//i.test(value), {
    message: "Enter a valid http:// or https:// URL.",
  });

const optionalSizeGbSchema = z
  .string()
  .trim()
  .refine(
    (value: string) => {
      if (value === "") return true;
      const size = Number(value);
      return Number.isFinite(size) && size >= 0 && size <= 99_999_999.99;
    },
    { message: "Enter a valid size in GB, such as 18 or 64.5." },
  );

export const downloadLinkSchema = z.object({
  label: z.string().trim().min(1, "Link label is required.").max(100),
  url: z
    .string()
    .trim()
    .url("Enter a valid download URL.")
    .refine((value: string) => /^https?:\/\//i.test(value), {
      message: "Download URL must start with http:// or https://.",
    }),
});

export const downloadSectionSchema = z.object({
  name: z.string().trim().min(1, "Section name is required.").max(100),
  version: z.string().trim().max(60),
  size_gb: optionalSizeGbSchema,
  description: z.string().trim().max(1000),
  notes: z.string().trim().max(2000),
  links: z
    .array(downloadLinkSchema)
    .min(1, "Add at least one link to this section."),
});

export const gameSchema = z.object({
  name: z.string().trim().min(1, "Game name is required.").max(150),
  version: z.string().trim().max(60),
  description: z.string().trim().max(5000),
  rating: z.string().trim().max(5000),
  cover_image_url: optionalUrlSchema,
  sections: z.array(downloadSectionSchema),
  played_friend_ids: z.array(z.string().uuid()),
});

export const friendSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, "Username must be at least 2 characters.")
    .max(40, "Username must be 40 characters or fewer."),
});

export type GameSchemaValues = z.infer<typeof gameSchema>;
export type FriendSchemaValues = z.infer<typeof friendSchema>;
