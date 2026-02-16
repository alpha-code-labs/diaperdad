// =============================================================================
// Article Routes
// =============================================================================

import { Router, Request, Response, NextFunction } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/roles';
import { uploadArticleImage } from '../middleware/upload';
import prisma from '../config/database';
import * as articleService from '../services/articleService';
import * as commentService from '../services/commentService';

const router = Router();

// ---------------------------------------------------------------------------
// GET /articles
// List articles with optional filters and pagination
// ---------------------------------------------------------------------------

router.get(
  '/',
  validate([
    query('category')
      .optional()
      .isString()
      .withMessage('Category must be a string')
      .trim(),
    query('search')
      .optional()
      .isString()
      .withMessage('Search must be a string')
      .trim(),
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer')
      .toInt(),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100')
      .toInt(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { category, search, page, limit } = req.query;

      const result = await articleService.getArticles({
        categorySlug: category as string | undefined,
        search: search as string | undefined,
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /articles/categories
// List all article categories (public, for filters and form dropdowns)
// ---------------------------------------------------------------------------

router.get(
  '/categories',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const categories = await prisma.articleCategory.findMany({
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          slug: true,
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

// ---------------------------------------------------------------------------
// GET /articles/:id
// Get a single article by UUID or slug
// ---------------------------------------------------------------------------

router.get(
  '/:id',
  validate([
    param('id')
      .notEmpty()
      .withMessage('Article ID or slug is required')
      .trim(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;
      const article = await articleService.getArticleById(id);

      res.status(200).json({
        success: true,
        data: { article },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// POST /articles
// Create a new article (ADMIN only, supports multipart for cover image upload)
// ---------------------------------------------------------------------------

router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  uploadArticleImage,
  validate([
    body('title')
      .notEmpty()
      .withMessage('Title is required')
      .isLength({ min: 3, max: 200 })
      .withMessage('Title must be between 3 and 200 characters')
      .trim(),
    body('body')
      .notEmpty()
      .withMessage('Body is required')
      .isLength({ min: 10 })
      .withMessage('Body must be at least 10 characters long'),
    body('excerpt')
      .notEmpty()
      .withMessage('Excerpt is required')
      .isLength({ max: 500 })
      .withMessage('Excerpt must be at most 500 characters')
      .trim(),
    body('categoryId')
      .notEmpty()
      .withMessage('Category ID is required')
      .isUUID()
      .withMessage('Category ID must be a valid UUID'),
    body('tags')
      .optional(),
    body('coverImageUrl')
      .optional()
      .isString(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { title, body: articleBody, excerpt, categoryId, coverImageUrl } = req.body;

      // Handle tags from FormData (comma-separated string) or JSON (array)
      let tags: string[] = [];
      if (req.body.tags) {
        if (Array.isArray(req.body.tags)) {
          tags = req.body.tags;
        } else if (typeof req.body.tags === 'string') {
          tags = req.body.tags.split(',').map((t: string) => t.trim()).filter(Boolean);
        }
      }

      // Determine cover image URL: uploaded file takes priority, then body field
      let resolvedCoverImageUrl: string | undefined = coverImageUrl;
      if (req.file) {
        resolvedCoverImageUrl = `/uploads/articles/${req.file.filename}`;
      }

      const article = await articleService.createArticle({
        title,
        body: articleBody,
        excerpt,
        categoryId,
        tags,
        coverImageUrl: resolvedCoverImageUrl,
        authorId: req.user!.id,
      });

      res.status(201).json({
        success: true,
        data: { article },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// PUT /articles/:id
// Update an existing article (ADMIN / AUTHOR only)
// ---------------------------------------------------------------------------

router.put(
  '/:id',
  authenticate,
  authorize('ADMIN', 'AUTHOR'),
  validate([
    param('id')
      .notEmpty()
      .withMessage('Article ID is required')
      .trim(),
    body('title')
      .optional()
      .isLength({ min: 3, max: 200 })
      .withMessage('Title must be between 3 and 200 characters')
      .trim(),
    body('body')
      .optional()
      .isLength({ min: 10 })
      .withMessage('Body must be at least 10 characters long'),
    body('excerpt')
      .optional()
      .isLength({ max: 500 })
      .withMessage('Excerpt must be at most 500 characters')
      .trim(),
    body('categoryId')
      .optional()
      .isUUID()
      .withMessage('Category ID must be a valid UUID'),
    body('tags')
      .optional()
      .isArray()
      .withMessage('Tags must be an array'),
    body('tags.*')
      .optional()
      .isString()
      .withMessage('Each tag must be a string')
      .trim(),
    body('coverImageUrl')
      .optional()
      .isURL()
      .withMessage('Cover image must be a valid URL'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;
      const { title, body: articleBody, excerpt, categoryId, tags, coverImageUrl } = req.body;

      const article = await articleService.updateArticle(
        id,
        req.user!.id,
        req.user!.role,
        {
          title,
          body: articleBody,
          excerpt,
          categoryId,
          tags,
          coverImageUrl,
        },
      );

      res.status(200).json({
        success: true,
        data: { article },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /articles/:id/comments
// List comments for a specific article (paginated)
// ---------------------------------------------------------------------------

router.get(
  '/:id/comments',
  validate([
    param('id')
      .notEmpty()
      .withMessage('Article ID is required')
      .trim(),
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer')
      .toInt(),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100')
      .toInt(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id as string;
      const { page, limit } = req.query;

      const result = await articleService.getArticleComments(
        id,
        page ? Number(page) : undefined,
        limit ? Number(limit) : undefined,
      );

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
);

// ---------------------------------------------------------------------------
// POST /articles/:id/comments
// Add a comment to an article (authenticated users)
// ---------------------------------------------------------------------------

router.post(
  '/:id/comments',
  authenticate,
  validate([
    param('id')
      .notEmpty()
      .withMessage('Article ID is required')
      .trim(),
    body('body')
      .notEmpty()
      .withMessage('Comment body is required')
      .isLength({ min: 1, max: 5000 })
      .withMessage('Comment must be between 1 and 5000 characters')
      .trim(),
    body('parentId')
      .optional()
      .isUUID()
      .withMessage('Parent comment ID must be a valid UUID'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const idOrSlug = req.params.id as string;
      const { body: commentBody, parentId } = req.body;

      // Resolve article to ensure it exists and get its UUID
      const article = await articleService.getArticleById(idOrSlug);

      const comment = await commentService.createComment({
        articleId: article.id,
        body: commentBody,
        parentId,
        authorId: req.user!.id,
      });

      res.status(201).json({
        success: true,
        data: { comment },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
