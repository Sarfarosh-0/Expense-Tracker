import { Schema, model } from 'mongoose';

export const userThemes = ['light', 'dark'] as const;

export type UserTheme = (typeof userThemes)[number];

export interface User {
  name: string;
  email: string;
  passwordHash: string;
  tokenVersion: number;
  isVerified: boolean;
  theme: UserTheme;
  createdAt?: Date;
}

const userSchema = new Schema<User>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    passwordHash: { type: String, required: true },
    tokenVersion: { type: Number, default: 0 },
    isVerified: { type: Boolean, default: true },
    theme: { type: String, enum: userThemes, default: 'light' },
  },
  {
    strict: 'throw',
    timestamps: { createdAt: true, updatedAt: false },
  },
);

export const UserModel = model<User>('User', userSchema);
