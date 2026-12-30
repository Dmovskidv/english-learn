import { User } from './user.entity';

/** Public, API-safe projection of a user (never includes the password hash). */
export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  preferredLanguage: string;
}

export function toUserProfile(user: User): UserProfile {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    preferredLanguage: user.preferredLanguage,
  };
}
