import mongoose, { Schema, type Model } from 'mongoose';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../config/env.js';

export interface IReview {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  language: SupportedLanguage;
  originalCode: string;
  score: number;
  explanation: string;
  readabilityIssues: string[];
  performanceSuggestions: string[];
  bestPractices: string[];
  optimizedCode: string;
  model: string;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    language: {
      type: String,
      enum: SUPPORTED_LANGUAGES,
      required: true,
    },
    originalCode: {
      type: String,
      required: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    explanation: {
      type: String,
      required: true,
    },
    readabilityIssues: {
      type: [String],
      default: [],
    },
    performanceSuggestions: {
      type: [String],
      default: [],
    },
    bestPractices: {
      type: [String],
      default: [],
    },
    optimizedCode: {
      type: String,
      required: true,
    },
    model: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

reviewSchema.index({ userId: 1, createdAt: -1 });
reviewSchema.index({ projectId: 1, createdAt: -1 });

export const ReviewModel: Model<IReview> =
  mongoose.models.Review || mongoose.model<IReview>('Review', reviewSchema);
