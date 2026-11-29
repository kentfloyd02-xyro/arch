export { API_BASE, BASE_URL, request, checkApiHealth } from './client';
export { coreRequest } from './coreClient';
export { authService, isDeviceTrusted, saveDeviceTrust, clearDeviceTrust } from './authService';
export { productService } from './productService';
export { orderService } from './orderService';
export { reviewService } from './reviewService';
export { voucherService } from './voucherService';
export { otpService } from './otpService';
export { projectService } from './projectService';
export { uploadService } from './uploadService';
export { auditService } from './auditService';
export { supportService } from './supportService';

import { authService } from './authService';
import { productService } from './productService';
import { orderService } from './orderService';
import { reviewService } from './reviewService';
import { voucherService } from './voucherService';
import { otpService } from './otpService';
import { projectService } from './projectService';
import { uploadService } from './uploadService';
import { auditService } from './auditService';
import { supportService } from './supportService';

export const api = {
  ...authService,
  ...productService,
  ...orderService,
  ...reviewService,
  ...voucherService,
  ...otpService,
  ...projectService,
  ...uploadService,
  ...auditService,
  ...supportService
};

export default api;
