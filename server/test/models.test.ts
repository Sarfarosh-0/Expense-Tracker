import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { CategoryModel, type CategoryType } from '../src/models/category.js';
import { UserModel, type UserTheme } from '../src/models/user.js';

const validUser = {
  name: 'Asha Rao',
  email: 'asha@example.com',
  passwordHash: 'hashed-value',
};

describe('Mongoose models', () => {
  let replSet: MongoMemoryReplSet | undefined;

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    await mongoose.connect(replSet.getUri());
    await Promise.all([UserModel.init(), CategoryModel.init()]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await replSet?.stop();
  });

  beforeEach(async () => {
    await Promise.all([UserModel.deleteMany({}), CategoryModel.deleteMany({})]);
  });

  describe('User', () => {
    it('applies defaults and normalizes email and name', async () => {
      const user = await UserModel.create({
        ...validUser,
        name: '  Asha Rao  ',
        email: 'Asha@Example.COM',
      });

      expect(user.name).toBe('Asha Rao');
      expect(user.email).toBe('asha@example.com');
      expect(user.tokenVersion).toBe(0);
      expect(user.isVerified).toBe(true);
      expect(user.theme).toBe('light');
      expect(user.createdAt).toBeInstanceOf(Date);
    });

    it('accepts the dark theme', async () => {
      const user = await UserModel.create({ ...validUser, theme: 'dark' });

      expect(user.theme).toBe('dark');
    });

    it('requires name, email, and passwordHash', async () => {
      const error = await UserModel.create({}).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(mongoose.Error.ValidationError);
      if (error instanceof mongoose.Error.ValidationError) {
        expect(Object.keys(error.errors).sort()).toEqual(['email', 'name', 'passwordHash']);
      }
    });

    it('rejects an invalid theme', async () => {
      // Invalid on purpose to test runtime schema validation.
      const theme = 'blue' as unknown as UserTheme;

      await expect(UserModel.create({ ...validUser, theme })).rejects.toThrow(
        /`blue` is not a valid enum value/,
      );
    });

    it('rejects unknown fields', async () => {
      const input = { ...validUser, isAdmin: true };

      await expect(UserModel.create(input)).rejects.toThrow(/isAdmin/);
    });

    it('rejects duplicate emails regardless of case', async () => {
      await UserModel.create(validUser);

      const duplicate = await UserModel.create({
        ...validUser,
        email: 'ASHA@example.com',
      }).catch((caught: unknown) => caught);

      expect(duplicate).toHaveProperty('code', 11000);
    });

    it('has a unique email index', async () => {
      const indexes = await UserModel.collection.indexes();

      expect(indexes).toContainEqual(expect.objectContaining({ key: { email: 1 }, unique: true }));
    });
  });

  describe('Category', () => {
    const userId = new mongoose.Types.ObjectId();
    const validCategory = {
      userId,
      name: 'Food & Dining',
      nameKey: 'Food & Dining',
      type: 'expense' as const,
    };

    it('applies defaults and lowercases nameKey', async () => {
      const category = await CategoryModel.create(validCategory);

      expect(category.nameKey).toBe('food & dining');
      expect(category.isSystem).toBe(false);
      expect(category.isDefault).toBe(false);
    });

    it('stores isSystem and isDefault flags', async () => {
      const category = await CategoryModel.create({
        ...validCategory,
        name: 'Uncategorized',
        isSystem: true,
        isDefault: true,
      });

      expect(category.isSystem).toBe(true);
      expect(category.isDefault).toBe(true);
    });

    it('requires userId, name, nameKey, and type', async () => {
      const error = await CategoryModel.create({}).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(mongoose.Error.ValidationError);
      if (error instanceof mongoose.Error.ValidationError) {
        expect(Object.keys(error.errors).sort()).toEqual(['name', 'nameKey', 'type', 'userId']);
      }
    });

    it('rejects an invalid type', async () => {
      // Invalid on purpose to test runtime schema validation.
      const type = 'transfer' as unknown as CategoryType;

      await expect(CategoryModel.create({ ...validCategory, type })).rejects.toThrow(
        /`transfer` is not a valid enum value/,
      );
    });

    it('rejects unknown fields', async () => {
      const input = { ...validCategory, colour: 'red' };

      await expect(CategoryModel.create(input)).rejects.toThrow(/colour/);
    });

    it('enforces unique names per user and type case-insensitively', async () => {
      await CategoryModel.create(validCategory);

      const duplicate = await CategoryModel.create({
        ...validCategory,
        name: 'Food & Dining',
        nameKey: 'food & dining',
      }).catch((caught: unknown) => caught);

      expect(duplicate).toHaveProperty('code', 11000);
    });

    it('allows the same name for another user or the other type', async () => {
      await CategoryModel.create(validCategory);

      await CategoryModel.create({
        ...validCategory,
        userId: new mongoose.Types.ObjectId(),
      });
      await CategoryModel.create({
        ...validCategory,
        type: 'income',
      });

      await expect(CategoryModel.countDocuments()).resolves.toBe(3);
    });

    it('has a unique userId, type, nameKey index', async () => {
      const indexes = await CategoryModel.collection.indexes();

      expect(indexes).toContainEqual(
        expect.objectContaining({
          key: { userId: 1, type: 1, nameKey: 1 },
          unique: true,
        }),
      );
    });
  });
});
