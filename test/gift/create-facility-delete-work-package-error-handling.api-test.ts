import nock from 'nock';
import { Writable } from 'node:stream';
import { HttpStatus } from '@nestjs/common';
import { GIFT_EXAMPLES } from '@ukef/constants/examples/gift.examples.constant';
import { Api } from '@ukef-test/support/api';
import { ENVIRONMENT_VARIABLES } from '@ukef-test/support/environment-variables';
import { MockGiftResponse } from '@ukef-test/support/interfaces/mock-gift-response.interface';

import {
  accrualScheduleIndexedRateUrl,
  apimFacilityWithoutQueueUrl,
  apimMdmObligationSubtypesUrl,
  approveStatusUrl,
  businessCalendarsConventionUrl,
  businessCalendarUrl,
  counterpartyRolesUrl,
  counterpartyUrl,
  currencyUrl,
  facilityCreationUrl,
  feeTypeUrl,
  fixedFeeUrl,
  mockResponses,
  obligationUrl,
  productTypeUrl,
  repaymentProfileUrl,
  riskDetailsUrl,
  workPackageUrl,
} from './test-helpers';

const { APIM_MDM_KEY, APIM_MDM_URL, APIM_MDM_VALUE, GIFT_API_URL } = ENVIRONMENT_VARIABLES;

/**
 * Setup mocks for all endpoints.
 * @param {MockGiftResponse} Mock "approve status" response
 */
const setupMocks = (deleteWorkPackageResponse: MockGiftResponse) => {
  nock(GIFT_API_URL).persist().get(productTypeUrl()).reply(HttpStatus.OK, mockResponses.productType);

  nock(GIFT_API_URL).persist().get(currencyUrl).reply(HttpStatus.OK, mockResponses.currencies);

  nock(GIFT_API_URL).persist().get(feeTypeUrl).reply(HttpStatus.OK, mockResponses.feeTypes);

  nock(GIFT_API_URL).persist().get(counterpartyRolesUrl).reply(HttpStatus.OK, mockResponses.counterpartyRoles);

  nock(APIM_MDM_URL)
    .persist()
    .get(apimMdmObligationSubtypesUrl)
    .matchHeader(APIM_MDM_KEY, APIM_MDM_VALUE)
    .reply(HttpStatus.OK, mockResponses.obligationSubtypes);

  nock(GIFT_API_URL).post(facilityCreationUrl).reply(HttpStatus.CREATED, mockResponses.facility);

  nock(GIFT_API_URL).persist().post(accrualScheduleIndexedRateUrl).reply(HttpStatus.CREATED, mockResponses.accrualSchedule);

  nock(GIFT_API_URL).persist().post(businessCalendarUrl).reply(HttpStatus.CREATED, mockResponses.businessCalendar);

  nock(GIFT_API_URL).persist().post(businessCalendarsConventionUrl).reply(HttpStatus.CREATED, mockResponses.businessCalendarsConvention);

  nock(GIFT_API_URL).persist().post(counterpartyUrl).reply(HttpStatus.CREATED, mockResponses.counterparty);

  nock(GIFT_API_URL).persist().post(fixedFeeUrl).reply(HttpStatus.CREATED, mockResponses.fixedFee);

  nock(GIFT_API_URL).persist().post(obligationUrl).reply(HttpStatus.CREATED, mockResponses.obligation);

  nock(GIFT_API_URL).persist().post(repaymentProfileUrl).reply(HttpStatus.CREATED, mockResponses.repaymentProfile);

  nock(GIFT_API_URL).persist().post(riskDetailsUrl).reply(HttpStatus.CREATED, mockResponses.riskDetails);

  /**
   * Make the "approve status" endpoint error,
   * so that the "delete work package" endpoint will be called.
   */
  nock(GIFT_API_URL).persist().post(approveStatusUrl).reply(HttpStatus.BAD_REQUEST, mockResponses.approveStatus);

  nock(GIFT_API_URL).persist().delete(workPackageUrl).reply(deleteWorkPackageResponse.statusCode, deleteWorkPackageResponse);
};

