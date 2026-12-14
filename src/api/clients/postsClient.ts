import type { ApiClient, ApiResponse } from '../apiClient';
import { postSchema, postsSchema, type NewPost, type Post } from '../schemas/post';

export class PostsClient {
  constructor(private readonly api: ApiClient) {}

  getPost(id: number): Promise<ApiResponse<Post>> {
    return this.api.get(`/posts/${id}`, { schema: postSchema });
  }

  listPosts(params?: { userId?: number }): Promise<ApiResponse<Post[]>> {
    return this.api.get('/posts', { schema: postsSchema, params });
  }

  createPost(payload: NewPost): Promise<ApiResponse<Post>> {
    return this.api.post('/posts', { data: payload, schema: postSchema });
  }

  /** Negative-path helper: returns the status without throwing on 404. */
  getMissingPost(id: number): Promise<ApiResponse<unknown>> {
    return this.api.get(`/posts/${id}`, { allowedStatus: [404] });
  }
}
