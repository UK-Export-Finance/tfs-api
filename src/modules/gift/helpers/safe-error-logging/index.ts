import axios from 'axios';

/**
 * Safely extracts error information for logging purposes, avoiding sensitive data exposure.
 * @param {unknown} error: The error object to be safely logged
 * @returns An object containing safe error information suitable for logging
 */
export const safeErrorLogging = (error: unknown) => {
  if (!(error instanceof Error)) {
    return {
      type: typeof error,
    };
  }

  return {
    type: error.name,
    message: error.message,
    stack: error.stack,
    ...(axios.isAxiosError(error) && { code: error.code, status: error.status }),
  };
};
