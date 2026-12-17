// The one place that knows how an ER links to its CRs (Requirements tool, Workbench, Interface Definition all use it).
// Every CR an ER links to, in order (old ERs: the one customerId, or none).
export const crIdsOf = (r) => (Array.isArray(r?.customerIds) ? [...r.customerIds] : r?.customerId != null ? [r.customerId] : []);
