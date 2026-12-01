import mongoose, { Schema, type Document, type Model } from 'mongoose';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../config/env.js';

export interface IProjectDocument extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  description: string;
  defaultLanguage: SupportedLanguage;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProjectDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 400,
    },
    defaultLanguage: {
      type: String,
      enum: SUPPORTED_LANGUAGES,
      default: 'javascript',
    },
  },
  {
    timestamps: true,
  }
);

projectSchema.index({ userId: 1, createdAt: -1 });

export const ProjectModel: Model<IProjectDocument> =
  mongoose.models.Project || mongoose.model<IProjectDocument>('Project', projectSchema);
