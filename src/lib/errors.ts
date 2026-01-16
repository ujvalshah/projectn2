import { ZodError } from 'zod';

/**
 * Standardized result type for all Server Actions.
 * DO NOT create alternative return types ({ ok: true }, { status: 'success' }, etc.)
 */
export type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string };

/**
 * Wrapper function for Server Actions with consistent error handling.
 * All Server Actions MUST use this wrapper.
 */
export async function withErrorHandling<T>(
  handler: () => Promise<T>
): Promise<ActionResult<T>> {
  try {
    const data = await handler();
    return { success: true, data };
  } catch (error) {
    // Log error in development
    if (process.env.NODE_ENV === 'development') {
      console.error('[Server Action Error]:', error);
    }

    // TODO: Log to Sentry in production
    // if (process.env.NODE_ENV === 'production') {
    //   Sentry.captureException(error);
    // }

    // Return user-friendly error messages
    if (error instanceof ZodError) {
      // Zod v4 uses error.issues instead of error.errors
      const issues = error.issues || [];
      const firstIssue = issues[0];
      return {
        success: false,
        error: firstIssue?.message || 'Invalid input data',
      };
    }

    if (error instanceof DatabaseError) {
      return { success: false, error: 'Database error. Please try again.' };
    }

    if (error instanceof AuthError) {
      return { success: false, error: error.message };
    }

    if (error instanceof NotFoundError) {
      return { success: false, error: error.message };
    }

    if (error instanceof ForbiddenError) {
      return { success: false, error: error.message };
    }

    if (error instanceof RateLimitError) {
      return { success: false, error: error.message };
    }

    // Generic error
    if (error instanceof Error) {
      return {
        success: false,
        error: process.env.NODE_ENV === 'development'
          ? error.message
          : 'An unexpected error occurred',
      };
    }

    return { success: false, error: 'An unexpected error occurred' };
  }
}

// ============================================================================
// CUSTOM ERROR CLASSES
// ============================================================================

export class DatabaseError extends Error {
  constructor(message = 'Database operation failed') {
    super(message);
    this.name = 'DatabaseError';
  }
}

export class AuthError extends Error {
  constructor(message = 'Authentication required') {
    super(message);
    this.name = 'AuthError';
  }
}

export class NotFoundError extends Error {
  constructor(resource = 'Resource') {
    super(`${resource} not found`);
    this.name = 'NotFoundError';
  }
}

export class ForbiddenError extends Error {
  constructor(message = 'You do not have permission to perform this action') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

export class RateLimitError extends Error {
  constructor(message = 'Too many requests. Please try again later.') {
    super(message);
    this.name = 'RateLimitError';
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Assert that a value is not null/undefined, throw NotFoundError if it is.
 */
export function assertFound<T>(
  value: T | null | undefined,
  resource = 'Resource'
): asserts value is T {
  if (value === null || value === undefined) {
    throw new NotFoundError(resource);
  }
}

/**
 * Assert that the user is authenticated.
 */
export function assertAuthenticated(
  userId: string | null | undefined
): asserts userId is string {
  if (!userId) {
    throw new AuthError('You must be logged in to perform this action');
  }
}

/**
 * Assert that the user has permission to access a resource.
 */
export function assertOwnership(
  resourceOwnerId: string,
  currentUserId: string,
  resource = 'resource'
): void {
  if (resourceOwnerId !== currentUserId) {
    throw new ForbiddenError(`You do not have permission to modify this ${resource}`);
  }
}
