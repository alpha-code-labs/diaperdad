/**
 * Extracts field-level validation errors from an Axios error response.
 *
 * The backend returns validation failures as:
 * { message: "Validation failed", errors: [{ field: "title", message: "Title is required" }] }
 *
 * This utility maps those into a Record<string, string> for use with
 * fieldErrors state in forms, so each field can show its own error inline.
 */

export interface ParsedValidationResult {
  fieldErrors: Record<string, string>;
  message: string | null;
}

export function extractValidationErrors(
  err: unknown,
  fallbackMessage = 'Something went wrong. Please try again.',
): ParsedValidationResult {
  if (err && typeof err === 'object' && 'response' in err) {
    const axiosErr = err as {
      response?: {
        data?: {
          message?: string;
          errors?: { field: string; message: string }[];
        };
      };
    };
    const data = axiosErr.response?.data;

    if (data?.errors?.length) {
      const fieldErrors: Record<string, string> = {};
      for (const e of data.errors) {
        if (e.field) {
          fieldErrors[e.field] = e.message;
        }
      }

      if (Object.keys(fieldErrors).length > 0) {
        return { fieldErrors, message: 'Please fix the highlighted fields.' };
      }

      // Fields couldn't be mapped — join as general message
      return {
        fieldErrors: {},
        message: data.errors.map((e) => e.message).join('. '),
      };
    }

    // Non-validation error with a useful message
    if (data?.message && data.message !== 'Validation failed') {
      return { fieldErrors: {}, message: data.message };
    }

    return { fieldErrors: {}, message: fallbackMessage };
  }

  if (err instanceof Error && err.message && !err.message.startsWith('Request failed')) {
    return { fieldErrors: {}, message: err.message };
  }

  return { fieldErrors: {}, message: fallbackMessage };
}
