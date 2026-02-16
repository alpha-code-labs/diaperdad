import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import prisma from '../config/database';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/roles';
import { uploadForumImage } from '../middleware/upload';
import { slugify } from '../utils/helpers';

const router = Router();

/**
 * GET /categories
 * List all forum categories (sorted by sortOrder)
 */
router.get(
  '/',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const categories = await prisma.forumCategory.findMany({
        orderBy: { sortOrder: 'asc' },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          icon: true,
          imageUrl: true,
          _count: { select: { posts: true } },
        },
      });

      res.status(200).json({
        success: true,
        data: categories,
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /categories/:slug
 * Get a single category by slug
 */
router.get(
  '/:slug',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const slug = req.params.slug as string;
      const category = await prisma.forumCategory.findUnique({
        where: { slug },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          icon: true,
          imageUrl: true,
          _count: { select: { posts: true } },
        },
      });

      if (!category) {
        res.status(404).json({
          success: false,
          message: 'Category not found',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: category,
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * POST /categories
 * Create a new forum category (ADMIN only)
 */
router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  uploadForumImage,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, description, icon } = req.body;

      // Validate name
      if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
        res.status(400).json({
          success: false,
          message: 'Name is required and must be 2-100 characters',
        });
        return;
      }

      // Generate unique slug
      let slug = slugify(name.trim());
      const existing = await prisma.forumCategory.findUnique({ where: { slug } });
      if (existing) {
        const suffix = crypto.randomBytes(3).toString('hex');
        slug = `${slug}-${suffix}`;
      }

      // Build imageUrl from uploaded file
      const imageUrl = req.file ? `/uploads/forums/${req.file.filename}` : null;

      // Auto-increment sortOrder
      const maxSort = await prisma.forumCategory.aggregate({ _max: { sortOrder: true } });
      const sortOrder = (maxSort._max.sortOrder ?? 0) + 1;

      const category = await prisma.forumCategory.create({
        data: {
          name: name.trim(),
          slug,
          description: description?.trim() || null,
          icon: icon?.trim() || null,
          imageUrl,
          sortOrder,
        },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          icon: true,
          imageUrl: true,
          sortOrder: true,
          _count: { select: { posts: true } },
        },
      });

      res.status(201).json({
        success: true,
        data: category,
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
