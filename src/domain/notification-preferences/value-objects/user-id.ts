import { InvalidUserIdError } from '../errors/invalid-user-id.error.js';

declare const userIdBrand: unique symbol;

export type UserId = string & { readonly [userIdBrand]: true };

export const UserId = {
  from(value: string): UserId {
    const trimmed = value?.trim();
    if (!trimmed) {
      throw new InvalidUserIdError();
    }
    return trimmed as UserId;
  },
};
