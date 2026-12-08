import nock from 'nock';
import { HttpStatus } from '@nestjs/common';
import { GIFT } from '@ukef/constants';
import { GIFT_EXAMPLES } from '@ukef/constants/examples/gift.examples.constant';
import { MDM_EXAMPLES } from '@ukef/constants/examples/mdm.examples.constant';
import { IncorrectAuthArg, withClientAuthenticationTests } from '@ukef-test/common-tests/client-authentication-api-tests';
import { Api } from '@ukef-test/support/api';
import { ENVIRONMENT_VARIABLES } from '@ukef-test/support/environment-variables';

import {
  accrualScheduleIndexedRateUrl,
  accrualScheduleNonIndexedRateUrl,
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
  payloadAccrualSchedules,
  payloadCounterparties,
  payloadFixedFees,
  payloadObligations,
  payloadRepaymentProfiles,
  productTypeUrl,
  repaymentProfileUrl,
  riskDetailsUrl,
} from './test-helpers';

const { GIFT_API_URL } = ENVIRONMENT_VARIABLES;
const { APIM_MDM_KEY, APIM_MDM_URL, APIM_MDM_VALUE } = ENVIRONMENT_VARIABLES;

const { PRODUCT_TYPE_CODES, PRODUCT_TYPE_NAMES } = GIFT;

const { FACILITY_CREATION_PAYLOAD: initPayload } = GIFT_EXAMPLES;

const setupMocks = (options?: {
  expectedBusinessCalendarPayload?: { centreCode: string; startDate: string | null; exitDate: string | null };
  expectedRepaymentProfilePayloads?: Array<(body: unknown) => boolean>;
}) => {
  nock(GIFT_API_URL).persist().get(productTypeUrl(PRODUCT_TYPE_CODES.BIP)).reply(HttpStatus.OK, mockResponses.productType);
  nock(GIFT_API_URL).persist().get(productTypeUrl(PRODUCT_TYPE_CODES.EXIP)).reply(HttpStatus.OK, mockResponses.productType);
  nock(GIFT_API_URL).persist().get(productTypeUrl(PRODUCT_TYPE_CODES.BSS)).reply(HttpStatus.OK, mockResponses.productType);
  nock(GIFT_API_URL).persist().get(productTypeUrl(PRODUCT_TYPE_CODES.GEF)).reply(HttpStatus.OK, mockResponses.productType);

  nock(GIFT_API_URL).persist().get(currencyUrl).reply(HttpStatus.OK, mockResponses.currencies);

  nock(GIFT_API_URL).persist().get(feeTypeUrl).reply(HttpStatus.OK, mockResponses.feeTypes);

  nock(GIFT_API_URL).persist().get(counterpartyRolesUrl).reply(HttpStatus.OK, mockResponses.counterpartyRoles);

  nock(APIM_MDM_URL)
    .persist()
    .get(apimMdmObligationSubtypesUrl)
    .matchHeader(APIM_MDM_KEY, APIM_MDM_VALUE)
    .reply(HttpStatus.OK, mockResponses.obligationSubtypes);

  nock(GIFT_API_URL).persist().post(facilityCreationUrl).reply(HttpStatus.CREATED, mockResponses.facility);

  nock(GIFT_API_URL).persist().post(accrualScheduleNonIndexedRateUrl).reply(HttpStatus.CREATED, mockResponses.accrualSchedule);

  nock(GIFT_API_URL).persist().post(accrualScheduleIndexedRateUrl).reply(HttpStatus.CREATED, mockResponses.accrualSchedule);

  if (options?.expectedBusinessCalendarPayload) {
    nock(GIFT_API_URL).persist().post(businessCalendarUrl, options.expectedBusinessCalendarPayload).reply(HttpStatus.CREATED, mockResponses.businessCalendar);
  } else {
    nock(GIFT_API_URL).persist().post(businessCalendarUrl).reply(HttpStatus.CREATED, mockResponses.businessCalendar);
  }

  nock(GIFT_API_URL).persist().post(businessCalendarsConventionUrl).reply(HttpStatus.CREATED, mockResponses.businessCalendarsConvention);

  nock(GIFT_API_URL).persist().post(counterpartyUrl).reply(HttpStatus.CREATED, mockResponses.counterparty);

  nock(GIFT_API_URL).persist().post(fixedFeeUrl).reply(HttpStatus.CREATED, mockResponses.fixedFee);

  nock(GIFT_API_URL).persist().post(obligationUrl).reply(HttpStatus.CREATED, mockResponses.obligation);

  const repaymentProfileScopes = options?.expectedRepaymentProfilePayloads?.map((payload) =>
    nock(GIFT_API_URL).post(repaymentProfileUrl, payload).reply(HttpStatus.CREATED, mockResponses.repaymentProfile),
  );

  if (!repaymentProfileScopes) {
    nock(GIFT_API_URL).persist().post(repaymentProfileUrl).reply(HttpStatus.CREATED, mockResponses.repaymentProfile);
  }

  nock(GIFT_API_URL).persist().post(riskDetailsUrl).reply(HttpStatus.CREATED, mockResponses.riskDetails);

  nock(GIFT_API_URL).persist().post(approveStatusUrl).reply(HttpStatus.OK, mockResponses.approveStatus);

  return repaymentProfileScopes;
};

