import { request } from './client';

export const otpService = {
  // These are the original gateway's documented generic OTP endpoints.
  sendOtp: (email, purpose = 'CHECKOUT') =>
    request('/auth/otp/send', {
      method: 'POST',
      body: JSON.stringify({ email, purpose, module: 'shop' })
    }),

  verifyOtp: (email, code, purpose = 'CHECKOUT') =>
    request('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ email, code, purpose, module: 'shop' })
    })
};

export default otpService;
