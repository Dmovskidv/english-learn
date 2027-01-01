import { User } from './user.entity';

/** Public, API-safe projection of a user (never includes the password hash). */
export interface UserProfile {
  id: string;
  email: string;
  name: string;
  language: string;
}

export function toUserProfile(user: User): UserProfile {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    language: user.language,
  };
}
