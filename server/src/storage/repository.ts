import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { hasMongoUri, type SupportedLanguage } from '../config/env.js';
import { UserModel } from '../models/User.js';
import { ProjectModel } from '../models/Project.js';
import { ReviewModel } from '../models/Review.js';
import { ApiError } from '../utils/ApiError.js';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  password?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectRecord {
  id: string;
  userId: string;
  name: string;
  description: string;
  defaultLanguage: SupportedLanguage;
  createdAt: string;
  updatedAt: string;
  reviewCount?: number;
  averageScore?: number | null;
}

export interface ReviewRecord {
  id: string;
  userId: string;
  projectId: string;
  projectName?: string;
  language: SupportedLanguage;
  originalCode: string;
  score: number;
  explanation: string;
  readabilityIssues: string[];
  performanceSuggestions: string[];
  bestPractices: string[];
  optimizedCode: string;
  model: string;
  createdAt: string;
}

interface MemoryStore {
  users: Map<string, UserRecord & { password: string }>;
  projects: Map<string, ProjectRecord>;
  reviews: Map<string, ReviewRecord>;
}

declare global {
  var __codeLensMemoryStore: MemoryStore | undefined;
}

function getMemoryStore(): MemoryStore {
  if (!globalThis.__codeLensMemoryStore) {
    globalThis.__codeLensMemoryStore = {
      users: new Map(),
      projects: new Map(),
      reviews: new Map(),
    };
  }
  return globalThis.__codeLensMemoryStore;
}

export function resetMemoryStoreForTests(): void {
  globalThis.__codeLensMemoryStore = {
    users: new Map(),
    projects: new Map(),
    reviews: new Map(),
  };
}

function generateObjectId(): string {
  return crypto.randomBytes(12).toString('hex');
}

