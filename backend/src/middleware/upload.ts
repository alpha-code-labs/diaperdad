import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';

// ---------------------------------------------------------------------------
// Shared config
// ---------------------------------------------------------------------------

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG, WebP, and GIF images are allowed'));
  }
};

function makeFilename(_req: Express.Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) {
  const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  const ext = path.extname(file.originalname);
  cb(null, `${uniqueSuffix}${ext}`);
}

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// ---------------------------------------------------------------------------
// Forum image uploads → uploads/forums/
// ---------------------------------------------------------------------------

const FORUMS_UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'forums');
ensureDir(FORUMS_UPLOAD_DIR);

const forumStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, FORUMS_UPLOAD_DIR),
  filename: makeFilename,
});

const forumUpload = multer({
  storage: forumStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const uploadForumImage = forumUpload.single('image');

// ---------------------------------------------------------------------------
// Article cover image uploads → uploads/articles/
// ---------------------------------------------------------------------------

const ARTICLES_UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'articles');
ensureDir(ARTICLES_UPLOAD_DIR);

const articleStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, ARTICLES_UPLOAD_DIR),
  filename: makeFilename,
});

const articleUpload = multer({
  storage: articleStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const uploadArticleImage = articleUpload.single('coverImage');

// ---------------------------------------------------------------------------
// Group image uploads → uploads/groups/
// ---------------------------------------------------------------------------

const GROUPS_UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'groups');
ensureDir(GROUPS_UPLOAD_DIR);

const groupStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, GROUPS_UPLOAD_DIR),
  filename: makeFilename,
});

const groupUpload = multer({
  storage: groupStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const uploadGroupImage = groupUpload.single('image');

// ---------------------------------------------------------------------------
// Event image uploads → uploads/events/
// ---------------------------------------------------------------------------

const EVENTS_UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'events');
ensureDir(EVENTS_UPLOAD_DIR);

const eventStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, EVENTS_UPLOAD_DIR),
  filename: makeFilename,
});

const eventUpload = multer({
  storage: eventStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const uploadEventImage = eventUpload.single('image');

// ---------------------------------------------------------------------------
// Review image uploads → uploads/reviews/
// ---------------------------------------------------------------------------

const REVIEWS_UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'reviews');
ensureDir(REVIEWS_UPLOAD_DIR);

const reviewStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, REVIEWS_UPLOAD_DIR),
  filename: makeFilename,
});

const reviewUpload = multer({
  storage: reviewStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const uploadReviewImage = reviewUpload.single('image');

// ---------------------------------------------------------------------------
// Avatar image uploads → uploads/avatars/
// ---------------------------------------------------------------------------

const AVATARS_UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'avatars');
ensureDir(AVATARS_UPLOAD_DIR);

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, AVATARS_UPLOAD_DIR),
  filename: makeFilename,
});

const avatarUpload = multer({
  storage: avatarStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const uploadAvatarImage = avatarUpload.single('avatar');
