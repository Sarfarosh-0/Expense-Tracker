import { Schema, Types, model } from 'mongoose';

export const categoryTypes = ['income', 'expense'] as const;

export type CategoryType = (typeof categoryTypes)[number];

export interface Category {
  userId: Types.ObjectId;
  name: string;
  nameKey: string;
  type: CategoryType;
  isSystem: boolean;
  isDefault: boolean;
}

const categorySchema = new Schema<Category>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true },
    nameKey: { type: String, required: true, trim: true, lowercase: true },
    type: { type: String, enum: categoryTypes, required: true },
    isSystem: { type: Boolean, default: false },
    isDefault: { type: Boolean, default: false },
  },
  {
    strict: 'throw',
  },
);

categorySchema.index({ userId: 1, type: 1, nameKey: 1 }, { unique: true });

export const CategoryModel = model<Category>('Category', categorySchema);
