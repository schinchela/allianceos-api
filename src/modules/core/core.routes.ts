import { Hono } from "hono";

import {
  addressRoutes,
} from "./address";

import {
  attachmentRoutes,
} from "./attachments";

import {
  bankAccountRoutes,
} from "./bank-accounts/routes/bankAccount.routes";

import {
  communicationRoutes,
} from "./communications";

import {
  contactRoutes,
} from "./contact";

import {
  coreDocumentRoutes,
} from "./documents";

import {
  noteRoutes,
} from "./notes";

import {
  partyRoutes,
} from "./party";

import {
  referenceRoutes,
} from "./reference";

import {
  taxRegistrationRoutes,
} from "./tax-registrations/routes/taxRegistration.routes";

import {
  timelineRoutes,
} from "./timeline";

type Bindings = {
  DB: D1Database;
  STORAGE_BUCKET: R2Bucket;
  MAX_UPLOAD_BYTES?: string;
};

export const coreRoutes =
  new Hono<{
    Bindings: Bindings;
  }>();

coreRoutes.route(
  "/party",
  partyRoutes,
);

coreRoutes.route(
  "/address",
  addressRoutes,
);

coreRoutes.route(
  "/contact",
  contactRoutes,
);

coreRoutes.route(
  "/bank-accounts",
  bankAccountRoutes,
);

coreRoutes.route(
  "/tax-registrations",
  taxRegistrationRoutes,
);

coreRoutes.route(
  "/documents",
  coreDocumentRoutes,
);

coreRoutes.route(
  "/attachments",
  attachmentRoutes,
);

coreRoutes.route(
  "/notes",
  noteRoutes,
);

coreRoutes.route(
  "/communications",
  communicationRoutes,
);

coreRoutes.route(
  "/timeline",
  timelineRoutes,
);

coreRoutes.route(
  "/reference",
  referenceRoutes,
);
