import { BLOOD_GROUPS } from '../data/store.js';
import { sendJson } from './http.js';
export const schemas = {
  inventory: body => BLOOD_GROUPS.includes(body?.group) && Number.isInteger(body?.units) && body.units >= 0 && Number.isInteger(body?.threshold) && body.threshold >= 0,
  bloodRequest: body => BLOOD_GROUPS.includes(body?.group) && Number.isInteger(body?.units) && body.units > 0 && typeof body?.patient === 'string' && !!body.patient.trim() && typeof body?.hospital === 'string' && !!body.hospital.trim(),
  requestStatus: body => ['Pending', 'Approved', 'Declined'].includes(body?.status),
  login: body => typeof body?.username === 'string' && typeof body?.password === 'string',
};
const messages = { inventory: 'Provide a valid group, non-negative whole-number units, and threshold.', bloodRequest: 'Provide patient, hospital, blood group, and positive whole-number units.', requestStatus: 'Status must be Pending, Approved, or Declined.', login: 'Provide username and password.' };
export function validate(schemaName) {
  return (req, res, next) => {
    if (!schemas[schemaName](req.body)) return sendJson(res, 400, { error: messages[schemaName] });
    next();
  };
}
