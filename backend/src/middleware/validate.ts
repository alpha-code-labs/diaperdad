// =============================================================================
// Request Validation Middleware (express-validator)
// =============================================================================

import { Request, Response, NextFunction } from 'express';
import { validationResult, ValidationChain } from 'express-validator';

// ---------------------------------------------------------------------------
// Internal helper – checks validationResult and returns 400 on failure
// ---------------------------------------------------------------------------

function checkValidation(req: Request, res: Response, next: NextFunction): void {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(400).json({
      message: 'Validation failed',
      errors: errors.array().map((err) => ({
        field: (err as any).path ?? (err as any).param,
        message: err.msg,
      })),
    });
    return;
  }

  next();
}

// ---------------------------------------------------------------------------
// validate  (overloaded)
//
//   Pattern A  – standalone middleware placed at the end of the chain array:
//     [body('email').isEmail(), validate]
//
//   Pattern B  – wrapper that accepts validation chains and returns middleware:
//     validate([body('email').isEmail()])
// ---------------------------------------------------------------------------

type ValidationMiddleware = (req: Request, res: Response, next: NextFunction) => Promise<void>;

export function validate(validations: ValidationChain[]): ValidationMiddleware;
export function validate(req: Request, res: Response, next: NextFunction): void;
export function validate(
  reqOrValidations: Request | ValidationChain[],
  res?: Response,
  next?: NextFunction,
): void | ValidationMiddleware {
  // Pattern A: called as middleware (req, res, next)
  if (res !== undefined && next !== undefined) {
    checkValidation(reqOrValidations as Request, res, next);
    return;
  }

  // Pattern B: called with an array of ValidationChain
  const validations = reqOrValidations as ValidationChain[];

  const middleware: ValidationMiddleware = async (
    req: Request,
    innerRes: Response,
    innerNext: NextFunction,
  ): Promise<void> => {
    await Promise.all(validations.map((v) => v.run(req)));
    checkValidation(req, innerRes, innerNext);
  };

  return middleware;
}