function serializeUser(doc: {
  _id: mongoose.Types.ObjectId | string;
  name: string;
  email: string;
  password?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}, includePassword = false): UserRecord {
  const base: UserRecord = {
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
  if (includePassword && doc.password) {
    base.password = doc.password;
  }
  return base;
}

function serializeProject(doc: {
  _id: mongoose.Types.ObjectId | string;
  userId: mongoose.Types.ObjectId | string;
  name: string;
  description?: string;
  defaultLanguage: SupportedLanguage;
  createdAt: Date | string;
  updatedAt: Date | string;
}): ProjectRecord {
  return {
    id: String(doc._id),
    userId: String(doc.userId),
    name: doc.name,
    description: doc.description ?? '',
    defaultLanguage: doc.defaultLanguage,
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}

function serializeReview(
  doc: {
    _id: mongoose.Types.ObjectId | string;
    userId: mongoose.Types.ObjectId | string;
    projectId: mongoose.Types.ObjectId | string;
    language: SupportedLanguage;
    originalCode: string;
    score: number;
    explanation: string;
    readabilityIssues: string[];
    performanceSuggestions: string[];
    bestPractices: string[];
    optimizedCode: string;
    model: string;
    createdAt: Date | string;
  },
  projectName?: string
): ReviewRecord {
  return {
    id: String(doc._id),
    userId: String(doc.userId),
    projectId: String(doc.projectId),
    projectName,
    language: doc.language,
    originalCode: doc.originalCode,
    score: doc.score,
    explanation: doc.explanation,
    readabilityIssues: [...doc.readabilityIssues],
    performanceSuggestions: [...doc.performanceSuggestions],
    bestPractices: [...doc.bestPractices],
    optimizedCode: doc.optimizedCode,
    model: doc.model,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

async function useMongo(): Promise<boolean> {
  if (!hasMongoUri()) {
    return false;
  }
  await connectDB();
  return true;
}

export const UserRepository = {
  async findByEmail(email: string, includePassword = false): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (await useMongo()) {
      const query = UserModel.findOne({ email: normalized });
      if (includePassword) {
        query.select('+password');
      }
      const doc = await query.lean().exec();
      if (!doc) return null;
      return serializeUser(doc, includePassword);
    }

    const store = getMemoryStore();
    for (const user of store.users.values()) {
      if (user.email === normalized) {
        if (includePassword) {
          return { ...user };
        }
        const { password: _pw, ...safeUser } = user;
        return safeUser;
      }
    }
    return null;
  },

  async findById(id: string): Promise<UserRecord | null> {
    if (await useMongo()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await UserModel.findById(id).lean().exec();
      if (!doc) return null;
      return serializeUser(doc, false);
    }

    const store = getMemoryStore();
    const user = store.users.get(id);
    if (!user) return null;
    const { password: _pw, ...safeUser } = user;
    return safeUser;
  },

  async create(input: { name: string; email: string; passwordHash: string }): Promise<UserRecord> {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (await useMongo()) {
      const doc = await UserModel.create({
        name: input.name.trim(),
        email: normalizedEmail,
        password: input.passwordHash,
      });
      return serializeUser(doc.toObject(), false);
    }

    const store = getMemoryStore();
    for (const existing of store.users.values()) {
      if (existing.email === normalizedEmail) {
        throw new ApiError(409, 'Email is already registered');
      }
    }
    const now = new Date().toISOString();
    const id = generateObjectId();
    const created: UserRecord & { password: string } = {
      id,
      name: input.name.trim(),
      email: normalizedEmail,
      password: input.passwordHash,
      createdAt: now,
      updatedAt: now,
    };
    store.users.set(id, created);
    const { password: _pw, ...safeUser } = created;
    return safeUser;
  },
};

export const ProjectRepository = {
  async listByUser(userId: string): Promise<ProjectRecord[]> {
    if (await useMongo()) {
      const docs = await ProjectModel.find({ userId })
        .sort({ createdAt: -1 })
        .lean()
        .exec();

      const stats = await ReviewModel.aggregate<{
        _id: mongoose.Types.ObjectId;
        count: number;
        avgScore: number;
      }>([
        { $match: { userId: new mongoose.Types.ObjectId(userId) } },
        {
          $group: {
            _id: '$projectId',
            count: { $sum: 1 },
            avgScore: { $avg: '$score' },
          },
        },
      ]);

      const statsMap = new Map(
        stats.map((s) => [String(s._id), { count: s.count, avgScore: Math.round(s.avgScore) }])
      );

      return docs.map((doc) => {
        const base = serializeProject(doc);
        const stat = statsMap.get(base.id);
        return {
          ...base,
          reviewCount: stat?.count ?? 0,
          averageScore: stat ? stat.avgScore : null,
        };
      });
    }

    const store = getMemoryStore();
    const userReviews = Array.from(store.reviews.values()).filter((r) => r.userId === userId);
    const projects = Array.from(store.projects.values())
      .filter((p) => p.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return projects.map((project) => {
      const pReviews = userReviews.filter((r) => r.projectId === project.id);
      const avg =
        pReviews.length > 0
          ? Math.round(pReviews.reduce((acc, r) => acc + r.score, 0) / pReviews.length)
          : null;
      return {
        ...project,
        reviewCount: pReviews.length,
        averageScore: avg,
      };
    });
  },

  async findByIdAndUser(projectId: string, userId: string): Promise<ProjectRecord | null> {
    if (await useMongo()) {
      if (!mongoose.Types.ObjectId.isValid(projectId)) return null;
      const doc = await ProjectModel.findOne({ _id: projectId, userId }).lean().exec();
      return doc ? serializeProject(doc) : null;
    }

    const store = getMemoryStore();
    const project = store.projects.get(projectId);
    if (!project || project.userId !== userId) return null;
    return { ...project };
  },

  async create(input: {
    userId: string;
    name: string;
    description: string;
    defaultLanguage: SupportedLanguage;
  }): Promise<ProjectRecord> {
    if (await useMongo()) {
      const doc = await ProjectModel.create({
        userId: input.userId,
        name: input.name,
        description: input.description,
        defaultLanguage: input.defaultLanguage,
      });
      return {
        ...serializeProject(doc.toObject()),
        reviewCount: 0,
        averageScore: null,
      };
    }

    const store = getMemoryStore();
    const now = new Date().toISOString();
    const id = generateObjectId();
    const created: ProjectRecord = {
      id,
      userId: input.userId,
      name: input.name,
      description: input.description,
      defaultLanguage: input.defaultLanguage,
      createdAt: now,
      updatedAt: now,
    };
    store.projects.set(id, created);
    return { ...created, reviewCount: 0, averageScore: null };
  },

  async updateByIdAndUser(
    projectId: string,
    userId: string,
    updates: {
      name?: string;
      description?: string;
      defaultLanguage?: SupportedLanguage;
    }
  ): Promise<ProjectRecord | null> {
    if (await useMongo()) {
      if (!mongoose.Types.ObjectId.isValid(projectId)) return null;
      const updateDoc: Record<string, unknown> = {};
      if (updates.name !== undefined) updateDoc.name = updates.name;
      if (updates.description !== undefined) updateDoc.description = updates.description;
      if (updates.defaultLanguage !== undefined) updateDoc.defaultLanguage = updates.defaultLanguage;

      const doc = await ProjectModel.findOneAndUpdate(
        { _id: projectId, userId },
        { $set: updateDoc },
        { new: true }
      )
        .lean()
        .exec();
      return doc ? serializeProject(doc) : null;
    }

    const store = getMemoryStore();
    const existing = store.projects.get(projectId);
    if (!existing || existing.userId !== userId) return null;
    const updated: ProjectRecord = {
      ...existing,
      name: updates.name ?? existing.name,
      description: updates.description ?? existing.description,
      defaultLanguage: updates.defaultLanguage ?? existing.defaultLanguage,
      updatedAt: new Date().toISOString(),
    };
    store.projects.set(projectId, updated);
    return { ...updated };
  },

  async deleteWithReviews(projectId: string, userId: string): Promise<boolean> {
    if (await useMongo()) {
      if (!mongoose.Types.ObjectId.isValid(projectId)) return false;
      const deleted = await ProjectModel.findOneAndDelete({ _id: projectId, userId }).exec();
      if (!deleted) return false;
      await ReviewModel.deleteMany({ projectId, userId }).exec();
      return true;
    }

    const store = getMemoryStore();
    const existing = store.projects.get(projectId);
    if (!existing || existing.userId !== userId) return false;
    store.projects.delete(projectId);
    for (const [reviewId, review] of store.reviews.entries()) {
      if (review.projectId === projectId && review.userId === userId) {
        store.reviews.delete(reviewId);
      }
    }
    return true;
  },

  async countByUser(userId: string): Promise<number> {
    if (await useMongo()) {
      return ProjectModel.countDocuments({ userId }).exec();
    }
    const store = getMemoryStore();
    let count = 0;
    for (const project of store.projects.values()) {
      if (project.userId === userId) count++;
    }
    return count;
  },
};

export const ReviewRepository = {
  async create(input: Omit<ReviewRecord, 'id' | 'createdAt' | 'projectName'> & {
    projectName?: string;
    createdAt?: string;
  }): Promise<ReviewRecord> {
    if (await useMongo()) {
      const doc = await ReviewModel.create({
        userId: input.userId,
        projectId: input.projectId,
        language: input.language,
        originalCode: input.originalCode,
        score: input.score,
        explanation: input.explanation,
        readabilityIssues: input.readabilityIssues,
        performanceSuggestions: input.performanceSuggestions,
        bestPractices: input.bestPractices,
        optimizedCode: input.optimizedCode,
        model: input.model,
      });
      return serializeReview(doc.toObject(), input.projectName);
    }

    const store = getMemoryStore();
    const id = generateObjectId();
    const created: ReviewRecord = {
      id,
      userId: input.userId,
      projectId: input.projectId,
      projectName: input.projectName,
      language: input.language,
      originalCode: input.originalCode,
      score: input.score,
      explanation: input.explanation,
      readabilityIssues: [...input.readabilityIssues],
      performanceSuggestions: [...input.performanceSuggestions],
      bestPractices: [...input.bestPractices],
      optimizedCode: input.optimizedCode,
      model: input.model,
      createdAt: input.createdAt ?? new Date().toISOString(),
    };
    store.reviews.set(id, created);
    return { ...created };
  },

  async listByUser(params: {
    userId: string;
    projectId?: string;
    page: number;
    limit: number;
  }): Promise<{ reviews: ReviewRecord[]; total: number; page: number; totalPages: number }> {
    const { userId, projectId, page, limit } = params;

    if (await useMongo()) {
      const filter: Record<string, unknown> = { userId };
      if (projectId) {
        if (!mongoose.Types.ObjectId.isValid(projectId)) {
          return { reviews: [], total: 0, page, totalPages: 1 };
        }
        filter.projectId = projectId;
      }

      const [total, docs, projects] = await Promise.all([
        ReviewModel.countDocuments(filter).exec(),
        ReviewModel.find(filter)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean()
          .exec(),
        ProjectModel.find({ userId }).select('_id name').lean().exec(),
      ]);

      const projectNameMap = new Map(projects.map((p) => [String(p._id), p.name]));
      const reviews = docs.map((d) =>
        serializeReview(d, projectNameMap.get(String(d.projectId)) ?? 'Untitled Project')
      );
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return { reviews, total, page, totalPages };
    }

    const store = getMemoryStore();
    const filtered = Array.from(store.reviews.values())
      .filter((r) => r.userId === userId && (!projectId || r.projectId === projectId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;
    const slice = filtered.slice(offset, offset + limit).map((r) => ({
      ...r,
      projectName: store.projects.get(r.projectId)?.name ?? r.projectName ?? 'Untitled Project',
    }));

    return { reviews: slice, total, page, totalPages };
  },

  async findByIdAndUser(reviewId: string, userId: string): Promise<ReviewRecord | null> {
    if (await useMongo()) {
      if (!mongoose.Types.ObjectId.isValid(reviewId)) return null;
      const doc = await ReviewModel.findOne({ _id: reviewId, userId }).lean().exec();
      if (!doc) return null;
      const project = await ProjectModel.findOne({ _id: doc.projectId, userId })
        .select('name')
        .lean()
        .exec();
      return serializeReview(doc, project?.name ?? 'Untitled Project');
    }

    const store = getMemoryStore();
    const review = store.reviews.get(reviewId);
    if (!review || review.userId !== userId) return null;
    return {
      ...review,
      projectName: store.projects.get(review.projectId)?.name ?? review.projectName ?? 'Untitled Project',
    };
  },

  async deleteByIdAndUser(reviewId: string, userId: string): Promise<boolean> {
    if (await useMongo()) {
      if (!mongoose.Types.ObjectId.isValid(reviewId)) return false;
      const deleted = await ReviewModel.findOneAndDelete({ _id: reviewId, userId }).exec();
      return Boolean(deleted);
    }

    const store = getMemoryStore();
    const existing = store.reviews.get(reviewId);
    if (!existing || existing.userId !== userId) return false;
    store.reviews.delete(reviewId);
    return true;
  },

  async getDashboardStats(userId: string): Promise<{
    totalProjects: number;
    totalReviews: number;
    averageScore: number;
    recentReviews: ReviewRecord[];
  }> {
    const totalProjects = await ProjectRepository.countByUser(userId);

    if (await useMongo()) {
      const [aggResult, recentPage] = await Promise.all([
        ReviewModel.aggregate<{ totalReviews: number; avgScore: number }>([
          { $match: { userId: new mongoose.Types.ObjectId(userId) } },
          {
            $group: {
              _id: null,
              totalReviews: { $sum: 1 },
              avgScore: { $avg: '$score' },
            },
          },
        ]),
        ReviewRepository.listByUser({ userId, page: 1, limit: 5 }),
      ]);

      const totalReviews = aggResult[0]?.totalReviews ?? 0;
      const averageScore = totalReviews > 0 ? Math.round(aggResult[0].avgScore) : 0;

      return {
        totalProjects,
        totalReviews,
        averageScore,
        recentReviews: recentPage.reviews,
      };
    }

    const store = getMemoryStore();
    const userReviews = Array.from(store.reviews.values())
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const totalReviews = userReviews.length;
    const averageScore =
      totalReviews > 0
        ? Math.round(userReviews.reduce((acc, r) => acc + r.score, 0) / totalReviews)
        : 0;

    const recentReviews = userReviews.slice(0, 5).map((r) => ({
      ...r,
      projectName: store.projects.get(r.projectId)?.name ?? r.projectName ?? 'Untitled Project',
    }));

    return {
      totalProjects,
      totalReviews,
      averageScore,
      recentReviews,
    };
  },
};