describe('POST /gift/facility', () => {
  let api: Api;

  beforeAll(async () => {
    api = await Api.create();
  });

  afterAll(async () => {
    await api.destroy();
  });

  afterEach(() => {
    nock.abortPendingRequests();
    nock.cleanAll();
  });

  withClientAuthenticationTests({
    givenTheRequestWouldOtherwiseSucceed: () => {},
    makeRequestWithoutAuth: (incorrectAuth?: IncorrectAuthArg) =>
      api.postWithoutAuth(apimFacilityWithoutQueueUrl, GIFT_EXAMPLES.FACILITY_CREATION_PAYLOAD, incorrectAuth?.headerName, incorrectAuth?.headerValue),
  });

  describe(`when the payload is valid and a ${HttpStatus.CREATED} response is returned by all GIFT endpoints`, () => {
    it(`should return a ${HttpStatus.CREATED} response with a facility and all created entities`, async () => {
      // Arrange
      setupMocks();

      // Act
      const { status, body } = await api.post(apimFacilityWithoutQueueUrl, GIFT_EXAMPLES.FACILITY_CREATION_PAYLOAD);

      // Assert
      expect(status).toBe(HttpStatus.CREATED);

      const expected = {
        ...mockResponses.facility.configurationEvent.data,
        accrualSchedules: new Array(payloadAccrualSchedules.length).fill(mockResponses.accrualSchedule.data),
        businessCalendars: [mockResponses.businessCalendar.data],
        businessCalendarsConvention: mockResponses.businessCalendarsConvention.data,
        counterparties: new Array(payloadCounterparties.length).fill(mockResponses.counterparty.data),
        fixedFees: new Array((payloadFixedFees ?? []).length).fill(mockResponses.fixedFee.data),
        obligations: new Array(payloadObligations.length).fill(mockResponses.obligation.data),
        repaymentProfiles: new Array((payloadRepaymentProfiles ?? []).length).fill(mockResponses.repaymentProfile.data),
        riskDetails: mockResponses.riskDetails.data,
        state: mockResponses.approveStatus.state,
      };

      expect(body).toStrictEqual(expected);
    });

    describe(`${PRODUCT_TYPE_CODES.BIP} - ${PRODUCT_TYPE_NAMES.BIP}`, () => {
      it(`should return a ${HttpStatus.CREATED} response`, async () => {
        // Arrange
        setupMocks();

        const mockPayload = {
          ...initPayload,
          overview: {
            ...initPayload.overview,
            productTypeCode: PRODUCT_TYPE_CODES.BIP,
          },
          obligations: [
            {
              ...initPayload.obligations[0],
              subtypeCode: MDM_EXAMPLES.OBLIGATION_SUBTYPES.OST001.code,
            },
          ],
        };

        // Act
        const { status } = await api.post(apimFacilityWithoutQueueUrl, mockPayload);

        // Assert
        expect(status).toBe(HttpStatus.CREATED);
      });
    });

    describe(`${PRODUCT_TYPE_CODES.EXIP} - ${PRODUCT_TYPE_NAMES.EXIP}`, () => {
      it(`should return a ${HttpStatus.CREATED} response`, async () => {
        // Arrange
        setupMocks();

        const mockPayload = {
          ...initPayload,
          overview: {
            ...initPayload.overview,
            productTypeCode: PRODUCT_TYPE_CODES.EXIP,
          },
          obligations: [
            {
              ...initPayload.obligations[0],
              subtypeCode: MDM_EXAMPLES.OBLIGATION_SUBTYPES.OST009.code,
            },
          ],
        };

        // Act
        const { status } = await api.post(apimFacilityWithoutQueueUrl, mockPayload);

        // Assert
        expect(status).toBe(HttpStatus.CREATED);
      });
    });

    describe(`${PRODUCT_TYPE_CODES.BSS} - ${PRODUCT_TYPE_NAMES.BSS}`, () => {
      it(`should return a ${HttpStatus.CREATED} response`, async () => {
        // Arrange
        setupMocks();

        const mockPayload = {
          ...initPayload,
          overview: {
            ...initPayload.overview,
            productTypeCode: PRODUCT_TYPE_CODES.BSS,
          },
          obligations: [
            {
              ...initPayload.obligations[0],
              subtypeCode: MDM_EXAMPLES.OBLIGATION_SUBTYPES.OST012.code,
            },
          ],
        };

        // Act
        const { status } = await api.post(apimFacilityWithoutQueueUrl, mockPayload);

        // Assert
        expect(status).toBe(HttpStatus.CREATED);
      });
    });
  });

  describe('when business calendar startDate, exitDate are NOT explicitly provided to GIFT', () => {
    it('should post null startDate/exitDate to the GIFT business calendar endpoint', async () => {
      // Arrange
      setupMocks({
        expectedBusinessCalendarPayload: {
          centreCode: GIFT_EXAMPLES.BUSINESS_CALENDAR.centreCode,
          startDate: null,
          exitDate: null,
        },
      });

      // Act
      const { status } = await api.post(apimFacilityWithoutQueueUrl, initPayload);

      // Assert
      expect(status).toBe(HttpStatus.CREATED);
    });
  });

  describe('when repayment profiles are provided', () => {
    it('should post each repayment profile to GIFT with a null fileName', async () => {
      // Arrange
      const expectedRepaymentProfilePayloads = payloadRepaymentProfiles!.map((profile) => {
        const expectedPayload = { ...profile, fileName: null };
        return (body: unknown) => JSON.stringify(body) === JSON.stringify(expectedPayload);
      });
      const scopes = setupMocks({ expectedRepaymentProfilePayloads });

      // Act
      const { status } = await api.post(apimFacilityWithoutQueueUrl, initPayload);

      // Assert
      expect(status).toBe(HttpStatus.CREATED);
      expect(scopes).toHaveLength(payloadRepaymentProfiles!.length);
      scopes!.forEach((scope) => expect(scope.isDone()).toBe(true));
    });
  });

  describe(`when the payload does not contain fixedFees and a ${HttpStatus.CREATED} response is returned by all GIFT endpoints`, () => {
    it(`should return a ${HttpStatus.CREATED} response with a facility and all created entities`, async () => {
      // Arrange
      setupMocks();

      // Act
      const { status, body } = await api.post(apimFacilityWithoutQueueUrl, GIFT_EXAMPLES.FACILITY_CREATION_PAYLOAD_NO_FIXED_FEES);

      // Assert
      expect(status).toBe(HttpStatus.CREATED);

      const expected = {
        ...mockResponses.facility.configurationEvent.data,
        accrualSchedules: new Array(payloadAccrualSchedules.length).fill(mockResponses.accrualSchedule.data),
        businessCalendars: [mockResponses.businessCalendar.data],
        businessCalendarsConvention: mockResponses.businessCalendarsConvention.data,
        counterparties: new Array(payloadCounterparties.length).fill(mockResponses.counterparty.data),
        fixedFees: [],
        obligations: new Array(payloadObligations.length).fill(mockResponses.obligation.data),
        repaymentProfiles: new Array((payloadRepaymentProfiles ?? []).length).fill(mockResponses.repaymentProfile.data),
        riskDetails: mockResponses.riskDetails.data,
        state: mockResponses.approveStatus.state,
      };

      expect(body).toStrictEqual(expected);
    });
  });

  describe(`when the payload does not contain repaymentProfiles and a ${HttpStatus.CREATED} response is returned by all GIFT endpoints`, () => {
    it(`should return a ${HttpStatus.CREATED} response with a facility and all created entities`, async () => {
      // Arrange
      setupMocks();

      // Act
      const { status, body } = await api.post(apimFacilityWithoutQueueUrl, GIFT_EXAMPLES.FACILITY_CREATION_PAYLOAD_NO_REPAYMENT_PROFILES);

      // Assert
      expect(status).toBe(HttpStatus.CREATED);

      const expected = {
        ...mockResponses.facility.configurationEvent.data,
        accrualSchedules: new Array(payloadAccrualSchedules.length).fill(mockResponses.accrualSchedule.data),
        businessCalendars: [mockResponses.businessCalendar.data],
        businessCalendarsConvention: mockResponses.businessCalendarsConvention.data,
        counterparties: new Array(payloadCounterparties.length).fill(mockResponses.counterparty.data),
        fixedFees: new Array((payloadFixedFees ?? []).length).fill(mockResponses.fixedFee.data),
        obligations: new Array(payloadObligations.length).fill(mockResponses.obligation.data),
        repaymentProfiles: [],
        riskDetails: mockResponses.riskDetails.data,
        state: mockResponses.approveStatus.state,
      };

      expect(body).toStrictEqual(expected);
    });
  });

  describe(`when accrual schedules do not contain indexRateCode and a ${HttpStatus.CREATED} response is returned by all GIFT endpoints`, () => {
    it(`should return a ${HttpStatus.CREATED} response with a facility and all created entities`, async () => {
      // Arrange
      setupMocks();

      // Act
      const { status, body } = await api.post(apimFacilityWithoutQueueUrl, GIFT_EXAMPLES.FACILITY_CREATION_PAYLOAD_WITH_FIXED_RATE_ACCRUAL_SCHEDULES);

      // Assert
      expect(status).toBe(HttpStatus.CREATED);

      const expected = {
        ...mockResponses.facility.configurationEvent.data,
        accrualSchedules: new Array(payloadAccrualSchedules.length).fill(mockResponses.accrualSchedule.data),
        businessCalendars: [mockResponses.businessCalendar.data],
        businessCalendarsConvention: mockResponses.businessCalendarsConvention.data,
        counterparties: new Array(payloadCounterparties.length).fill(mockResponses.counterparty.data),
        fixedFees: new Array((payloadFixedFees ?? []).length).fill(mockResponses.fixedFee.data),
        obligations: new Array(payloadObligations.length).fill(mockResponses.obligation.data),
        repaymentProfiles: new Array((payloadRepaymentProfiles ?? []).length).fill(mockResponses.repaymentProfile.data),
        riskDetails: mockResponses.riskDetails.data,
        state: mockResponses.approveStatus.state,
      };

      expect(body).toStrictEqual(expected);
    });
  });
});
