/**
 * The yoga studio's backend: classes, bookings, who may do what, the reports, the live updates and
 * the agents. Each episode of the series adds a few of these steps; `ulabase setup` applies them all.
 */
import { step } from '@ulabase/cli';
import type { ServiceClient, Step } from '@ulabase/cli';

/**
 * The studio's members: `member`, the role the setup gives its demo members, and `user`, the role
 * Ulabase gives whoever signs up. Every permission of a member names both.
 */
export const MEMBERS = ['member', 'user'];

/** True when the permission exists and names every role of MEMBERS. */
export async function openToMembers(service: { fetch: (path: string) => Promise<Response> }, id: string): Promise<boolean> {
  const res = await service.fetch(`/acl/${encodeURIComponent(id)}`).catch(() => null);
  if (!res?.ok) return false;
  const roles = ((await res.json()) as { roles?: string[] }).roles ?? [];
  return MEMBERS.every(r => roles.includes(r));
}

const json = { 'Content-Type': 'application/json' };

/** The bookings themselves: the reports and the live updates have permissions of their own. */
const BOOK = "path-prefix('/bookings') and not path-prefix('/bookings/_aggrs') and not path-prefix('/bookings/_streams')";

export const classes = [
  { _id: 'mon-07', title: 'Sunrise flow', weekday: 'Monday', time: '07:00', teacher: 'Maya', level: 'all levels', seats: 8 },
  { _id: 'tue-18', title: 'Vinyasa flow', weekday: 'Tuesday', time: '18:00', teacher: 'Maya', level: 'intermediate', seats: 6 },
  { _id: 'wed-12', title: 'Lunch break yoga', weekday: 'Wednesday', time: '12:30', teacher: 'Sam', level: 'beginners', seats: 10 },
  { _id: 'thu-19', title: 'Yin yoga', weekday: 'Thursday', time: '19:00', teacher: 'Sam', level: 'all levels', seats: 5 },
  { _id: 'fri-18', title: 'Power yoga', weekday: 'Friday', time: '18:30', teacher: 'Leo', level: 'advanced', seats: 8 },
  { _id: 'sat-10', title: 'Morning hatha', weekday: 'Saturday', time: '10:00', teacher: 'Maya', level: 'all levels', seats: 12 },
];

export const members = [
  { id: 'ada@example.com', name: 'Ada', surname: 'Lee', roles: ['member'] },
  { id: 'ben@example.com', name: 'Ben', surname: 'Ortiz', roles: ['member'] },
  { id: 'maria@example.com', name: 'Maria', surname: 'Rossi', roles: ['member', 'studio'] },
];

/**
 * The two reports, by name: the app calls them, and never sends a query of its own. They count in
 * the database; the app sets the counts beside the seats of each class it already has.
 */
export const aggregations = [
  {
    type: 'pipeline',
    uri: 'free-spots',
    stages: [
      { $match: { week: { $var: 'week' } } },
      { $group: { _id: '$classId', booked: { $sum: 1 } } },
    ],
  },
  {
    type: 'pipeline',
    uri: 'weekly-report',
    stages: [
      { $match: { week: { $var: 'week' } } },
      { $group: { _id: '$classId', booked: { $sum: 1 }, members: { $addToSet: '$owner' } } },
      { $project: { _id: 1, booked: 1, members: { $size: '$members' } } },
      { $sort: { booked: -1 } },
    ],
  },
];

/** What an AI agent reads about each collection, to pick the right one (episode 8). */
const mcpClasses = { enabled: true, description: "This week's classes of the studio: title, weekday, time, teacher and seats." };
const mcpBookings = {
  enabled: true,
  description:
    'The bookings of the signed-in member: one document per booked class, with classId and week, the ISO week of the class (for example 2026-W51). A booking without week is not shown in the app.',
};

/** The live updates: every booking added or removed, without who made it. */
export const streams = [
  {
    uri: 'changes',
    stages: [{ $project: { operationType: 1, 'fullDocument.classId': 1, 'fullDocument.week': 1, documentKey: 1 } }],
  },
];

