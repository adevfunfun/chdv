import { Prisma } from '@prisma/client';

export function serialize<T>(data: T): T {
  return JSON.parse(
    JSON.stringify(data, (_, v) => {
      if (v instanceof Prisma.Decimal) {
        return v.toNumber();
      }
      return v;
    }),
  ) as T;
}
