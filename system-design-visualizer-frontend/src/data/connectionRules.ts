// Defines which component types are allowed to connect directly to which
// other component types. Modeled as an ALLOWLIST (rather than a list of
// forbidden pairs) because with 8 component types, "here's what's valid"
// is a shorter, clearer list than "here's every invalid combination."
//
// The general mental model this encodes: edge -> compute -> data, flowing
// in one direction.
//   - edge   (client, cdn, gateway) can point at compute
//   - compute (loadbalancer, server, queue) can point at compute or data
//   - data   (cache, database) never initiates a connection to anything
//
// To add a new component type later: add its allowed targets below. To
// loosen/tighten a rule, just edit the array for that source type — no
// other file needs to change.

export interface ConnectionRule {
  allowedTargets: string[];
  // Shown in the error toast when a user tries to connect this type to
  // something not in allowedTargets.
  reason: string;
}

//rules to be checked -> client to loadbalancer
export const CONNECTION_RULES: Record<string, ConnectionRule> = {
  client: {
    allowedTargets: ['cdn', 'gateway', 'loadbalancer', 'server'],
    reason: 'A client should reach your system through a CDN, gateway, load balancer, or server — not connect directly to internal data or infrastructure.',
  },
  cdn: {
    allowedTargets: ['server', 'gateway', 'loadbalancer'],
    reason: 'A CDN pulls from an origin (server, gateway, or load balancer) — it doesn\'t connect directly to a database, cache, or queue.',
  },
  gateway: {
    allowedTargets: ['server', 'loadbalancer', 'queue'],
    reason: 'An API gateway should route to a server, load balancer, or queue — not bypass them to reach a database or cache directly.',
  },
  loadbalancer: {
    allowedTargets: ['server'],
    reason: 'A load balancer only distributes traffic to servers.',
  },
  server: {
    allowedTargets: ['database', 'cache', 'queue', 'server'],
    reason: 'A server can only reach downstream data stores, a queue, or another server — not connect back up to a client, CDN, gateway, or load balancer.',
  },
  queue: {
    allowedTargets: ['server'],
    reason: 'A queue is consumed by a server (a worker) — it shouldn\'t write directly to a database or cache.',
  },
  cache: {
    allowedTargets: [],
    reason: 'A cache is a passive data store — it\'s read from by a server, but doesn\'t initiate connections of its own.',
  },
  database: {
    allowedTargets: [],
    reason: 'A database is a passive data store — it\'s read from by a server, but doesn\'t initiate connections of its own.',
  },
};

export interface ConnectionCheck {
  valid: boolean;
  reason?: string;
}

// The single function everything else calls. Checked in one direction only
// (source -> target), matching how the arrow is actually drawn on the
// canvas — a Server -> Database edge means "server reads/writes the
// database," which is a different statement than "database -> server."
export function checkConnection(sourceType: string, targetType: string): ConnectionCheck {
  const rule = CONNECTION_RULES[sourceType];

  // Unknown source type (shouldn't happen with the current catalog, but
  // fail safe rather than crash if a new type is added to componentTypes.ts
  // without a matching entry here).
  if (!rule) {
  return {
    valid: false,
    reason: `No connection rules are defined for ${sourceType}.`,
  };
}

  if (rule.allowedTargets.includes(targetType)) {
    return { valid: true };
  }

  return { valid: false, reason: rule.reason };
}
