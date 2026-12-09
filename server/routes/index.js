import * as auth from '../controllers/authController.js';
import * as inventory from '../controllers/inventoryController.js';
import * as requests from '../controllers/requestController.js';
import * as bloodGroups from '../controllers/bloodGroupController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';
export const routes = [
  { method: 'GET', path: '/api/health', handler: (_req, res) => res.json(200, { status: 'ok' }) },
  { method: 'POST', path: '/api/auth/login', middleware: [validate('login')], handler: auth.login },
  { method: 'GET', path: '/api/inventory', middleware: [authenticate], handler: inventory.listInventory },
  { method: 'GET', path: '/api/blood-groups', middleware: [authenticate, authorize('admin')], handler: bloodGroups.listBloodGroups },
  { method: 'POST', path: '/api/inventory', middleware: [authenticate, authorize('admin'), validate('inventory')], handler: inventory.createInventory },
  { method: 'PUT', path: '/api/inventory/:id', middleware: [authenticate, authorize('admin'), validate('inventory')], handler: inventory.updateInventory },
  { method: 'DELETE', path: '/api/inventory/:id', middleware: [authenticate, authorize('admin')], handler: inventory.deleteInventory },
  { method: 'GET', path: '/api/requests', middleware: [authenticate], handler: requests.listRequests },
  { method: 'POST', path: '/api/requests', middleware: [authenticate, validate('bloodRequest')], handler: requests.createRequest },
  { method: 'PUT', path: '/api/requests/:id', middleware: [authenticate, authorize('admin'), validate('requestStatus')], handler: requests.updateRequest },
  { method: 'DELETE', path: '/api/requests/:id', middleware: [authenticate, authorize('admin')], handler: requests.deleteRequest },
];

