import { HttpStatus } from '@nestjs/common';
import axios from 'axios';
import * as dotenv from 'dotenv';
import { PinoLogger } from 'nestjs-pino';
import { GiftConfig } from '@ukef/config/gift.config';
import { HEADERS } from '@ukef/constants';
import { mockResponse200, mockResponse201, mockResponse204, mockResponse500 } from '@ukef-test/http-response';

import { GIFT_API_ACCEPTABLE_DELETE_STATUSES, GIFT_API_ACCEPTABLE_STATUSES, GiftHttpService } from './gift.http.service';

dotenv.config();

const { CONTENT_TYPE } = HEADERS;

jest.mock('axios');

const mockAxios = jest.createMockFromModule<typeof axios>('axios');

let mockAxiosCreate = jest.fn();
let mockAxiosGet = jest.fn();
let mockAxiosPost = jest.fn();
let mockAxiosDelete = jest.fn();

const logger = new PinoLogger({});

mockAxiosCreate = jest.fn(() => ({
  ...mockAxios,
  get: mockAxiosGet,
  post: mockAxiosPost,
  delete: mockAxiosDelete,
}));

describe('GiftHttpService', () => {
  let service: GiftHttpService;

  beforeEach(() => {
    axios.create = mockAxiosCreate;
    axios.get = mockAxiosGet;
    axios.post = mockAxiosPost;
    axios.delete = mockAxiosDelete;
  });

  afterAll(() => {
    jest.resetAllMocks();
  });

  describe('GIFT_API_ACCEPTABLE_STATUSES', () => {
    it('should return an array of statuses', () => {
      // Act & Assert
      const expected = [HttpStatus.OK, HttpStatus.CREATED, HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN, HttpStatus.UNAUTHORIZED, HttpStatus.NOT_FOUND];

      expect(GIFT_API_ACCEPTABLE_STATUSES).toEqual(expected);
    });
  });

  describe('GIFT_API_ACCEPTABLE_DELETE_STATUSES', () => {
    it('should return an array of statuses', () => {
      // Act & Assert
      const expected = [HttpStatus.NO_CONTENT];

      expect(GIFT_API_ACCEPTABLE_DELETE_STATUSES).toEqual(expected);
    });
  });

  describe('createAxiosInstance', () => {
    it('should create an axios instance', () => {
      // Act
      new GiftHttpService(logger).createAxiosInstance();

      // Assert
      const { baseUrl, apiKeyHeaderName, apiKeyHeaderValue } = GiftConfig();

      expect(mockAxiosCreate).toHaveBeenCalled();

      const expected = expect.objectContaining({
        baseURL: baseUrl,
        headers: {
          [apiKeyHeaderName]: apiKeyHeaderValue,
          [CONTENT_TYPE.KEY]: [CONTENT_TYPE.VALUES.JSON],
        },
      });

      expect(mockAxiosCreate).toHaveBeenCalledWith(expected);
    });
  });

  describe('HTTP error logging', () => {
    it.each([
      ['GET', (giftHttpService: GiftHttpService) => giftHttpService.get({ path: '/test' })],
      ['POST', (giftHttpService: GiftHttpService) => giftHttpService.post({ path: '/test' })],
      ['DELETE', (giftHttpService: GiftHttpService) => giftHttpService.delete({ path: '/test' })],
    ])('logs safe diagnostics without request configuration for a failed %s', async (method, callService) => {
      // Arrange
      const error = Object.assign(new Error('Request failed with status code 409'), {
        name: 'AxiosError',
        code: 'ERR_BAD_REQUEST',
        status: 409,
        config: { headers: { 'x-api-key': 'secret-test-key' } },
      });
      const loggerSpy = jest.spyOn(logger, 'error').mockImplementation();
      const isAxiosErrorSpy = jest.spyOn(axios, 'isAxiosError').mockReturnValue(true);
      const failedRequest = jest.fn().mockRejectedValue(error);

      mockAxiosGet = failedRequest;
      mockAxiosPost = failedRequest;
      mockAxiosDelete = failedRequest;
      service = new GiftHttpService(logger);

      // Act
      await expect(callService(service)).rejects.toMatchObject({ cause: error });

      // Assert
      expect(loggerSpy).toHaveBeenCalledWith(
        {
          err: {
            type: 'AxiosError',
            message: error.message,
            stack: error.stack,
            code: 'ERR_BAD_REQUEST',
            status: 409,
          },
        },
        `Error calling ${method} with path %s`,
        '/test',
      );

      expect(JSON.stringify(loggerSpy.mock.calls)).not.toContain('secret-test-key');

      loggerSpy.mockRestore();
      isAxiosErrorSpy.mockRestore();
    });
  });

  describe('get', () => {
    const mockGetPath = '/mock-get-path';

    beforeEach(() => {
      // Arrange
      axios.create = mockAxiosCreate;

      mockAxiosGet = jest.fn().mockResolvedValue(mockResponse200());

      service = new GiftHttpService(logger);
    });

    it('should call axios.get', async () => {
      // Act
      await service.get({ path: mockGetPath });

      // Assert
      expect(mockAxiosGet).toHaveBeenCalledTimes(1);

      expect(mockAxiosGet).toHaveBeenCalledWith(mockGetPath);
    });

    it('should return the result of axios.get', async () => {
      // Act
      const response = await service.get({ path: mockGetPath });

      // Assert
      expect(response).toEqual(mockResponse200());
    });

    describe('when the axios call fails', () => {
      const mockError = mockResponse500();

      beforeEach(() => {
        // Arrange
        mockAxiosGet = jest.fn().mockRejectedValueOnce(mockError);

        service = new GiftHttpService(logger);
      });

      it('should throw an error', async () => {
        // Act
        const serviceCall = service.get({ path: mockGetPath });

        // Assert
        const expected = new Error(`Error calling GET with path ${mockGetPath}`, { cause: mockError });

        await expect(serviceCall).rejects.toThrow(expected);
      });
    });
  });

  describe('post', () => {
    const mockPostPath = '/mock-post-path';

    const mockPayload = { mock: true };

    beforeEach(() => {
      // Arrange
      axios.create = mockAxiosCreate;

      mockAxiosPost = jest.fn().mockResolvedValue(mockResponse201());

      service = new GiftHttpService(logger);
    });

    it('should call axios.post', async () => {
      // Act
      await service.post({ path: mockPostPath, payload: mockPayload });

      // Assert
      expect(mockAxiosPost).toHaveBeenCalledTimes(1);

      expect(mockAxiosPost).toHaveBeenCalledWith(mockPostPath, mockPayload);
    });

    it('should return the result of axios.post', async () => {
      // Act
      const response = await service.post({ path: mockPostPath, payload: mockPayload });

      // Assert
      expect(response).toEqual(mockResponse201());
    });

    describe('when the axios call fails', () => {
      const mockError = mockResponse500();

      beforeEach(() => {
        // Arrange
        mockAxiosPost = jest.fn().mockRejectedValueOnce(mockError);

        service = new GiftHttpService(logger);
      });

      it('should throw an error', async () => {
        // Act
        const serviceCall = service.post({ path: mockPostPath, payload: mockPayload });

        // Assert
        const expected = new Error(`Error calling POST with path ${mockPostPath}`, { cause: mockError });

        await expect(serviceCall).rejects.toThrow(expected);
      });
    });
  });

  describe('delete', () => {
    const mockDeletePath = '/mock-delete-path';

    beforeEach(() => {
      // Arrange
      axios.create = mockAxiosCreate;

      mockAxiosDelete = jest.fn().mockResolvedValue(mockResponse204());

      service = new GiftHttpService(logger);
    });

    it('should call axios.delete', async () => {
      // Act
      await service.delete({ path: mockDeletePath });

      // Assert
      expect(mockAxiosDelete).toHaveBeenCalledTimes(1);

      expect(mockAxiosDelete).toHaveBeenCalledWith(mockDeletePath);
    });

    it('should return the result of axios.delete', async () => {
      // Act
      const response = await service.delete({ path: mockDeletePath });

      // Assert
      expect(response).toEqual(mockResponse204());
    });

    describe('when the axios call fails', () => {
      const mockError = mockResponse500();

      beforeEach(() => {
        // Arrange
        mockAxiosDelete = jest.fn().mockRejectedValueOnce(mockError);

        service = new GiftHttpService(logger);
      });

      it('should throw an error', async () => {
        // Act
        const serviceCall = service.delete({ path: mockDeletePath });

        // Assert
        const expected = new Error(`Error calling DELETE with path ${mockDeletePath}`, { cause: mockError });

        await expect(serviceCall).rejects.toThrow(expected);
      });
    });
  });
});
