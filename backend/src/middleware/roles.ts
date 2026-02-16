// =============================================================================
// Role-Based Access Control (RBAC) Middleware
// =============================================================================

import { Request, Response, NextFunction } from 'express';

/**
 * Returns middleware that checks whether the authenticated user's role
 * is included in the list of allowed roles.
 *
 * Must be used AFTER the `authenticate` middleware so that `req.user`
 * is populated.
 *
 * @example
 *   router.delete('/posts/:id', authenticate, authorize('ADMIN', 'MODERATOR'), deletePost);
 */
export function authorize(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        message: 'Forbidden: you do not have permission to perform this action',
      });
      return;
    }

    next();
  };
}