const meta = async (service: ServiceClient, coll: string) => (await (await service.fetch(`/${coll}/_meta`)).json()) as Record<string, unknown>;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export const studioSteps: Step[] = [
  step('the classes and bookings collections exist', {
    check: async ({ service }) => (await service.collectionExists('classes')) && (await service.collectionExists('bookings')),
    async apply({ service }) {
      if (!(await service.collectionExists('classes'))) await service.createCollection('classes');
      if (!(await service.collectionExists('bookings'))) await service.createCollection('bookings');
    },
  }),

  step("this week's classes", {
    async check({ service }) {
      for (const c of classes) {
        // a class that is not there yet answers 404, which the client throws
        const doc = (await service.fetch(`/classes/${c._id}`).then(r => r.json()).catch(() => null)) as Record<string, unknown> | null;
        if (!doc) return false;
        if (Object.entries(c).some(([k, v]) => doc[k] !== v)) return false;
      }
      return true;
    },
    async apply({ service }) {
      for (const c of classes) {
        await service.fetch(`/classes/${c._id}?wm=upsert`, { method: 'PUT', headers: json, body: JSON.stringify(c) });
      }
    },
  }),

  // three demo members, with a password chosen for this service; without MEMBER_PASSWORD (as when
  // `ulabase app new` runs this setup) the step is left out, and sign-up makes the real ones
  ...(process.env.MEMBER_PASSWORD
    ? [step('the members and the studio manager', {
        async check({ service }) {
          for (const m of members) if (!(await service.userExists(m.id))) return false;
          return true;
        },
        async apply({ service }) {
          for (const m of members) {
            if (await service.userExists(m.id)) continue;
            await service.createUser(m.id, {
              password: process.env.MEMBER_PASSWORD as string,
              roles: m.roles,
              profile: { name: m.name, surname: m.surname },
            });
          }
        },
      })]
    : []),

  step('members read the classes', {
    check: ({ service }) => openToMembers(service, 'membersReadClasses'),
    apply: ({ service }) =>
      service.putPermission('membersReadClasses', { roles: MEMBERS, predicate: "path-prefix('/classes') and method(GET)", priority: 100 }),
  }),

  // the rule of the series: a member books, and sees only their own bookings, from the app and
  // from an agent alike
  step('members book and see only their own bookings', {
    async check({ service }) {
      const doc = (await service.fetch('/acl/membersBook').then(r => r.json()).catch(() => null)) as { predicate?: string; roles?: string[] } | null;
      return doc?.predicate === BOOK && MEMBERS.every(r => doc.roles?.includes(r));
    },
    apply: ({ service }) =>
      service.putPermission('membersBook', {
        roles: MEMBERS,
        predicate: BOOK,
        priority: 100,
        mongo: { readFilter: { owner: '@user._id' }, writeFilter: { owner: '@user._id' }, mergeRequest: { owner: '@user._id' } },
      }),
  }),

  step('the reports on the bookings', {
    async check({ service }) {
      return same((await meta(service, 'bookings'))['aggrs'], aggregations);
    },
    apply: async ({ service }) => {
      await service.fetch('/bookings', { method: 'PATCH', headers: json, body: JSON.stringify({ aggrs: aggregations }) });
    },
  }),

  // the free spots count every booking, so members run that report without their own filter;
  // it returns counts only, never who booked
  step('members see the free spots', {
    check: ({ service }) => openToMembers(service, 'membersFreeSpots'),
    apply: ({ service }) =>
      service.putPermission('membersFreeSpots', {
        roles: MEMBERS,
        predicate: "path('/bookings/_aggrs/free-spots') and method(GET)",
        priority: 200,
      }),
  }),

  step('the studio reads its weekly report', {
    check: ({ service }) => service.permissionExists('studioReport'),
    apply: ({ service }) =>
      service.putPermission('studioReport', {
        roles: ['studio'],
        predicate: "path('/bookings/_aggrs/weekly-report') and method(GET)",
        priority: 200,
      }),
  }),

  step('the live updates of the bookings', {
    async check({ service }) {
      return same((await meta(service, 'bookings'))['streams'], streams);
    },
    apply: async ({ service }) => {
      await service.fetch('/bookings', { method: 'PATCH', headers: json, body: JSON.stringify({ streams }) });
    },
  }),

  step('members follow the live updates', {
    check: ({ service }) => openToMembers(service, 'membersLiveSpots'),
    apply: ({ service }) =>
      service.putPermission('membersLiveSpots', {
        roles: MEMBERS,
        predicate: "path('/bookings/_streams/changes')",
        priority: 200,
      }),
  }),

  // the studio's morning script: a key the manager issues, that can only read the schedule
  step('the schedule role, read-only', {
    check: ({ service }) => service.permissionExists('scheduleReaderReadsClasses'),
    apply: ({ service }) =>
      service.putPermission('scheduleReaderReadsClasses', {
        roles: ['schedule-reader'],
        predicate: "path-prefix('/classes') and method(GET)",
        priority: 100,
      }),
  }),

  step('the studio manager issues read-only keys', {
    check: ({ service }) => service.permissionExists('studioIssuesScheduleKeys'),
    apply: ({ service }) =>
      service.putPermission('studioIssuesScheduleKeys', {
        roles: ['studio'],
        predicate: "path-prefix('/keys')",
        priority: 150,
        apiKeys: { roles: ['schedule-reader'], 'max-expires-in-days': 365 },
      }),
  }),

  // episode 8: a member books from Claude; the agent signs in as the member, with the same permissions
  step('members reach the MCP server', {
    check: ({ service }) => openToMembers(service, 'membersMcp'),
    apply: ({ service }) =>
      service.putPermission('membersMcp', { roles: MEMBERS, predicate: "path-prefix('/mcp')", priority: 100 }),
  }),

  step('classes and bookings published on MCP', {
    async check({ service }) {
      const c = (await meta(service, 'classes'))['mcp'] as { description?: string } | undefined;
      const b = (await meta(service, 'bookings'))['mcp'] as { description?: string } | undefined;
      return c?.description === mcpClasses.description && b?.description === mcpBookings.description;
    },
    async apply({ service }) {
      await service.fetch('/classes', { method: 'PATCH', headers: json, body: JSON.stringify({ mcp: mcpClasses }) });
      await service.fetch('/bookings', { method: 'PATCH', headers: json, body: JSON.stringify({ mcp: mcpBookings }) });
    },
  }),
];
