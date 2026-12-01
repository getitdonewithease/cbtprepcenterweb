import api from "@/core/api/httpClient";
import type {
  GetPlansApiResponse,
  InitiatePaymentApiResponse,
  VerifyPaymentApiResponse,
  VerifyPaymentData,
  InitiatePaymentPayload,
  RawPlanDto,
} from "../types/subscriptionTypes";

export const subscriptionApi = {
  async getPlans(): Promise<RawPlanDto[]> {
    const response = await api.get<GetPlansApiResponse>("/api/v1/plans");

    if (response.data?.isSuccess && response.data.value?.plans) {
      return response.data.value.plans;
    }

    throw new Error(response.data?.message || "Failed to fetch subscription plans");
  },

  async initiatePayment(payload: InitiatePaymentPayload): Promise<string> {
    const response = await api.post<InitiatePaymentApiResponse>(
      "/api/v1/payments/initiate",
      payload,
    );

    if (response.data?.isSuccess && response.data.value) {
      return response.data.value;
    }

    throw new Error(response.data?.message || "Failed to initiate payment");
  },

  /** Asks Paystack (through the API) what happened to a payment. */
  async verifyPayment(reference: string): Promise<VerifyPaymentData> {
    const response = await api.get<VerifyPaymentApiResponse>(`/api/v1/payments/verify/${encodeURIComponent(reference)}`);

    if (response.data?.isSuccess && response.data.value?.data) {
      return response.data.value.data;
    }

    throw new Error(response.data?.message || "Failed to verify payment");
  },
};
