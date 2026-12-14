import { z } from 'zod';

export const postSchema = z.object({
  userId: z.number().int(),
  id: z.number().int(),
  title: z.string(),
  body: z.string(),
});

export const postsSchema = z.array(postSchema);

export type Post = z.infer<typeof postSchema>;
export type NewPost = Omit<Post, 'id'>;
