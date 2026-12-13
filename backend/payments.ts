/**
 * Episode 7: the 10-class pack, sold through the studio's own Stripe account. The service creates
 * the checkout and records what was paid; the app only asks for an order.
 *
 * The two Stripe secrets come from the environment the first time (STRIPE_SECRET_KEY,
 * STRIPE_WEBHOOK_SECRET), or from the console's Stripe page: a saved one reads back as bullets.
 */
import { MEMBERS, openToMembers } from './studio.ts';
import { step, fromEnv, isRedacted, isApiError } from '@ulabase/cli';
import type { AdminClient, FeatureConfig, Step } from '@ulabase/cli';

const APP_URL = (process.env.APP_URL ?? 'http://localhost:5173').replace(/\/$/, '');
const SUCCESS_URL = `${APP_URL}/pack#order={ORDER_ID}&secret={ORDER_SECRET}`;
const CANCEL_URL = `${APP_URL}/pack`;
const json = { 'Content-Type': 'application/json' };

export const pack = {
  _id: 'pack-10',
  name: '10-class pack',
  description: 'Ten classes of your choice, any day of the week.',
  currency: 'eur',
  unit_amount: 9000,
  // a pack of classes: nothing to ship, so Stripe asks for no address
  type: 'digital',
  purchasable: true,
};

const configured = (v: unknown) => isRedacted(v) || (typeof v === 'string' && v.length > 0);
const products = (c: FeatureConfig) => (c['products'] as FeatureConfig | undefined) ?? {};
const install = async (admin: AdminClient, srvId: string) => {
  try {
    await admin.installFeature(srvId, 'stripe');
  } catch (err) {
    if (!isApiError(err) || err.status !== 409) throw err;
  }
};

export const paymentSteps: Step[] = [
  step('stripe feature installed', {
    check: ({ admin, srvId }) => admin.isFeatureInstalled(srvId, 'stripe'),
    apply: ({ admin, srvId }) => install(admin, srvId),
  }),

  step('stripe sells the products of the catalog', {
    async check({ admin, srvId }) {
      const c = await admin.getFeatureConfig(srvId, 'stripe');
      const p = products(c);
      return configured(c['secret-key']) && configured(c['webhook-secret']) && p['enabled'] === true &&
        p['success-url'] === SUCCESS_URL && p['cancel-url'] === CANCEL_URL;
    },
    async apply({ admin, srvId }) {
      const current = await admin.getFeatureConfig(srvId, 'stripe');
      await admin.updateFeatureConfig(srvId, 'stripe', {
        ...current,
        'secret-key': configured(current['secret-key']) ? current['secret-key'] : fromEnv('STRIPE_SECRET_KEY'),
        'webhook-secret': configured(current['webhook-secret']) ? current['webhook-secret'] : fromEnv('STRIPE_WEBHOOK_SECRET'),
        products: {
          ...products(current),
          enabled: true,
          'catalog-collection': 'catalog',
          'orders-collection': 'orders',
          'default-currency': 'eur',
          'success-url': SUCCESS_URL,
          'cancel-url': CANCEL_URL,
          'session-expires-minutes': 30,
        },
      });
    },
  }),

  step('stripe collections and indexes initialised', {
    check: async ({ service }) => (await service.collectionExists('orders')) && (await service.collectionExists('transactions')),
    apply: ({ admin, srvId }) => admin.initFeature(srvId, 'stripe', 'products'),
  }),

  step('the 10-class pack in the catalog', {
    check: async ({ service }) => {
      const doc = (await service.fetch(`/catalog/${pack._id}`).then(r => r.json()).catch(() => null)) as Record<string, unknown> | null;
      return !!doc && doc['unit_amount'] === pack.unit_amount && doc['name'] === pack.name && doc['type'] === pack.type;
    },
    apply: async ({ service }) => {
      await service.fetch(`/catalog/${pack._id}?wm=upsert`, { method: 'PUT', headers: json, body: JSON.stringify(pack) });
    },
  }),

  step('members see what is for sale', {
    check: ({ service }) => openToMembers(service, 'membersReadCatalog'),
    apply: ({ service }) =>
      service.putPermission('membersReadCatalog', {
        roles: MEMBERS, predicate: "path-prefix('/catalog') and method(GET)", priority: 100,
        mongo: { readFilter: { purchasable: true } },
      }),
  }),

  // POST only: with PATCH a member could mark their own order paid
  step('members place an order', {
    check: ({ service }) => openToMembers(service, 'membersOrder'),
    apply: ({ service }) =>
      service.putPermission('membersOrder', { roles: MEMBERS, predicate: 'path(/orders) and method(POST)', priority: 100 }),
  }),

  step('members read the orders they placed', {
    check: ({ service }) => openToMembers(service, 'membersReadOrders'),
    apply: ({ service }) =>
      service.putPermission('membersReadOrders', {
        roles: MEMBERS, predicate: "path-prefix('/orders') and method(GET)", priority: 100,
        mongo: { readFilter: { buyer_id: '@user._id' } },
      }),
  }),
];