describe('POST /gift/facility - approve status error handling', () => {
  let api: Api;
  let logContent = '';
  let originalRedactLogs: string | undefined;
  let originalStream: typeof global.logTestStream;
  const stream = new Writable({
    write(chunk, _encoding, callback) {
      logContent += chunk.toString();
      callback();
    },
  });

  beforeAll(async () => {
    originalRedactLogs = process.env.REDACT_LOGS;
    originalStream = global.logTestStream;
    process.env.REDACT_LOGS = 'true';
    global.logTestStream = stream;
    api = await Api.create();
  });

  afterAll(async () => {
    await api.destroy();
    process.env.REDACT_LOGS = originalRedactLogs;
    global.logTestStream = originalStream;
  });

  beforeEach(() => {
    logContent = '';
  });

  afterEach(() => {
    nock.abortPendingRequests();
    nock.cleanAll();
  });

  describe(`when a ${HttpStatus.BAD_REQUEST} response is returned by the GIFT delete work package endpoint`, () => {
    it(`should return a ${HttpStatus.BAD_REQUEST} response`, async () => {
      // Arrange
      setupMocks(mockResponses.badRequest);

      // Act
      const { status, body } = await api.post(apimFacilityWithoutQueueUrl, GIFT_EXAMPLES.FACILITY_CREATION_PAYLOAD);

      // Assert
      expect(status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);

      expect(body).toStrictEqual(mockResponses.internalServerError);
    });
  });

  describe(`when a ${HttpStatus.UNAUTHORIZED} response is returned by the GIFT delete work package endpoint`, () => {
    it(`should return a ${HttpStatus.INTERNAL_SERVER_ERROR} response`, async () => {
      // Arrange
      setupMocks(mockResponses.unauthorized);

      // Act
      const { status, body } = await api.post(apimFacilityWithoutQueueUrl, GIFT_EXAMPLES.FACILITY_CREATION_PAYLOAD);

      // Assert
      expect(status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);

      expect(body).toStrictEqual(mockResponses.internalServerError);
    });
  });

  describe(`when a ${HttpStatus.FORBIDDEN} response is returned by the GIFT delete work package endpoint`, () => {
    it(`should return a ${HttpStatus.INTERNAL_SERVER_ERROR} response`, async () => {
      // Arrange
      setupMocks(mockResponses.forbidden);

      // Act
      const { status, body } = await api.post(apimFacilityWithoutQueueUrl, GIFT_EXAMPLES.FACILITY_CREATION_PAYLOAD);

      // Assert
      expect(status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);

      expect(body).toStrictEqual(mockResponses.internalServerError);
    });
  });

  describe(`when a ${HttpStatus.INTERNAL_SERVER_ERROR} status is returned by the GIFT delete work package endpoint`, () => {
    it(`should return a ${HttpStatus.INTERNAL_SERVER_ERROR} response`, async () => {
      // Arrange
      setupMocks(mockResponses.internalServerError);

      // Act
      const { status, body } = await api.post(apimFacilityWithoutQueueUrl, GIFT_EXAMPLES.FACILITY_CREATION_PAYLOAD);

      // Assert
      expect(status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);

      expect(body).toStrictEqual(mockResponses.internalServerError);
    });
  });

  describe(`when an unacceptable response is returned by the GIFT delete work package endpoint`, () => {
    it(`should return a ${HttpStatus.INTERNAL_SERVER_ERROR} response`, async () => {
      // Arrange
      setupMocks(mockResponses.iAmATeapot);

      // Act
      const { status, body } = await api.post(apimFacilityWithoutQueueUrl, GIFT_EXAMPLES.FACILITY_CREATION_PAYLOAD);

      // Assert
      expect(status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);

      expect(body).toStrictEqual(mockResponses.internalServerError);
    });
  });

  describe('when deleting the work package fails', () => {
    it('should NOT log the GIFT API key', async () => {
      // Arrange
      setupMocks({ statusCode: HttpStatus.CONFLICT, message: 'Conflict' });

      // Act
      const { status } = await api.post(apimFacilityWithoutQueueUrl, GIFT_EXAMPLES.FACILITY_CREATION_PAYLOAD);

      // Assert
      expect(status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(logContent).toContain(`Error calling DELETE with path ${workPackageUrl}`);
      expect(logContent).toContain(`Request failed with status code ${HttpStatus.CONFLICT}`);
      expect(logContent).not.toContain(ENVIRONMENT_VARIABLES.GIFT_API_KEY);
    });
  });
});
