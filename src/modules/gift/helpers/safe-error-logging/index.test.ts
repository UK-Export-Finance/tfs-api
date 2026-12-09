import { HttpStatus } from '@nestjs/common';
import { AxiosError, AxiosHeaders } from 'axios';

import { safeErrorLogging } from '.';

describe('modules/gift/helpers/safe-error-logging', () => {
  it('should return error details without additional properties', () => {
    // Arrange
    const error = Object.assign(new Error('Something went wrong'), { secret: 'secret-test-value' });

    // Act
    const result = safeErrorLogging(error);

    // Assert
    const expected = {
      type: 'Error',
      message: error.message,
      stack: error.stack,
    };

    expect(result).toStrictEqual(expected);
  });

  it('should return Axios diagnostics without request configuration or response data', () => {
    // Arrange
    const headers = new AxiosHeaders({ 'x-api-key': 'secret-test-key' });
    const config = { headers };
    const error = new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, undefined, {
      status: HttpStatus.CONFLICT,
      statusText: 'Conflict',
      data: { secret: 'secret-response-value' },
      headers: {},
      config,
    });

    // Act
    const result = safeErrorLogging(error);

    // Assert
    const expected = {
      type: 'AxiosError',
      message: error.message,
      stack: error.stack,
      code: 'ERR_BAD_REQUEST',
      status: HttpStatus.CONFLICT,
    };

    expect(result).toStrictEqual(expected);
  });

  it.each([
    [{ headers: { 'x-api-key': 'secret-test-key' } }, 'object'],
    ['secret-test-value', 'string'],
    [null, 'object'],
    [undefined, 'undefined'],
  ])('should return only the type for a non-Error value', (error, type) => {
    // Act
    const result = safeErrorLogging(error);

    // Assert
    const expected = { type };

    expect(result).toStrictEqual(expected);
  });
});
