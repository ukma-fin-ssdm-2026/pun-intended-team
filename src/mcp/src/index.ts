#!/usr/bin/env node
/**
 * MCP Server generated from OpenAPI spec for nearby-api-mcp v1.3.0
 * Generated on: 2026-12-08T21:02:11.457Z
 */

import { existsSync } from 'node:fs';

// Load environment variables from .env in the working directory, when present.
// Node's built-in loader never overrides variables that are already set and,
// unlike dotenv 17+, never writes to stdout (which would corrupt stdio servers).
if (existsSync('.env')) process.loadEnvFile('.env');

import { Server, ProtocolError, ProtocolErrorCode, type Tool, type CallToolResult, type CallToolRequest } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";

import { Validator, type OutputUnit } from '@cfworker/json-schema';
import axios, { type AxiosRequestConfig, type AxiosError } from 'axios';

/**
 * Type definition for JSON objects
 */
type JsonObject = Record<string, any>;

/**
 * Interface for MCP Tool Definition
 */
interface McpToolDefinition {
    name: string;
    title?: string;
    description: string;
    inputSchema: any;
    method: string;
    pathTemplate: string;
    executionParameters: { name: string, in: string, style?: string, explode?: boolean }[];
    requestBodyContentType?: string;
    serverUrl?: string;
    securityRequirements: any[];
    tags?: string[];
    deprecated?: boolean;
    outputSchema?: any;
    annotations: { readOnlyHint?: boolean; destructiveHint?: boolean; idempotentHint?: boolean; openWorldHint?: boolean };
}

/**
 * Server configuration
 */
export const SERVER_NAME = "nearby-api-mcp";
export const SERVER_VERSION = "1.3.0";
// Instructions sent to clients, from the OpenAPI info.description.
export const SERVER_INSTRUCTIONS = "REST API of Nearby, an app for going to events and meeting people along the way.";
// Base URL for the API, can be set via environment variable or determined from OpenAPI spec
export const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:4100";
console.error("API_BASE_URL is set to:", API_BASE_URL);

/**
 * Map of tool definitions by name
 */
const toolDefinitionMap: Map<string, McpToolDefinition> = new Map([

  ["adminListAccounts", {
    name: "adminListAccounts",
    title: "List accounts",
    description: `List accounts, newest first: users and administrators, with their profile and organization status. The phone number and the date of birth are never returned, only the age. Needs an administrator account; other accounts get 404.
(Tags: Admin)`,
    inputSchema: {"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":20,"default":20,"description":"Items per page, at most 20"},"offset":{"type":["integer","null"],"minimum":0,"default":0,"description":"Items to skip"},"search":{"type":"string","minLength":1,"maxLength":100,"description":"An account id, or part of a username or display name, in any case"},"role":{"type":"string","enum":["user","admin"],"description":"Only accounts with this role; `admin` lists the administrators"},"status":{"type":"string","enum":["pending","active","banned"],"description":"Only accounts in this status"}}},
    method: "get",
    pathTemplate: "/api/v1/admin/accounts",
    executionParameters: [{"name":"limit","in":"query"},{"name":"offset","in":"query"},{"name":"search","in":"query"},{"name":"role","in":"query"},{"name":"status","in":"query"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Admin"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["adminGetAccount", {
    name: "adminGetAccount",
    title: "Get an account",
    description: `Get one account with its profile, as other users see it, and its organization request. Needs an administrator account; other accounts get 404.
(Tags: Admin)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Account id"}},"required":["id"]},
    method: "get",
    pathTemplate: "/api/v1/admin/accounts/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Admin"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["adminListBackups", {
    name: "adminListBackups",
    title: "List the nightly database backups",
    description: `Tell whether the nightly database backups are up to date and list the last 30 nights. A failed night carries a reason code only; hosts, users and error messages stay in the server log. Needs an administrator account; other accounts get 404.
(Tags: Admin)`,
    inputSchema: {"type":"object","properties":{}},
    method: "get",
    pathTemplate: "/api/v1/admin/backups",
    executionParameters: [],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Admin"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["adminGetStats", {
    name: "adminGetStats",
    title: "Get platform statistics",
    description: `Count active users, upcoming events, matches and open report cases, and tell whether the nightly database backups are up to date. Needs an administrator account; other accounts get 404.
(Tags: Admin)`,
    inputSchema: {"type":"object","properties":{}},
    method: "get",
    pathTemplate: "/api/v1/admin/stats",
    executionParameters: [],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Admin"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["adminListCategories", {
    name: "adminListCategories",
    title: "List all categories",
    description: `List all categories, including inactive ones, to manage the directory. To pick a category for an event or listing, use listCategories. Needs an administrator account; other accounts get 404.
(Tags: Categories)`,
    inputSchema: {"type":"object","properties":{}},
    method: "get",
    pathTemplate: "/api/v1/admin/categories",
    executionParameters: [],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Categories"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["adminCreateCategory", {
    name: "adminCreateCategory",
    title: "Add a category",
    description: `Add a category. The server makes its slug from the name, transliterated to Latin (Майстер-класи → maister-klasy), with a number added if another category has it (maister-klasy-2). Needs an administrator account; other accounts get 404.
(Tags: Categories)`,
    inputSchema: {"type":"object","properties":{"requestBody":{"type":"object","properties":{"name":{"type":"string","minLength":1,"maxLength":60,"description":"Saved with runs of spaces as one and every apostrophe (' ’ ʼ) as ʼ; unique regardless of case, spaces and apostrophe"},"isActive":{"type":"boolean","default":true,"description":"Whether users can pick the category"}},"required":["name"],"additionalProperties":false,"examples":[{"name":"Майстер-класи"}],"description":"The JSON request body."}}},
    method: "post",
    pathTemplate: "/api/v1/admin/categories",
    executionParameters: [],
    requestBodyContentType: "application/json",
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Categories"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["adminGetCategory", {
    name: "adminGetCategory",
    title: "Get a category",
    description: `Get one category, including whether it is active. Needs an administrator account; other accounts get 404.
(Tags: Categories)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Category id"}},"required":["id"]},
    method: "get",
    pathTemplate: "/api/v1/admin/categories/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Categories"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["adminDeleteCategory", {
    name: "adminDeleteCategory",
    title: "Delete an unused category",
    description: `Delete an unused category. Needs an administrator account; other accounts get 404.
(Tags: Categories)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Category id"}},"required":["id"]},
    method: "delete",
    pathTemplate: "/api/v1/admin/categories/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Categories"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["adminUpdateCategory", {
    name: "adminUpdateCategory",
    title: "Rename, deactivate or reactivate a category",
    description: `Change the name or whether the category is active. The slug stays as it was made. Needs an administrator account; other accounts get 404.
(Tags: Categories)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Category id"},"requestBody":{"type":"object","properties":{"name":{"type":"string","minLength":1,"maxLength":60,"description":"Saved with runs of spaces as one and every apostrophe (' ’ ʼ) as ʼ; unique regardless of case, spaces and apostrophe"},"isActive":{"type":"boolean","description":"Whether users can pick the category"}},"additionalProperties":false,"description":"Only the fields to change","examples":[{"isActive":false}]}},"required":["id"]},
    method: "patch",
    pathTemplate: "/api/v1/admin/categories/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: "application/json",
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Categories"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":false,"openWorldHint":true}
  }],
  ["adminListEvents", {
    name: "adminListEvents",
    title: "List all events",
    description: `List every event, imported or added by an organization, published or cancelled, upcoming or past. For the catalog users see, use listEvents. Needs an administrator account; other accounts get 404.
(Tags: Events)`,
    inputSchema: {"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":20,"default":20,"description":"Items per page, at most 20"},"offset":{"type":["integer","null"],"minimum":0,"default":0,"description":"Items to skip"},"period":{"type":"string","enum":["upcoming","past"],"default":"upcoming","description":"`upcoming`: not ended yet, soonest first. `past`: ended, latest first"},"search":{"type":"string","minLength":1,"maxLength":100,"description":"Part of the title, in any case"},"source":{"type":"string","enum":["organization","import"],"description":"Who added the event: a verified organization or the importer"},"status":{"type":"string","enum":["published","cancelled"]},"organizationId":{"type":"string","format":"uuid","description":"Only events of this organization, by its account id"},"venueId":{"type":"string","format":"uuid","description":"Only events at this venue"},"categoryId":{"type":"string","format":"uuid","description":"Only events of this category, active or not"}}},
    method: "get",
    pathTemplate: "/api/v1/admin/events",
    executionParameters: [{"name":"limit","in":"query"},{"name":"offset","in":"query"},{"name":"period","in":"query"},{"name":"search","in":"query"},{"name":"source","in":"query"},{"name":"status","in":"query"},{"name":"organizationId","in":"query"},{"name":"venueId","in":"query"},{"name":"categoryId","in":"query"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Events"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["adminGetEvent", {
    name: "adminGetEvent",
    title: "Get any event",
    description: `Get one event in any status, past ones too, with who added it. Needs an administrator account; other accounts get 404.
(Tags: Events)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Event id"}},"required":["id"]},
    method: "get",
    pathTemplate: "/api/v1/admin/events/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Events"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["adminListVenues", {
    name: "adminListVenues",
    title: "List all venues",
    description: `List every venue by name: the imported ones and those organizations added. Needs an administrator account; other accounts get 404.
(Tags: Venues)`,
    inputSchema: {"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":20,"default":20,"description":"Items per page, at most 20"},"offset":{"type":["integer","null"],"minimum":0,"default":0,"description":"Items to skip"},"search":{"type":"string","minLength":1,"maxLength":100,"description":"Part of the name or the address, in any case"},"source":{"type":"string","enum":["organization","import"]},"organizationId":{"type":"string","format":"uuid","description":"Only venues of this organization, by its account id"}}},
    method: "get",
    pathTemplate: "/api/v1/admin/venues",
    executionParameters: [{"name":"limit","in":"query"},{"name":"offset","in":"query"},{"name":"search","in":"query"},{"name":"source","in":"query"},{"name":"organizationId","in":"query"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Venues"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["adminGetVenue", {
    name: "adminGetVenue",
    title: "Get any venue",
    description: `Get one venue with the organization that owns it. Needs an administrator account; other accounts get 404.
(Tags: Venues)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Venue id"}},"required":["id"]},
    method: "get",
    pathTemplate: "/api/v1/admin/venues/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Venues"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["listCategories", {
    name: "listCategories",
    title: "List the categories users can pick",
    description: `List the active categories users can pick for events and listings; their ids go in categoryId. Needs an access token: a guest token or a signed-in account.
(Tags: Categories)`,
    inputSchema: {"type":"object","properties":{}},
    method: "get",
    pathTemplate: "/api/v1/categories",
    executionParameters: [],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Categories"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["listEvents", {
    name: "listEvents",
    title: "Browse the event catalog",
    description: `Browse the event catalog: published events in the catalog window, soonest first. Filters combine: an event shows when it is in any of \`categoryIds\`, at \`venueId\`, within \`radiusKm\` of \`lat\`, \`lng\`, costs at most \`maxPrice\` and is on the days from \`from\` to \`to\`. \`lastUpdatedAt\` is not null while the imported events are those of an earlier import run, or of a run more than 30 hours ago (FR-014). Needs an access token: a guest token or a signed-in account.
(Tags: Events)`,
    inputSchema: {"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":20,"default":20,"description":"Items per page, at most 20"},"offset":{"type":["integer","null"],"minimum":0,"default":0,"description":"Items to skip"},"categoryIds":{"type":"array","items":{"type":"string","format":"uuid"},"minItems":1,"maxItems":20,"description":"Only events of any of these categories, at most 20: repeated (`categoryIds=a&categoryIds=b`) or comma-separated (`categoryIds=a,b`). An unknown id matches no event"},"venueId":{"type":"string","format":"uuid","description":"Only events at this venue, e.g. after tapping its map pin"},"lat":{"type":["number","null"],"minimum":-90,"maximum":90,"description":"Latitude of the point; only with lng and radiusKm"},"lng":{"type":["number","null"],"minimum":-180,"maximum":180,"description":"Longitude of the point; only with lat and radiusKm"},"radiusKm":{"type":"number","exclusiveMinimum":0,"maximum":50,"description":"Only events whose venue is within this many kilometres of lat, lng; at most 50"},"maxPrice":{"type":["integer","null"],"minimum":0,"maximum":1000000,"description":"Only events whose lowest ticket price is at most this many hryvnias; 0: free events. Events with an unknown price are left out"},"from":{"type":"string","format":"date","description":"First day, Kyiv time; earlier dates count as today"},"to":{"type":"string","format":"date","description":"Last day, Kyiv time; later dates count as the end of the catalog window"}}},
    method: "get",
    pathTemplate: "/api/v1/events",
    executionParameters: [{"name":"limit","in":"query"},{"name":"offset","in":"query"},{"name":"categoryIds","in":"query"},{"name":"venueId","in":"query"},{"name":"lat","in":"query"},{"name":"lng","in":"query"},{"name":"radiusKm","in":"query"},{"name":"maxPrice","in":"query"},{"name":"from","in":"query"},{"name":"to","in":"query"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Events"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["createEvent", {
    name: "createEvent",
    title: "Publish an event",
    description: `Publish an event. Needs a signed-in account; a guest token gets 401.
(Tags: Events)`,
    inputSchema: {"type":"object","properties":{"requestBody":{"type":"object","properties":{"title":{"type":"string","minLength":1,"maxLength":120,"description":"Title shown in the catalog"},"description":{"type":"string","maxLength":5000,"description":"Can be empty"},"categoryId":{"type":"string","format":"uuid","description":"An active category from listCategories"},"venueId":{"type":"string","format":"uuid","description":"One of the organization's own venues"},"startsAt":{"type":"string","format":"date-time","description":"Start time with an offset, e.g. 2026-10-25T19:00:00+03:00"},"endsAt":{"type":"string","format":"date-time","description":"End time with an offset; must be after startsAt"},"priceMin":{"type":["integer","null"],"minimum":0,"maximum":1000000,"default":null,"description":"The lowest ticket price in whole hryvnias; 0 for a free event. Omitted or null: the price is unknown"},"priceMax":{"type":["integer","null"],"minimum":0,"maximum":1000000,"default":null,"description":"The highest ticket price of a range in whole hryvnias; only together with priceMin, and not below it. Omitted or null for one price or a free event"}},"required":["title","description","categoryId","venueId","startsAt","endsAt"],"additionalProperties":false,"description":"All editable fields of an event; PUT /events/{id} takes the same body","examples":[{"title":"Film quiz night","description":"Teams of up to four, questions on Ukrainian cinema.","categoryId":"2d8b4f6c-0e3a-4c5d-9f7b-9a4c6e8d0f03","venueId":"5a1c3e5f-7b9d-4f1a-8c3e-5f7a9b1d3e05","startsAt":"2026-10-25T19:00:00+03:00","endsAt":"2026-10-25T21:00:00+03:00","priceMin":300,"priceMax":700}]}}},
    method: "post",
    pathTemplate: "/api/v1/events",
    executionParameters: [],
    requestBodyContentType: "application/json",
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Events"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["listMyEvents", {
    name: "listMyEvents",
    title: "List your organization’s events",
    description: `List the events the caller’s organization has published that have not ended, the cancelled ones too, soonest first. Empty for an account that is not an organization. Needs a signed-in account; a guest token gets 401.
(Tags: Events)`,
    inputSchema: {"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":20,"default":20,"description":"Items per page, at most 20"},"offset":{"type":["integer","null"],"minimum":0,"default":0,"description":"Items to skip"}}},
    method: "get",
    pathTemplate: "/api/v1/me/events",
    executionParameters: [{"name":"limit","in":"query"},{"name":"offset","in":"query"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Events"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["getEvent", {
    name: "getEvent",
    title: "Get an event",
    description: `Get one event with its category and venue. Needs an access token: a guest token or a signed-in account.
(Tags: Events)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Event id"}},"required":["id"]},
    method: "get",
    pathTemplate: "/api/v1/events/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Events"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["updateEvent", {
    name: "updateEvent",
    title: "Edit an event",
    description: `Replace the editable fields of one of the organization’s own events; the body is the same as when publishing. A cancelled event cannot be edited. Needs a signed-in account; a guest token gets 401.
(Tags: Events)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Event id"},"requestBody":{"type":"object","properties":{"title":{"type":"string","minLength":1,"maxLength":120,"description":"Title shown in the catalog"},"description":{"type":"string","maxLength":5000,"description":"Can be empty"},"categoryId":{"type":"string","format":"uuid","description":"An active category from listCategories"},"venueId":{"type":"string","format":"uuid","description":"One of the organization's own venues"},"startsAt":{"type":"string","format":"date-time","description":"Start time with an offset, e.g. 2026-10-25T19:00:00+03:00"},"endsAt":{"type":"string","format":"date-time","description":"End time with an offset; must be after startsAt"},"priceMin":{"type":["integer","null"],"minimum":0,"maximum":1000000,"default":null,"description":"The lowest ticket price in whole hryvnias; 0 for a free event. Omitted or null: the price is unknown"},"priceMax":{"type":["integer","null"],"minimum":0,"maximum":1000000,"default":null,"description":"The highest ticket price of a range in whole hryvnias; only together with priceMin, and not below it. Omitted or null for one price or a free event"}},"required":["title","description","categoryId","venueId","startsAt","endsAt"],"additionalProperties":false,"description":"All editable fields of an event; PUT /events/{id} takes the same body","examples":[{"title":"Film quiz night","description":"Teams of up to four, questions on Ukrainian cinema.","categoryId":"2d8b4f6c-0e3a-4c5d-9f7b-9a4c6e8d0f03","venueId":"5a1c3e5f-7b9d-4f1a-8c3e-5f7a9b1d3e05","startsAt":"2026-10-25T19:00:00+03:00","endsAt":"2026-10-25T21:00:00+03:00","priceMin":300,"priceMax":700}]}},"required":["id"]},
    method: "put",
    pathTemplate: "/api/v1/events/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: "application/json",
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Events"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["cancelEvent", {
    name: "cancelEvent",
    title: "Cancel an event",
    description: `Cancel one of the organization’s own events. It stays readable with status \`cancelled\`; cancelling it again changes nothing. Needs a signed-in account; a guest token gets 401.
(Tags: Events)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Event id"}},"required":["id"]},
    method: "post",
    pathTemplate: "/api/v1/events/{id}/cancel",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Events"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["deleteEventPhoto", {
    name: "deleteEventPhoto",
    title: "Remove the cover of your event",
    description: `Remove the cover of one of the organization’s own events. Without a cover, nothing changes. Needs a signed-in account; a guest token gets 401.
(Tags: Events)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Event id"}},"required":["id"]},
    method: "delete",
    pathTemplate: "/api/v1/events/{id}/photo",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Events"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["saveEvent", {
    name: "saveEvent",
    title: "Save an event",
    description: `Add an event to the caller's saved events. Saving it again changes nothing. Needs a signed-in account; a guest token gets 401.
(Tags: Events)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Event id"}},"required":["id"]},
    method: "put",
    pathTemplate: "/api/v1/events/{id}/save",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Events"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["unsaveEvent", {
    name: "unsaveEvent",
    title: "Remove a saved event",
    description: `Remove an event from the caller's saved events. If it is not saved, nothing changes. Needs a signed-in account; a guest token gets 401.
(Tags: Events)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Event id"}},"required":["id"]},
    method: "delete",
    pathTemplate: "/api/v1/events/{id}/save",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Events"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["listSavedEvents", {
    name: "listSavedEvents",
    title: "List your saved events",
    description: `List the events the caller saved, the last saved first; cancelled and past ones stay in the list. Needs a signed-in account; a guest token gets 401.
(Tags: Events)`,
    inputSchema: {"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":20,"default":20,"description":"Items per page, at most 20"},"offset":{"type":["integer","null"],"minimum":0,"default":0,"description":"Items to skip"}}},
    method: "get",
    pathTemplate: "/api/v1/me/saved-events",
    executionParameters: [{"name":"limit","in":"query"},{"name":"offset","in":"query"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Events"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["getOrganization", {
    name: "getOrganization",
    title: "Get an organization’s page",
    description: `Get a verified organization as its page shows it: name, description, site, Instagram and logo. An organization that is not verified is not found. Needs an access token: a guest token or a signed-in account.
(Tags: Organizations)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"The organization’s id: `organizer.id` of its events"}},"required":["id"]},
    method: "get",
    pathTemplate: "/api/v1/organizations/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Organizations"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["listOrganizationEvents", {
    name: "listOrganizationEvents",
    title: "List an organization’s events",
    description: `List the published events of a verified organization that have not ended, soonest first, for its page. Needs an access token: a guest token or a signed-in account.
(Tags: Organizations)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"The organization’s id: `organizer.id` of its events"},"limit":{"type":"integer","minimum":1,"maximum":20,"default":20,"description":"Items per page, at most 20"},"offset":{"type":["integer","null"],"minimum":0,"default":0,"description":"Items to skip"}},"required":["id"]},
    method: "get",
    pathTemplate: "/api/v1/organizations/{id}/events",
    executionParameters: [{"name":"id","in":"path"},{"name":"limit","in":"query"},{"name":"offset","in":"query"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Organizations"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["getMyOrganization", {
    name: "getMyOrganization",
    title: "Get your organization request",
    description: `Get the caller’s organization request with its verification status: pending, verified or rejected. Only a verified organization can publish events. Needs a signed-in account; a guest token gets 401.
(Tags: Organizations)`,
    inputSchema: {"type":"object","properties":{}},
    method: "get",
    pathTemplate: "/api/v1/me/organization",
    executionParameters: [],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Organizations"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["requestOrganizationStatus", {
    name: "requestOrganizationStatus",
    title: "Request organization status",
    description: `Ask to become a verified organization with a name, a description and an official link. The request waits as pending until an administrator decides it. A pending request is replaced, and after a rejection the request can be sent again. The Instagram username is set apart, with \`setOrganizationInstagram\`. Needs a signed-in account; a guest token gets 401.
(Tags: Organizations)`,
    inputSchema: {"type":"object","properties":{"requestBody":{"type":"object","properties":{"name":{"type":"string","minLength":1,"maxLength":100,"description":"The organization’s name, as users will see it"},"description":{"type":"string","minLength":1,"maxLength":1000,"description":"What the organization does"},"officialLink":{"type":"string","maxLength":500,"format":"uri","description":"The organization’s official site or page, where an administrator can check it"}},"required":["name","description","officialLink"],"additionalProperties":false,"examples":[{"name":"Мистецький Арсенал","description":"Культурний комплекс у центрі Києва: виставки, концерти, лекції.","officialLink":"https://artarsenal.in.ua"}],"description":"The JSON request body."}}},
    method: "put",
    pathTemplate: "/api/v1/me/organization",
    executionParameters: [],
    requestBodyContentType: "application/json",
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Organizations"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["setOrganizationInstagram", {
    name: "setOrganizationInstagram",
    title: "Set your organization’s Instagram",
    description: `Set or clear the Instagram username of the caller’s organization, in any verification status. It is a public link, not checked by an administrator, so a verified organization stays verified and a pending request keeps waiting. Needs a signed-in account; a guest token gets 401.
(Tags: Organizations)`,
    inputSchema: {"type":"object","properties":{"requestBody":{"type":"object","properties":{"instagram":{"type":["string","null"],"maxLength":200,"description":"A username with or without \"@\", or an instagram.com profile link. Kept as the bare username (up to 30 letters, digits, underscores or single dots); one that does not fit is INVALID_SOCIAL_HANDLE. Null or empty: none"}},"required":["instagram"],"additionalProperties":false,"examples":[{"instagram":"@artarsenal"}],"description":"The JSON request body."}}},
    method: "put",
    pathTemplate: "/api/v1/me/organization/instagram",
    executionParameters: [],
    requestBodyContentType: "application/json",
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Organizations"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["deleteOrganizationLogo", {
    name: "deleteOrganizationLogo",
    title: "Remove your organization’s logo",
    description: `Remove the logo of the caller’s organization. Without a logo, nothing changes. Needs a signed-in account; a guest token gets 401.
(Tags: Organizations)`,
    inputSchema: {"type":"object","properties":{}},
    method: "delete",
    pathTemplate: "/api/v1/me/organization/logo",
    executionParameters: [],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Organizations"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["listMyVenues", {
    name: "listMyVenues",
    title: "List your organization’s venues",
    description: `List the venues the caller’s organization has added, by name. An organization publishes events only at its own venues. Empty for an account that is not an organization. Needs a signed-in account; a guest token gets 401.
(Tags: Venues)`,
    inputSchema: {"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":20,"default":20,"description":"Items per page, at most 20"},"offset":{"type":["integer","null"],"minimum":0,"default":0,"description":"Items to skip"}}},
    method: "get",
    pathTemplate: "/api/v1/me/venues",
    executionParameters: [{"name":"limit","in":"query"},{"name":"offset","in":"query"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Venues"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["createVenue", {
    name: "createVenue",
    title: "Add a venue",
    description: `Add a venue where the caller’s organization can publish events: a name, an address and its point on the map, which must be in Kyiv. Needs a signed-in account; a guest token gets 401.
(Tags: Venues)`,
    inputSchema: {"type":"object","properties":{"requestBody":{"type":"object","properties":{"name":{"type":"string","minLength":1,"maxLength":100,"description":"The venue’s name, as users will see it"},"address":{"type":"string","minLength":1,"maxLength":200,"description":"Street and building, as users will see it"},"location":{"type":"object","properties":{"lat":{"type":"number","minimum":-90,"maximum":90},"lng":{"type":"number","minimum":-180,"maximum":180}},"required":["lat","lng"],"additionalProperties":false,"description":"Where the venue’s map pin stands; must be in Kyiv"}},"required":["name","address","location"],"additionalProperties":false,"examples":[{"name":"Natalka Park lawn","address":"Naberezhno-Luhova St, Kyiv","location":{"lat":50.4825,"lng":30.5181}}],"description":"The JSON request body."}}},
    method: "post",
    pathTemplate: "/api/v1/me/venues",
    executionParameters: [],
    requestBodyContentType: "application/json",
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Venues"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["getMyVenue", {
    name: "getMyVenue",
    title: "Get one of your organization’s venues",
    description: `Get one of your organization’s venues. Needs a signed-in account; a guest token gets 401.
(Tags: Venues)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Venue id"}},"required":["id"]},
    method: "get",
    pathTemplate: "/api/v1/me/venues/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Venues"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["requestToJoinListing", {
    name: "requestToJoinListing",
    title: "Ask to join a listing",
    description: `"Хочу піти": ask the author of someone else’s active listing to go together. The author gets a \`listing_request\` notification. One request per listing; a second one is \`409 ALREADY_REQUESTED\`. Needs a signed-in account; a guest token gets 401.
(Tags: Listings)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Listing id"}},"required":["id"]},
    method: "post",
    pathTemplate: "/api/v1/listings/{id}/requests",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Listings"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["listMyListingRequests", {
    name: "listMyListingRequests",
    title: "List requests to join your listings",
    description: `Requests on the caller’s listings, pending first, newest first, with each requester’s public profile but no contacts. Pending requests on a removed listing are left out. Needs a signed-in account; a guest token gets 401.
(Tags: Listings)`,
    inputSchema: {"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":20,"default":20,"description":"Items per page, at most 20"},"offset":{"type":["integer","null"],"minimum":0,"default":0,"description":"Items to skip"}}},
    method: "get",
    pathTemplate: "/api/v1/me/listing-requests",
    executionParameters: [{"name":"limit","in":"query"},{"name":"offset","in":"query"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Listings"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["getListingRequest", {
    name: "getListingRequest",
    title: "Get a listing request",
    description: `One request, for its requester or the listing’s author, with both public profiles but no contacts. Needs a signed-in account; a guest token gets 401.
(Tags: Listings)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Listing request id"}},"required":["id"]},
    method: "get",
    pathTemplate: "/api/v1/listing-requests/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Listings"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["acceptListingRequest", {
    name: "acceptListingRequest",
    title: "Accept a request to join your listing",
    description: `The listing’s author accepts a pending request. The requester gets a \`listing_request_accepted\` notification, and both can read each other’s contacts with \`getListingRequestContacts\`. Needs a signed-in account; a guest token gets 401.
(Tags: Listings)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Listing request id"}},"required":["id"]},
    method: "post",
    pathTemplate: "/api/v1/listing-requests/{id}/accept",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Listings"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["declineListingRequest", {
    name: "declineListingRequest",
    title: "Decline a request to join your listing",
    description: `The listing’s author declines a pending request. The requester gets no notification. Needs a signed-in account; a guest token gets 401.
(Tags: Listings)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Listing request id"}},"required":["id"]},
    method: "post",
    pathTemplate: "/api/v1/listing-requests/{id}/decline",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Listings"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["getListingRequestContacts", {
    name: "getListingRequestContacts",
    title: "Get the contacts of an accepted listing request",
    description: `How to reach the other side, once the author accepted: the requester for the author, the author for the requester. Before that, and after a decline, the answer is \`404\`, as for a request that does not exist (SEC-001). An accepted request answers \`422\` until the caller has acknowledged the safety notice with \`acknowledgeSafetyNotice\` (SAFE-002). Needs a signed-in account; a guest token gets 401.
(Tags: Listings)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Listing request id"}},"required":["id"]},
    method: "get",
    pathTemplate: "/api/v1/listing-requests/{id}/contacts",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Listings"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["listListings", {
    name: "listListings",
    title: "Browse listings",
    description: `Browse listings: active "looking for company" posts from today on, soonest first. Needs a signed-in account; a guest token gets 401.
(Tags: Listings)`,
    inputSchema: {"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":20,"default":20,"description":"Items per page, at most 20"},"offset":{"type":["integer","null"],"minimum":0,"default":0,"description":"Items to skip"}}},
    method: "get",
    pathTemplate: "/api/v1/listings",
    executionParameters: [{"name":"limit","in":"query"},{"name":"offset","in":"query"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Listings"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["createListing", {
    name: "createListing",
    title: "Post a listing",
    description: `Post a listing. Needs a signed-in account; a guest token gets 401.
(Tags: Listings)`,
    inputSchema: {"type":"object","properties":{"requestBody":{"type":"object","properties":{"categoryId":{"type":"string","format":"uuid","description":"An active category from listCategories"},"eventId":{"type":"string","format":"uuid","description":"A catalog event the listing is about"},"title":{"type":"string","minLength":1,"maxLength":120,"description":"Title shown in the listing feed"},"description":{"type":"string","maxLength":2000,"description":"Can be empty"},"date":{"type":"string","format":"date","description":"The day, Kyiv time; today or later"},"place":{"type":"object","properties":{"name":{"type":"string","minLength":1,"maxLength":100,"description":"What the place is called, e.g. from reversePlace"},"address":{"type":"string","maxLength":200,"description":"May be empty"},"location":{"type":"object","properties":{"lat":{"type":"number","minimum":-90,"maximum":90,"description":"Latitude, WGS 84"},"lng":{"type":"number","minimum":-180,"maximum":180,"description":"Longitude, WGS 84"}},"required":["lat","lng"],"description":"Must be in Kyiv; otherwise PLACE_OUTSIDE_CITY"}},"required":["name","address","location"],"additionalProperties":false,"description":"Where to meet, picked on the map; all of name, address and location, or omitted"}},"required":["categoryId","title","description","date"],"additionalProperties":false,"examples":[{"categoryId":"1c7a3e5b-9d2f-4b4c-8e6a-8f3b5d7c9e02","eventId":"a7d4e0b2-1c3f-4b5a-8e9d-0f2c4b6a8d1e","title":"Looking for company for the Arsenal exhibition","description":"Planning to go in the evening, happy to grab a coffee after.","date":"2026-10-20","place":{"name":"Мистецький Арсенал","address":"вулиця Лаврська, 10-12, Печерський район","location":{"lat":50.4357,"lng":30.5555}}}],"description":"The JSON request body."}}},
    method: "post",
    pathTemplate: "/api/v1/listings",
    executionParameters: [],
    requestBodyContentType: "application/json",
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Listings"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["getListing", {
    name: "getListing",
    title: "Get a listing",
    description: `Get one active listing with its author and category. Needs a signed-in account; a guest token gets 401.
(Tags: Listings)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Listing id"}},"required":["id"]},
    method: "get",
    pathTemplate: "/api/v1/listings/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Listings"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["deleteListing", {
    name: "deleteListing",
    title: "Remove your listing",
    description: `Remove your listing. Needs a signed-in account; a guest token gets 401.
(Tags: Listings)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Listing id"}},"required":["id"]},
    method: "delete",
    pathTemplate: "/api/v1/listings/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Listings"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["deleteListingPhoto", {
    name: "deleteListingPhoto",
    title: "Remove the photo of your listing",
    description: `Remove the photo of the caller’s own listing. Without a photo, nothing changes. Needs a signed-in account; a guest token gets 401.
(Tags: Listings)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Listing id"}},"required":["id"]},
    method: "delete",
    pathTemplate: "/api/v1/listings/{id}/photo",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Listings"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["likeListing", {
    name: "likeListing",
    title: "Like a listing",
    description: `Like an active listing, the caller’s own too. Liking it again changes nothing. Returns the like count and whether the caller likes it. Needs a signed-in account; a guest token gets 401.
(Tags: Listings)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Listing id"}},"required":["id"]},
    method: "put",
    pathTemplate: "/api/v1/listings/{id}/like",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Listings"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["unlikeListing", {
    name: "unlikeListing",
    title: "Take back a like",
    description: `Take back the caller’s like of an active listing. Without a like, nothing changes. Returns the like count and whether the caller likes it. Needs a signed-in account; a guest token gets 401.
(Tags: Listings)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Listing id"}},"required":["id"]},
    method: "delete",
    pathTemplate: "/api/v1/listings/{id}/like",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Listings"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["reversePlace", {
    name: "reversePlace",
    title: "Name a point on the map",
    description: `Say what is at a point the place picker of a listing settles on: the place or the building, and its address. Answers come from OpenStreetMap (© OpenStreetMap contributors, ODbL), by default at most one request every two seconds for the whole server; recent points are answered from memory. Each account may ask 30 times a minute by default (\`429 RATE_LIMITED\` with \`Retry-After\` beyond that). Needs a signed-in account; a guest token gets 401.
(Tags: Listings)`,
    inputSchema: {"type":"object","properties":{"lat":{"type":"number","minimum":-90,"maximum":90,"description":"Latitude of the map centre"},"lng":{"type":"number","minimum":-180,"maximum":180,"description":"Longitude of the map centre"}},"required":["lat","lng"]},
    method: "get",
    pathTemplate: "/api/v1/places/reverse",
    executionParameters: [{"name":"lat","in":"query"},{"name":"lng","in":"query"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Listings"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["searchPlaces", {
    name: "searchPlaces",
    title: "Find a place for a listing by name or address",
    description: `Search the place picker of a listing: catalog venues whose name or address contains the text, then places and addresses in Kyiv from OpenStreetMap (© OpenStreetMap contributors, ODbL), 10 at most. OpenStreetMap is asked by default at most once every two seconds for the whole server, and the same text is answered from memory for an hour. Each account may search 30 times a minute by default, counted apart from \`reversePlace\` (\`429 RATE_LIMITED\` with \`Retry-After\` beyond that). Needs a signed-in account; a guest token gets 401.
(Tags: Listings)`,
    inputSchema: {"type":"object","properties":{"q":{"type":"string","minLength":2,"maxLength":100,"description":"What the user typed: a place, a venue or an address, 2 characters or more"}},"required":["q"]},
    method: "get",
    pathTemplate: "/api/v1/places/search",
    executionParameters: [{"name":"q","in":"query"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Listings"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["applyToEvent", {
    name: "applyToEvent",
    title: "Ask for a match at an event",
    description: `Join the matching pool of the event with the answers to the matching questions. A single-day event has one session; for an event that runs on several days, \`dates\` lists the days the user can go, and a match lists the days both users share. The answer says when the next matching round runs, or that a match is proposed at once. Needs a signed-in account; a guest token gets 401.
(Tags: Matching)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Event id"},"requestBody":{"type":"object","properties":{"dates":{"type":"array","items":{"type":"string","format":"date"},"minItems":1,"maxItems":366,"description":"The Kyiv days the user can go on, any one of which suits them; needed only for an event that runs on several days. Each lies within the catalog window: today and the next 28 days"},"desiredCompany":{"type":"string","enum":["friends","dating","company"],"description":"What kind of company the user is looking for at this event"},"afterEventPlans":{"type":"array","items":{"type":"string","enum":["walk","coffee","dinner"],"description":"Something to do together after the event"},"maxItems":3,"description":"What the user would do together after the event; an empty list means only the event"},"preferredGender":{"type":"string","enum":["any","female","male"],"default":"any","description":"Whom the user wants to go with; matching pairs two users only if each fits the other’s preferences"},"ageMin":{"type":"integer","minimum":18,"maximum":120,"default":18,"description":"The youngest age of whom the user wants to go with, 18 or more"},"ageMax":{"type":["integer","null"],"minimum":18,"maximum":120,"default":null,"description":"The oldest age of whom the user wants to go with, at least ageMin; null or left out: no upper bound"}},"required":["desiredCompany","afterEventPlans"],"additionalProperties":false,"examples":[{"desiredCompany":"company","afterEventPlans":["walk","coffee"],"preferredGender":"any","ageMin":20,"ageMax":30}],"description":"The JSON request body."}},"required":["id"]},
    method: "post",
    pathTemplate: "/api/v1/events/{id}/applications",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: "application/json",
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Matching"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["listMyApplications", {
    name: "listMyApplications",
    title: "List your applications",
    description: `The caller’s active applications (in the pool, paired or paused), and those that found no match until the caller dismisses them; soonest first day first. Needs a signed-in account; a guest token gets 401.
(Tags: Matching)`,
    inputSchema: {"type":"object","properties":{}},
    method: "get",
    pathTemplate: "/api/v1/me/applications",
    executionParameters: [],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Matching"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["getApplication", {
    name: "getApplication",
    title: "Get one of your applications",
    description: `Get one of the caller’s applications, whatever its status. Needs a signed-in account; a guest token gets 401.
(Tags: Matching)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Application id"}},"required":["id"]},
    method: "get",
    pathTemplate: "/api/v1/applications/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Matching"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["withdrawApplication", {
    name: "withdrawApplication",
    title: "Leave the matching pool",
    description: `Withdraw one of the caller’s applications; withdrawing it again changes nothing. A proposal still waiting for an answer is cancelled, and the other user returns to the pool. The caller can apply to the same event again later. Needs a signed-in account; a guest token gets 401.
(Tags: Matching)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Application id"}},"required":["id"]},
    method: "post",
    pathTemplate: "/api/v1/applications/{id}/withdraw",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Matching"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["resumeApplication", {
    name: "resumeApplication",
    title: "Continue matching after an unanswered proposal",
    description: `Put one of the caller’s paused applications back in the matching pool: the answer to "continue matching?" after a proposal the caller left unanswered. It may be matched at once, or end with no match when none of its days takes applications any more. Resuming an application already in the pool or paired changes nothing. Needs a signed-in account; a guest token gets 401.
(Tags: Matching)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Application id"}},"required":["id"]},
    method: "post",
    pathTemplate: "/api/v1/applications/{id}/resume",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Matching"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["dismissApplication", {
    name: "dismissApplication",
    title: "Dismiss an application with no match",
    description: `Take one of the caller’s applications that found no match by its cutoff out of \`listMyApplications\`. Dismissing it again changes nothing; \`getApplication\` still returns it. Needs a signed-in account; a guest token gets 401.
(Tags: Matching)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Application id"}},"required":["id"]},
    method: "post",
    pathTemplate: "/api/v1/applications/{id}/dismiss",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Matching"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["listMyMatches", {
    name: "listMyMatches",
    title: "List your matches",
    description: `The caller’s proposals still waiting for answers and their mutual matches, soonest shared day first. A proposal past its \`validUntil\` shows as \`expired\`. Needs a signed-in account; a guest token gets 401.
(Tags: Matching)`,
    inputSchema: {"type":"object","properties":{}},
    method: "get",
    pathTemplate: "/api/v1/me/matches",
    executionParameters: [],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Matching"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["getMatch", {
    name: "getMatch",
    title: "Get one of your matches",
    description: `One of the caller’s matches, whatever its status, with the other user’s profile but no contacts. Needs a signed-in account; a guest token gets 401.
(Tags: Matching)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Match id"}},"required":["id"]},
    method: "get",
    pathTemplate: "/api/v1/matches/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Matching"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["acceptMatch", {
    name: "acceptMatch",
    title: "Accept a proposed match",
    description: `Accept the proposal. Once the other user accepts too, the match is \`mutual\` and both see the contacts. Accepting again changes nothing. Needs a signed-in account; a guest token gets 401.
(Tags: Matching)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Match id"}},"required":["id"]},
    method: "post",
    pathTemplate: "/api/v1/matches/{id}/accept",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Matching"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["declineMatch", {
    name: "declineMatch",
    title: "Decline a proposed match",
    description: `Decline the proposal, even after accepting it. Both users return to the pool and are never proposed to each other again at this event. Declining again changes nothing; a mutual match can no longer be declined. Needs a signed-in account; a guest token gets 401.
(Tags: Matching)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Match id"}},"required":["id"]},
    method: "post",
    pathTemplate: "/api/v1/matches/{id}/decline",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Matching"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["getMatchContacts", {
    name: "getMatchContacts",
    title: "Get the contacts of a mutual match",
    description: `How to reach the other user, once both accepted. Before that, and for a match that did not go ahead, the answer is \`404\`, as for a match that does not exist (SEC-001). A mutual match answers \`422\` until the caller has acknowledged the safety notice with \`acknowledgeSafetyNotice\` (SAFE-002). Needs a signed-in account; a guest token gets 401.
(Tags: Matching)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Match id"}},"required":["id"]},
    method: "get",
    pathTemplate: "/api/v1/matches/{id}/contacts",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Matching"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["adminListOrganizations", {
    name: "adminListOrganizations",
    title: "List organization requests",
    description: `List organization requests: pending ones first, oldest first, then the verified, rejected and revoked ones. Filter them by name or status. Needs an administrator account; other accounts get 404.
(Tags: Organizations)`,
    inputSchema: {"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":20,"default":20,"description":"Items per page, at most 20"},"offset":{"type":["integer","null"],"minimum":0,"default":0,"description":"Items to skip"},"search":{"type":"string","minLength":1,"maxLength":100,"description":"Part of the organization’s name, in any case"},"status":{"type":"string","enum":["pending","verified","rejected","revoked"],"description":"Only organizations in this status"}}},
    method: "get",
    pathTemplate: "/api/v1/admin/organizations",
    executionParameters: [{"name":"limit","in":"query"},{"name":"offset","in":"query"},{"name":"search","in":"query"},{"name":"status","in":"query"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Organizations"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["adminGetOrganization", {
    name: "adminGetOrganization",
    title: "Get an organization request",
    description: `Get the organization request of one account, in any status, with the account that sent it. Needs an administrator account; other accounts get 404.
(Tags: Organizations)`,
    inputSchema: {"type":"object","properties":{"accountId":{"type":"string","format":"uuid","description":"Account id of the organization"}},"required":["accountId"]},
    method: "get",
    pathTemplate: "/api/v1/admin/organizations/{accountId}",
    executionParameters: [{"name":"accountId","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Organizations"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["adminApproveOrganization", {
    name: "adminApproveOrganization",
    title: "Verify an organization",
    description: `Approve a pending request: the organization becomes verified and can publish events. The administrator and the time are recorded. Needs an administrator account; other accounts get 404.
(Tags: Organizations)`,
    inputSchema: {"type":"object","properties":{"accountId":{"type":"string","format":"uuid","description":"Account id of the organization"}},"required":["accountId"]},
    method: "post",
    pathTemplate: "/api/v1/admin/organizations/{accountId}/approve",
    executionParameters: [{"name":"accountId","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Organizations"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["adminRejectOrganization", {
    name: "adminRejectOrganization",
    title: "Reject an organization request",
    description: `Reject a pending request. The account can send the request again. Needs an administrator account; other accounts get 404.
(Tags: Organizations)`,
    inputSchema: {"type":"object","properties":{"accountId":{"type":"string","format":"uuid","description":"Account id of the organization"}},"required":["accountId"]},
    method: "post",
    pathTemplate: "/api/v1/admin/organizations/{accountId}/reject",
    executionParameters: [{"name":"accountId","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Organizations"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["adminListReportCases", {
    name: "adminListReportCases",
    title: "List report cases",
    description: `List report cases, oldest first: one case per reported user or listing, with the number of reports. Open cases by default; \`status=resolved\` lists the resolved ones. Needs an administrator account; other accounts get 404.
(Tags: Moderation)`,
    inputSchema: {"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":20,"default":20,"description":"Items per page, at most 20"},"offset":{"type":["integer","null"],"minimum":0,"default":0,"description":"Items to skip"},"status":{"type":"string","enum":["open","resolved"],"default":"open","description":"open (the default) or resolved"}}},
    method: "get",
    pathTemplate: "/api/v1/admin/report-cases",
    executionParameters: [{"name":"limit","in":"query"},{"name":"offset","in":"query"},{"name":"status","in":"query"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Moderation"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["adminGetReportCase", {
    name: "adminGetReportCase",
    title: "Get a report case",
    description: `Get a report case with every report in it: who reported, the reason and the comment. A listing case shows the listing, also after it was removed. Needs an administrator account; other accounts get 404.
(Tags: Moderation)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Report case id"}},"required":["id"]},
    method: "get",
    pathTemplate: "/api/v1/admin/report-cases/{id}",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Moderation"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["adminBanReportedUser", {
    name: "adminBanReportedUser",
    title: "Ban the reported user",
    description: `Ban the user the case is about and resolve the case. Every session of the user ends at once: their next request gets 401, and they cannot sign in again. Their listings leave the feed, their organization is revoked and its events are cancelled, and their applications and matches are cancelled. On a case already resolved as banned, the ban is applied again, so a ban that failed halfway can be retried. Needs an administrator account; other accounts get 404.
(Tags: Moderation)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Report case id"}},"required":["id"]},
    method: "post",
    pathTemplate: "/api/v1/admin/report-cases/{id}/ban",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Moderation"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["adminRemoveReportedListing", {
    name: "adminRemoveReportedListing",
    title: "Remove the reported listing",
    description: `Remove the listing a listing case is about and resolve the case as \`removed\`. The listing leaves the feed and its page answers 404, as after the author deletes it. On a case already resolved as removed, the removal is applied again, so a removal that failed halfway can be retried. Needs an administrator account; other accounts get 404.
(Tags: Moderation)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Report case id"}},"required":["id"]},
    method: "post",
    pathTemplate: "/api/v1/admin/report-cases/{id}/remove-listing",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Moderation"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["adminDismissReportCase", {
    name: "adminDismissReportCase",
    title: "Dismiss a report case",
    description: `Resolve the case without action, when the reports turn out to be unfounded. Needs an administrator account; other accounts get 404.
(Tags: Moderation)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Report case id"}},"required":["id"]},
    method: "post",
    pathTemplate: "/api/v1/admin/report-cases/{id}/dismiss",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Moderation"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["createReport", {
    name: "createReport",
    title: "Report a user or a listing",
    description: `Report a user by username, or someone else’s listing by its id, with a reason and an optional comment. Administrators review it; repeated reports on one user or one listing are grouped into one case. The reporter gets no details about the case, and a report on a banned user is accepted the same way but not stored. Needs a signed-in account; a guest token gets 401.
(Tags: Moderation)`,
    inputSchema: {"type":"object","properties":{"requestBody":{"type":"object","properties":{"username":{"type":"string","minLength":1,"maxLength":50,"description":"Username of the user being reported, as their profile shows it; send this or listingId"},"listingId":{"type":"string","format":"uuid","description":"Id of the listing being reported; send this or username"},"reason":{"type":"string","enum":["offensive_messages","no_show","fake_profile","unsafe_behaviour","other"],"description":"offensive_messages, no_show (did not come and did not warn), fake_profile, unsafe_behaviour (dangerous behaviour) or other"},"comment":{"type":"string","maxLength":1000,"description":"What happened, in the reporter’s words"}},"required":["reason"],"additionalProperties":false,"description":"A report on a user (username) or on a listing (listingId), never both","examples":[{"username":"olena_k","reason":"no_show","comment":"We agreed to meet at the entrance; she did not come and did not answer."}]}}},
    method: "post",
    pathTemplate: "/api/v1/reports",
    executionParameters: [],
    requestBodyContentType: "application/json",
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Moderation"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["listMyNotifications", {
    name: "listMyNotifications",
    title: "List your notifications",
    description: `The caller’s inbox, newest first, read and unread alike. Needs a signed-in account; a guest token gets 401.
(Tags: Notifications)`,
    inputSchema: {"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":20,"default":20,"description":"Items per page, at most 20"},"offset":{"type":["integer","null"],"minimum":0,"default":0,"description":"Items to skip"}}},
    method: "get",
    pathTemplate: "/api/v1/me/notifications",
    executionParameters: [{"name":"limit","in":"query"},{"name":"offset","in":"query"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Notifications"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["readNotification", {
    name: "readNotification",
    title: "Mark a notification read",
    description: `Mark one of the caller’s notifications read. Marking it again changes nothing and keeps \`readAt\`. Needs a signed-in account; a guest token gets 401.
(Tags: Notifications)`,
    inputSchema: {"type":"object","properties":{"id":{"type":"string","format":"uuid","description":"Notification id"}},"required":["id"]},
    method: "post",
    pathTemplate: "/api/v1/notifications/{id}/read",
    executionParameters: [{"name":"id","in":"path"}],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Notifications"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["listInterests", {
    name: "listInterests",
    title: "List the interests users can pick",
    description: `List the fixed set of interests users can pick for their profile, group by group and then by name; their ids go in interestIds. Needs a signed-in account; a guest token gets 401.
(Tags: Interests)`,
    inputSchema: {"type":"object","properties":{}},
    method: "get",
    pathTemplate: "/api/v1/interests",
    executionParameters: [],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Interests"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["getMyProfile", {
    name: "getMyProfile",
    title: "Get your profile",
    description: `Get the caller’s own profile with the age computed from the account’s date of birth. \`isComplete\` is true once a communication format, at least one interest and at least one linked account are set. Needs a signed-in account; a guest token gets 401.
(Tags: Profiles)`,
    inputSchema: {"type":"object","properties":{}},
    method: "get",
    pathTemplate: "/api/v1/me/profile",
    executionParameters: [],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Profiles"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["createMyProfile", {
    name: "createMyProfile",
    title: "Start your profile",
    description: `First onboarding step: create the caller’s profile with a username and a display name. Every later step is \`updateMyProfile\` and \`replaceMyInterests\`. Needs a signed-in account; a guest token gets 401.
(Tags: Profiles)`,
    inputSchema: {"type":"object","properties":{"requestBody":{"type":"object","properties":{"username":{"type":"string","pattern":"^[A-Za-z0-9][A-Za-z0-9._]{2,29}$","description":"Unique, case-insensitive; 3 to 30 letters, digits, dots or underscores"},"displayName":{"type":"string","minLength":1,"maxLength":50,"description":"The name other users see"}},"required":["username","displayName"],"additionalProperties":false,"description":"The first onboarding step; everything else is added with PATCH","examples":[{"username":"olena_k","displayName":"Olena"}]}}},
    method: "post",
    pathTemplate: "/api/v1/me/profile",
    executionParameters: [],
    requestBodyContentType: "application/json",
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Profiles"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["updateMyProfile", {
    name: "updateMyProfile",
    title: "Edit your profile",
    description: `Change the caller’s profile: any of displayName, username, description, occupation, communicationFormat and sharePhone; only the fields sent change. Used for every later onboarding step and for the edit screen. Needs a signed-in account; a guest token gets 401.
(Tags: Profiles)`,
    inputSchema: {"type":"object","properties":{"requestBody":{"type":"object","properties":{"displayName":{"type":"string","minLength":1,"maxLength":50,"description":"The name other users see"},"username":{"type":"string","pattern":"^[A-Za-z0-9][A-Za-z0-9._]{2,29}$","description":"Unique, case-insensitive; 3 to 30 letters, digits, dots or underscores"},"description":{"type":"string","maxLength":500,"description":"Free text about the user; can be empty"},"occupation":{"type":"string","maxLength":100,"description":"What the user does, e.g. their studies or work; can be empty"},"communicationFormat":{"type":"string","enum":["friends","dating","company"],"description":"What the user is looking for when they go to an event"},"gender":{"type":"string","enum":["female","male","other"],"description":"The user’s gender; `other` comes with `genderDescription`, the user’s own words for it"},"genderDescription":{"type":"string","minLength":1,"maxLength":50,"description":"The user’s own words for the gender `other`; required with it and refused with any other gender"},"sharePhone":{"type":"boolean","description":"Whether the phone number is revealed on a mutual match"}},"additionalProperties":false,"description":"Only the fields to change; at least one","examples":[{"communicationFormat":"friends"}]}}},
    method: "patch",
    pathTemplate: "/api/v1/me/profile",
    executionParameters: [],
    requestBodyContentType: "application/json",
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Profiles"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":false,"openWorldHint":true}
  }],
  ["replaceMyInterests", {
    name: "replaceMyInterests",
    title: "Set your interests",
    description: `Replace the whole set of the caller’s interests with the given ids; an empty list clears it. Needs a signed-in account; a guest token gets 401.
(Tags: Profiles)`,
    inputSchema: {"type":"object","properties":{"requestBody":{"type":"object","properties":{"interestIds":{"type":"array","items":{"type":"string","format":"uuid"},"maxItems":30,"description":"Ids from listInterests; the whole set is replaced, so an empty list clears it"}},"required":["interestIds"],"additionalProperties":false,"examples":[{"interestIds":["b1d2c3e4-5f60-4a71-8b82-1a2b3c4d5e01"]}],"description":"The JSON request body."}}},
    method: "put",
    pathTemplate: "/api/v1/me/profile/interests",
    executionParameters: [],
    requestBodyContentType: "application/json",
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Profiles"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["replaceMyLinkedAccounts", {
    name: "replaceMyLinkedAccounts",
    title: "Set your networks",
    description: `Replace the whole set of networks (Telegram, Instagram, …) a mutual match sees, at most one per app. At least one is required, since the phone number can be hidden or missing. Needs a signed-in account; a guest token gets 401.
(Tags: Profiles)`,
    inputSchema: {"type":"object","properties":{"requestBody":{"type":"object","properties":{"linkedAccounts":{"type":"array","items":{"type":"object","properties":{"network":{"type":"string","enum":["telegram","instagram","whatsapp","tiktok","facebook"],"description":"A social network whose handle a mutual match sees"},"username":{"type":"string","maxLength":200,"description":"A nickname with or without \"@\", or a profile link; for WhatsApp, a phone number. Kept as the bare handle; one that does not fit is INVALID_SOCIAL_HANDLE"}},"required":["network","username"],"additionalProperties":false},"maxItems":5,"description":"The whole set, at most one per social network; an empty list is CONTACT_REQUIRED, since a mutual match needs a contact"}},"required":["linkedAccounts"],"additionalProperties":false,"examples":[{"linkedAccounts":[{"network":"telegram","username":"@olena_k"}]}],"description":"The JSON request body."}}},
    method: "put",
    pathTemplate: "/api/v1/me/profile/linked-accounts",
    executionParameters: [],
    requestBodyContentType: "application/json",
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Profiles"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["acknowledgeSafetyNotice", {
    name: "acknowledgeSafetyNotice",
    title: "Acknowledge the safety notice",
    description: `Record that the caller read the safety notice the app shows on a mutual match (FR-032): \`safetyNotice\` becomes \`acknowledged\`, or \`hidden\` with \`dontShowAgain\`. Until the first acknowledgment, \`getMatchContacts\` holds the contacts back. Needs a signed-in account; a guest token gets 401.
(Tags: Profiles)`,
    inputSchema: {"type":"object","properties":{"requestBody":{"type":"object","properties":{"dontShowAgain":{"type":"boolean","description":"True when the user ticked \"don’t show again\"; false keeps showing it on the next matches"}},"required":["dontShowAgain"],"additionalProperties":false,"examples":[{"dontShowAgain":false}],"description":"The JSON request body."}}},
    method: "post",
    pathTemplate: "/api/v1/me/profile/safety-notice",
    executionParameters: [],
    requestBodyContentType: "application/json",
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Profiles"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true}
  }],
  ["deleteMyPhoto", {
    name: "deleteMyPhoto",
    title: "Delete your photo",
    description: `Remove the caller’s avatar; the initial is shown instead. Without a photo, nothing changes. Needs a signed-in account; a guest token gets 401.
(Tags: Profiles)`,
    inputSchema: {"type":"object","properties":{}},
    method: "delete",
    pathTemplate: "/api/v1/me/profile/photo",
    executionParameters: [],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Profiles"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["deleteMyCover", {
    name: "deleteMyCover",
    title: "Delete your cover",
    description: `Remove the caller’s cover; the default gradient is shown instead. Without a cover, nothing changes. Needs a signed-in account; a guest token gets 401.
(Tags: Profiles)`,
    inputSchema: {"type":"object","properties":{}},
    method: "delete",
    pathTemplate: "/api/v1/me/profile/cover",
    executionParameters: [],
    requestBodyContentType: undefined,
    securityRequirements: [{"bearerAuth":[]}],
    tags: ["Profiles"],
    deprecated: false,
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":true}
  }],
  ["getHealth", {
    name: "getHealth",
    title: "Check that the API and its database are up",
    description: `Checks that the API is running and that its database answers within 2 s. \`200\` while it is healthy; \`503\` with the dependency that is down in \`checks\`. No access token needed.
(Tags: System)`,
    inputSchema: {"type":"object","properties":{}},
    method: "get",
    pathTemplate: "/health",
    executionParameters: [],
    requestBodyContentType: undefined,
    securityRequirements: [],
    tags: ["System"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
  ["getAppVersion", {
    name: "getAppVersion",
    title: "Get the oldest app version still served",
    description: `The phone app asks this at launch and, when its own version is older, shows the update screen instead of loading (FR-033). Set by \`MIN_APP_VERSION\`. No access token needed.
(Tags: System)`,
    inputSchema: {"type":"object","properties":{}},
    method: "get",
    pathTemplate: "/api/v1/app-version",
    executionParameters: [],
    requestBodyContentType: undefined,
    securityRequirements: [],
    tags: ["System"],
    deprecated: false,
    annotations: {"readOnlyHint":true,"openWorldHint":true}
  }],
]);

/**
 * Security schemes from the OpenAPI spec
 */
const securitySchemes =   {
    "bearerAuth": {
      "type": "http",
      "scheme": "bearer",
      "bearerFormat": "JWT",
      "description": "An access token from `/api/v1/auth/sign-in` or `/api/v1/auth/verify`, or a guest token from `/api/v1/auth/guest` for catalog reads."
    }
  };

/** Compiled JSON Schema validators, created on first use and cached by key. */
const schemaValidators = new Map<string, Validator>();

/**
 * Returns the cached validator for a schema (JSON Schema 2020-12, all errors).
 * The validator gets its own copy because compiling annotates the schema object.
 */
function getSchemaValidator(key: string, schema: unknown): Validator {
    let validator = schemaValidators.get(key);
    if (!validator) {
        const compiled = typeof schema === 'boolean' ? schema : structuredClone(schema ?? {});
        validator = new Validator(compiled as any, '2020-12', false);
        schemaValidators.set(key, validator);
    }
    return validator;
}

/** Keywords whose errors only repeat that a nested value failed. */
const SUMMARY_KEYWORDS = new Set([
    'properties', 'patternProperties', 'additionalProperties', 'unevaluatedProperties',
    'items', 'prefixItems', 'additionalItems', 'unevaluatedItems', 'contains',
    'dependentSchemas', 'propertyNames', '$ref', '$recursiveRef', '$dynamicRef',
]);

/**
 * Readable text for one validation error. Exclusive bounds are reworded because
 * @cfworker/json-schema reports a value equal to the bound as, for example,
 * "1 is less than 1."
 */
function schemaErrorText(e: OutputUnit): string {
    if (e.keyword === 'false') return 'Not allowed by the schema.';
    if (e.keyword === 'exclusiveMinimum' || e.keyword === 'exclusiveMaximum') {
        const bound = /(?:than|to) (\S+)\.$/.exec(e.error)?.[1];
        if (bound !== undefined) {
            return `must be ${e.keyword === 'exclusiveMinimum' ? 'greater' : 'less'} than ${bound}.`;
        }
    }
    return e.error;
}

/**
 * Formats validation errors as "<location>: <message>" joined with "; ",
 * dropping summaries that only repeat a more specific error.
 */
function formatSchemaErrors(errors: OutputUnit[]): string {
    const location = (pointer: string) => (pointer === '#' || pointer === '' ? '(root)' : pointer.replace(/^#/, ''));
    const isUnder = (pointer: string, parent: string) => pointer === parent || pointer.startsWith(parent + '/');
    const specific = errors.filter((e) => !SUMMARY_KEYWORDS.has(e.keyword) && e.keyword !== 'false');
    const kept = errors.filter((e) => {
        if (SUMMARY_KEYWORDS.has(e.keyword)) {
            return !specific.some((other) => isUnder(other.instanceLocation, e.instanceLocation));
        }
        if (e.keyword === 'false') {
            // "false" schemas reject any value, e.g. a property additionalProperties forbids.
            return !specific.some((other) => other.instanceLocation === e.instanceLocation);
        }
        return true;
    });
    const messages: string[] = [];
    for (const e of kept.length > 0 ? kept : errors) {
        const message = `${location(e.instanceLocation)}: ${schemaErrorText(e)}`;
        if (!messages.includes(message)) messages.push(message);
    }
    return messages.join('; ');
}

/**
 * Validates a structured result against the tool's declared output schema.
 * Returns a readable error message, or null when it conforms.
 */
function validateToolOutput(toolName: string, outputSchema: unknown, value: unknown): string | null {
    const result = getSchemaValidator(`output:${toolName}`, outputSchema).validate(value);
    return result.valid ? null : formatSchemaErrors(result.errors);
}

/**
 * Validates tool arguments against the tool's input schema. Returns a readable
 * error message, or null when they are valid. Arguments are never modified:
 * schema defaults are not injected.
 */
function validateToolArguments(toolName: string, inputSchema: unknown, args: unknown): string | null {
    const result = getSchemaValidator(`input:${toolName}`, inputSchema).validate(args);
    return result.valid ? null : `Invalid arguments for tool '${toolName}': ${formatSchemaErrors(result.errors)}`;
}

/**
 * Base URL for one operation. Without an operation or path-item server this is
 * the configured base URL (API_BASE_URL, else the spec's root server). An
 * absolute operation/path-item server is used as is, even when API_BASE_URL is
 * set; a relative one resolves against the configured base URL ("v2" appends a
 * segment, "/v2" replaces the path).
 */
function resolveOperationBaseUrl(serverUrl: string | undefined, baseUrl: string): string {
    if (!serverUrl) return baseUrl;
    const isAbsolute = (url: string) => /^[a-z][a-z0-9+.-]*:\/\//i.test(url);
    if (isAbsolute(serverUrl)) return serverUrl.replace(/\/+$/, '');
    if (isAbsolute(baseUrl)) {
        return new URL(serverUrl, baseUrl.replace(/\/*$/, '/')).href.replace(/\/+$/, '');
    }
    // Both relative: join the paths.
    if (serverUrl.startsWith('/')) return serverUrl.replace(/\/+$/, '');
    return `${baseUrl.replace(/\/+$/, '')}/${serverUrl}`.replace(/\/+$/, '');
}

/**
 * Creates a fresh MCP server instance with the tool handlers registered.
 * Transports call this once per request, connection or era probe: an SDK server
 * instance serves exactly one transport, and the same factory backs both the
 * 2026-07-28 and 2025-era protocols.
 */
export function createServer(): Server {
  const server = new Server(
      { name: SERVER_NAME, version: SERVER_VERSION },
      { capabilities: { tools: {} }, instructions: SERVER_INSTRUCTIONS }
  );

server.setRequestHandler('tools/list', async () => {
  const toolsForClient: Tool[] = Array.from(toolDefinitionMap.values()).map(def => ({
    name: def.name,
    ...(def.title !== undefined && { title: def.title }),
    description: def.description,
    inputSchema: def.inputSchema,
    ...(def.outputSchema !== undefined && { outputSchema: def.outputSchema }),
    annotations: def.annotations
  }));
  return { tools: toolsForClient };
});


server.setRequestHandler('tools/call', async (request: CallToolRequest): Promise<CallToolResult> => {
  const { name: toolName, arguments: toolArgs } = request.params;
  const toolDefinition = toolDefinitionMap.get(toolName);
  if (!toolDefinition) {
    // An unknown tool is a protocol error (JSON-RPC -32602), not a tool result.
    console.error(`Error: Unknown tool requested: ${toolName}`);
    throw new ProtocolError(ProtocolErrorCode.InvalidParams, `Unknown tool: ${toolName}`);
  }
  return await executeApiTool(toolName, toolDefinition, toolArgs ?? {}, securitySchemes);
});

  return server;
}


/**
 * Type definition for cached OAuth tokens
 */
interface TokenCacheEntry {
    token: string;
    expiresAt: number;
}

/**
 * Declare global __oauthTokenCache property for TypeScript
 */
declare global {
    var __oauthTokenCache: Record<string, TokenCacheEntry> | undefined;
}

/**
 * Acquires an OAuth2 token with the client credentials grant, or with the resource
 * owner password grant for schemes that declare only a password flow
 * 
 * @param schemeName Name of the security scheme
 * @param scheme OAuth2 security scheme
 * @param requiredScopes Scopes declared by the operation's security requirement
 * @returns Acquired token or null if unable to acquire
 */
async function acquireOAuth2Token(schemeName: string, scheme: any, requiredScopes: string[] = []): Promise<string | null | undefined> {
    try {
        // Check if we have the necessary credentials (resolved per-scheme at runtime)
        const clientId = process.env[`OAUTH_CLIENT_ID_${schemeName.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`];
        const clientSecret = process.env[`OAUTH_CLIENT_SECRET_${schemeName.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`];
        const configuredScopes = process.env[`OAUTH_SCOPES_${schemeName.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`];
        // An explicit OAUTH_SCOPES_<SCHEME> wins; otherwise request the scopes the
        // operation's security requirement declares (issue #81).
        const scopes = configuredScopes || (requiredScopes.length > 0 ? requiredScopes.join(' ') : '');

        // A client credentials flow wins; otherwise a password flow requests a token
        // with the resource owner's username and password.
        const usePasswordGrant = !scheme.flows?.clientCredentials && Boolean(scheme.flows?.password);
        const username = usePasswordGrant ? process.env[`OAUTH_USERNAME_${schemeName.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`] : undefined;
        const password = usePasswordGrant ? process.env[`OAUTH_PASSWORD_${schemeName.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`] : undefined;

        if (usePasswordGrant) {
            if (!username || !password) {
                console.error(`Missing username or password for OAuth2 scheme '${schemeName}'`);
                return null;
            }
        } else if (!clientId || !clientSecret) {
            console.error(`Missing client credentials for OAuth2 scheme '${schemeName}'`);
            return null;
        }
        
        // Initialize token cache if needed
        if (typeof global.__oauthTokenCache === 'undefined') {
            global.__oauthTokenCache = {};
        }
        
        // Check if we have a cached token
        // Cache per scope set so a narrower token is never reused for a wider requirement.
        const cacheKey = usePasswordGrant
            ? `${schemeName}_password_${username}_${clientId ?? ''}_${scopes}`
            : `${schemeName}_${clientId}_${scopes}`;
        const cachedToken = global.__oauthTokenCache[cacheKey];
        const now = Date.now();
        
        if (cachedToken && cachedToken.expiresAt > now) {
            console.error(`Using cached OAuth2 token for '${schemeName}' (expires in ${Math.floor((cachedToken.expiresAt - now) / 1000)} seconds)`);
            return cachedToken.token;
        }
        
        // Determine token URL based on flow type
        let tokenUrl = '';
        if (usePasswordGrant) {
            tokenUrl = scheme.flows.password.tokenUrl ?? '';
            console.error(`Using password flow for '${schemeName}'`);
        } else if (scheme.flows?.clientCredentials?.tokenUrl || scheme.flows?.password?.tokenUrl) {
            tokenUrl = scheme.flows?.clientCredentials?.tokenUrl || scheme.flows?.password?.tokenUrl;
            console.error(`Using client credentials flow for '${schemeName}'`);
        }
        if (!tokenUrl) {
            console.error(`No supported OAuth2 flow found for '${schemeName}'`);
            return null;
        }
        
        // Prepare the token request
        const formData = new URLSearchParams();
        const tokenRequestHeaders: Record<string, string> = {
            'Content-Type': 'application/x-www-form-urlencoded',
        };
        if (usePasswordGrant) {
            formData.append('grant_type', 'password');
            formData.append('username', username as string);
            formData.append('password', password as string);
        } else {
            formData.append('grant_type', 'client_credentials');
        }
        
        // Add scopes if specified
        if (scopes) {
            formData.append('scope', scopes);
        }

        if (clientId && clientSecret) {
            // Confidential client
            tokenRequestHeaders['Authorization'] = `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`;
        } else if (clientId) {
            // Public client (password grant): identify the client without a secret
            formData.append('client_id', clientId);
        }

        console.error(`Requesting OAuth2 token for '${schemeName}'`);

        // Make the token request
        const response = await axios({
            method: 'POST',
            url: tokenUrl,
            headers: tokenRequestHeaders,
            data: formData.toString()
        });
        
        // Process the response
        if (response.data?.access_token) {
            const token = response.data.access_token;
            const expiresIn = response.data.expires_in || 3600; // Default to 1 hour
            
            // Cache the token
            global.__oauthTokenCache[cacheKey] = {
                token,
                expiresAt: now + (expiresIn * 1000) - 60000 // Expire 1 minute early
            };
            
            console.error(`Successfully acquired OAuth2 token for '${schemeName}' (expires in ${expiresIn} seconds)`);
            return token;
        } else {
            console.error(`Failed to acquire OAuth2 token for '${schemeName}': No access_token in response`);
            return null;
        }
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`Error acquiring OAuth2 token for '${schemeName}':`, errorMessage);
        return null;
    }
}

/**
 * A credential to place on the upstream request for one security scheme.
 */
interface UpstreamCredential {
    schemeName: string;
    location: 'header' | 'query' | 'cookie';
    name: string;
    value: string;
    description: string;
}

/**
 * Outcome of resolving a tool's OpenAPI security requirements.
 */
type SecurityResolution =
    | { status: 'none' }
    | { status: 'optional' }
    | { status: 'applied'; credentials: UpstreamCredential[] }
    | { status: 'unsatisfied'; summary: string };

/**
 * Reads a per-scheme credential from the environment, e.g. API_KEY_PETSTORE_AUTH.
 */
function getSchemeEnv(prefix: string, schemeName: string): string | undefined {
    return process.env[`${prefix}_${schemeName.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`];
}

/**
 * Resolves the credential for one security scheme, or null when it is not
 * configured or cannot be obtained (for example, an OAuth2 token request failed).
 */
async function resolveSchemeCredential(
    schemeName: string,
    scheme: any,
    scopes: string[]
): Promise<UpstreamCredential | null> {
    if (!scheme) return null;

    // API Key security (header, query, cookie)
    if (scheme.type === 'apiKey') {
        const apiKey = getSchemeEnv('API_KEY', schemeName);
        if (!apiKey || !scheme.name) return null;
        const location: UpstreamCredential['location'] =
            scheme.in === 'query' ? 'query' : scheme.in === 'cookie' ? 'cookie' : 'header';
        return {
            schemeName,
            location,
            name: location === 'header' ? String(scheme.name).toLowerCase() : String(scheme.name),
            value: apiKey,
            description: `API key '${schemeName}' in ${location} '${scheme.name}'`,
        };
    }

    // HTTP security (bearer, basic)
    if (scheme.type === 'http') {
        const httpScheme = String(scheme.scheme ?? '').toLowerCase();
        if (httpScheme === 'bearer') {
            const token = getSchemeEnv('BEARER_TOKEN', schemeName);
            if (!token) return null;
            return {
                schemeName,
                location: 'header',
                name: 'authorization',
                value: `Bearer ${token}`,
                description: `Bearer token for '${schemeName}'`,
            };
        }
        if (httpScheme === 'basic') {
            const username = getSchemeEnv('BASIC_USERNAME', schemeName);
            // Empty password is valid per RFC 7617 (issue #66); only username is required.
            if (username == null) return null;
            const password = getSchemeEnv('BASIC_PASSWORD', schemeName) ?? '';
            return {
                schemeName,
                location: 'header',
                name: 'authorization',
                value: `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`,
                description: `Basic authentication for '${schemeName}'`,
            };
        }
        return null;
    }

    // OAuth2: a pre-provided token, else a token fetched with the client credentials
    // grant or, for password-only schemes, the resource owner password grant
    if (scheme.type === 'oauth2') {
        let token = getSchemeEnv('OAUTH_TOKEN', schemeName);
        if (!token && (scheme.flows?.clientCredentials || scheme.flows?.password)) {
            token = (await acquireOAuth2Token(schemeName, scheme, scopes)) ?? undefined;
        }
        if (!token) return null;
        return {
            schemeName,
            location: 'header',
            name: 'authorization',
            value: `Bearer ${token}`,
            description: `OAuth2 token for '${schemeName}'${scopes.length > 0 ? ` (scopes: ${scopes.join(', ')})` : ''}`,
        };
    }

    // OpenID Connect
    if (scheme.type === 'openIdConnect') {
        const token = getSchemeEnv('OPENID_TOKEN', schemeName);
        if (!token) return null;
        return {
            schemeName,
            location: 'header',
            name: 'authorization',
            value: `Bearer ${token}`,
            description: `OpenID Connect token for '${schemeName}'`,
        };
    }

    return null;
}

/**
 * The request header a scheme's credential travels in, when it travels in one.
 */
function credentialHeaderName(scheme: any): string | undefined {
    if (!scheme) return undefined;
    if (scheme.type === 'apiKey') {
        return scheme.in === 'query' || scheme.in === 'cookie' || !scheme.name
            ? undefined
            : String(scheme.name).toLowerCase();
    }
    if (scheme.type === 'http' || scheme.type === 'oauth2' || scheme.type === 'openIdConnect') {
        return 'authorization';
    }
    return undefined;
}

/**
 * True when two credentials from one requirement would overwrite each other
 * (for example, two schemes that both need the Authorization header).
 */
function hasConflictingCredentials(credentials: UpstreamCredential[]): boolean {
    const seen = new Set<string>();
    for (const credential of credentials) {
        // Several cookies combine into one Cookie header, so they never conflict.
        if (credential.location === 'cookie') continue;
        const key = `${credential.location}:${credential.name.toLowerCase()}`;
        if (seen.has(key)) return true;
        seen.add(key);
    }
    return false;
}

/**
 * Places one resolved credential on the outgoing request.
 */
function applyUpstreamCredential(
    credential: UpstreamCredential,
    headers: Record<string, string>,
    queryParams: Record<string, any>
): void {
    if (credential.location === 'query') {
        queryParams[credential.name] = credential.value;
    } else if (credential.location === 'cookie') {
        // Add the cookie, preserving other cookies if they exist
        headers['cookie'] = `${credential.name}=${credential.value}${headers['cookie'] ? `; ${headers['cookie']}` : ''}`;
    } else {
        headers[credential.name] = credential.value;
    }
}

/**
 * Human-readable security requirements, e.g. "[apiKey AND oauth (scopes: read)] OR [bearer]".
 */
function describeSecurityRequirements(requirements: Record<string, string[]>[]): string {
    return requirements
        .map((requirement) => {
            const parts = Object.entries(requirement ?? {}).map(([name, scopes]) =>
                Array.isArray(scopes) && scopes.length > 0 ? `${name} (scopes: ${scopes.join(', ')})` : name
            );
            return `[${parts.length > 0 ? parts.join(' AND ') : 'no auth'}]`;
        })
        .join(' OR ');
}

/**
 * Environment variables (or forwarded headers) that supply one scheme's credential.
 */
function credentialHint(schemeName: string, scheme: any, passthroughNames: string[]): string {
    const suffix = schemeName.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase();
    let hint: string;
    if (!scheme) {
        return `(security scheme '${schemeName}' is not defined in the spec)`;
    } else if (scheme.type === 'apiKey') {
        hint = `API_KEY_${suffix}`;
    } else if (scheme.type === 'http' && String(scheme.scheme ?? '').toLowerCase() === 'bearer') {
        hint = `BEARER_TOKEN_${suffix}`;
    } else if (scheme.type === 'http' && String(scheme.scheme ?? '').toLowerCase() === 'basic') {
        hint = `BASIC_USERNAME_${suffix} (and BASIC_PASSWORD_${suffix})`;
    } else if (scheme.type === 'oauth2') {
        hint = scheme.flows?.clientCredentials
            ? `OAUTH_TOKEN_${suffix} (or OAUTH_CLIENT_ID_${suffix} and OAUTH_CLIENT_SECRET_${suffix})`
            : scheme.flows?.password
              ? `OAUTH_TOKEN_${suffix} (or OAUTH_USERNAME_${suffix} and OAUTH_PASSWORD_${suffix})`
              : `OAUTH_TOKEN_${suffix}`;
    } else if (scheme.type === 'openIdConnect') {
        hint = `OPENID_TOKEN_${suffix}`;
    } else {
        return `(security scheme '${schemeName}' of type ${scheme.type} is not supported)`;
    }
    const header = credentialHeaderName(scheme);
    return header !== undefined && passthroughNames.includes(header)
        ? `${hint} or the '${header}' request header`
        : hint;
}

/**
 * Tool error text for an operation whose security requirements cannot be met,
 * e.g. "Missing credentials for 'getPet': set API_KEY_PETSTORE_AUTH."
 */
function describeMissingCredentials(
    toolName: string,
    requirements: Record<string, string[]>[],
    allSecuritySchemes: Record<string, any>,
    passthroughNames: string[]
): string {
    const alternatives = requirements
        .filter((requirement) => Object.keys(requirement ?? {}).length > 0)
        .map((requirement) =>
            Object.keys(requirement)
                .map((schemeName) => credentialHint(schemeName, allSecuritySchemes[schemeName], passthroughNames))
                .join(' and ')
        );
    return `Missing credentials for '${toolName}': set ${alternatives.join(', or ')}. Required security: ${describeSecurityRequirements(requirements)}.`;
}

/**
 * Resolves an operation's OpenAPI security requirements (issue #81).
 *
 * Requirement objects are alternatives tried in order (OR); every scheme inside one
 * object must resolve (AND). A partially satisfied alternative is never applied, so
 * an incomplete set of credentials is never sent. An empty object ({}) makes
 * authentication optional: it is used only when no other alternative is complete.
 * A forwarded passthrough header (--header-passthrough) satisfies the scheme whose
 * credential travels in it, so a client that sends its own API key still gets the
 * other schemes of an AND requirement.
 */
async function resolveSecurityRequirements(
    requirements: Record<string, string[]>[] | undefined,
    allSecuritySchemes: Record<string, any>,
    forwarded: Record<string, string> = {}
): Promise<SecurityResolution> {
    if (!Array.isArray(requirements) || requirements.length === 0) return { status: 'none' };
    let optional = false;
    for (const requirement of requirements) {
        const entries = Object.entries(requirement ?? {});
        if (entries.length === 0) {
            optional = true;
            continue;
        }
        const credentials: UpstreamCredential[] = [];
        let complete = true;
        for (const [schemeName, scopes] of entries) {
            const headerName = credentialHeaderName(allSecuritySchemes[schemeName]);
            const credential: UpstreamCredential | null =
                headerName !== undefined && forwarded[headerName] !== undefined
                    ? {
                          schemeName,
                          location: 'header',
                          name: headerName,
                          value: forwarded[headerName],
                          description: `forwarded client header '${headerName}' for '${schemeName}'`,
                      }
                    : await resolveSchemeCredential(
                          schemeName,
                          allSecuritySchemes[schemeName],
                          Array.isArray(scopes) ? scopes : []
                      );
            if (!credential) {
                complete = false;
                break;
            }
            credentials.push(credential);
        }
        if (!complete) continue;
        if (hasConflictingCredentials(credentials)) {
            console.error(`Skipping security requirement ${describeSecurityRequirements([requirement])}: two of its schemes need the same request location.`);
            continue;
        }
        return { status: 'applied', credentials };
    }
    return optional
        ? { status: 'optional' }
        : { status: 'unsatisfied', summary: describeSecurityRequirements(requirements) };
}


/**
 * Expands one query or cookie parameter into name/value pairs following its
 * OpenAPI style and explode settings. Arrays repeat the name when exploded
 * (tag=red&tag=blue) and are joined by ',', ' ' or '|' otherwise (form,
 * spaceDelimited, pipeDelimited). Objects support form and deepObject.
 */
function serializeParameter(
    name: string,
    value: unknown,
    style: string = 'form',
    explode: boolean = style === 'form'
): [string, string][] {
    const separator = style === 'spaceDelimited' ? ' ' : style === 'pipeDelimited' ? '|' : ',';
    if (Array.isArray(value)) {
        if (explode) return value.map((item): [string, string] => [name, String(item)]);
        return [[name, value.map(String).join(separator)]];
    }
    if (typeof value === 'object' && value !== null) {
        const entries = Object.entries(value).filter(([, item]) => item !== undefined && item !== null);
        if (style === 'deepObject') {
            return entries.map(([key, item]): [string, string] => [name + '[' + key + ']', String(item)]);
        }
        if (explode) return entries.map(([key, item]): [string, string] => [key, String(item)]);
        return [[name, entries.map(([key, item]) => key + separator + String(item)).join(separator)]];
    }
    return [[name, String(value)]];
}

/**
 * Executes an API tool with the provided arguments
 * 
 * @param toolName Name of the tool to execute
 * @param definition Tool definition
 * @param toolArgs Arguments provided by the user
 * @param allSecuritySchemes Security schemes from the OpenAPI spec
 * @returns Call tool result
 */
async function executeApiTool(
    toolName: string,
    definition: McpToolDefinition,
    toolArgs: JsonObject,
    allSecuritySchemes: Record<string, any>
): Promise<CallToolResult> {
  try {
    // Validate arguments against the tool's JSON Schema (no code generation, no eval).
    // Invalid arguments are a tool execution error the model can read and correct.
    const validatedArgs: JsonObject = (typeof toolArgs === 'object' && toolArgs !== null) ? toolArgs : {};
    const validationError = validateToolArguments(toolName, definition.inputSchema, validatedArgs);
    if (validationError) {
        return { isError: true, content: [{ type: 'text', text: validationError }] };
    }

    // Prepare URL, query parameters, headers, and request body
    let urlPath = definition.pathTemplate;
    const queryParams: Record<string, any> = {};
    const headers: Record<string, string> = { 'Accept': 'application/json' };
    let requestBodyData: any = undefined;
    const cookiePairs: [string, string][] = [];

    // Apply parameters to the URL path, query, headers, or cookies
    definition.executionParameters.forEach((param) => {
        const value = validatedArgs[param.name];
        if (typeof value !== 'undefined' && value !== null) {
            if (param.in === 'path') {
                urlPath = urlPath.replace(`{${param.name}}`, encodeURIComponent(String(value)));
            }
            else if (param.in === 'query') {
                queryParams[param.name] = value;
            }
            else if (param.in === 'header') {
                headers[param.name.toLowerCase()] = String(value);
            }
            else if (param.in === 'cookie') {
                cookiePairs.push(...serializeParameter(param.name, value, param.style, param.explode));
            }
        }
    });

    // Cookie parameters share one Cookie header; an apiKey cookie credential is added to it later
    if (cookiePairs.length > 0) {
        headers['cookie'] = cookiePairs
            .map(([name, value]) => encodeURIComponent(name) + '=' + encodeURIComponent(value))
            .join('; ');
    }

    // Ensure all path parameters are resolved
    if (urlPath.includes('{')) {
        throw new Error(`Failed to resolve path parameters: ${urlPath}`);
    }
    
    // Construct the full URL (operation and path-item servers win over the base URL)
    const baseUrl = resolveOperationBaseUrl(definition.serverUrl, API_BASE_URL);
    const requestUrl = baseUrl ? `${baseUrl}${urlPath}` : urlPath;

    // Handle request body if needed
    if (definition.requestBodyContentType && typeof validatedArgs['requestBody'] !== 'undefined') {
        requestBodyData = validatedArgs['requestBody'];
        headers['content-type'] = definition.requestBodyContentType;
    }

    const forwardedHeaders: Record<string, string> = {};

    // Apply upstream credentials for this operation's security requirements
    // (OR across requirement objects, AND within one; see resolveSecurityRequirements).
    const securityResolution = await resolveSecurityRequirements(definition.securityRequirements, allSecuritySchemes, forwardedHeaders);
    if (securityResolution.status === 'applied') {
        for (const credential of securityResolution.credentials) {
            applyUpstreamCredential(credential, headers, queryParams);
            console.error(`Applied ${credential.description}`);
        }
    } else if (securityResolution.status === 'unsatisfied') {
        // Fail closed (issue #82): do not call the API without the credentials it requires,
        // unless MCP_ALLOW_MISSING_CREDENTIALS=true restores the old warn-and-send behavior.
        if (String(process.env.MCP_ALLOW_MISSING_CREDENTIALS ?? '').toLowerCase() === 'true') {
            console.warn(`Tool '${toolName}' requires security: ${securityResolution.summary}, but no complete set of credentials is configured. Sending the request without upstream credentials (MCP_ALLOW_MISSING_CREDENTIALS=true).`);
        } else {
            const message = describeMissingCredentials(toolName, definition.securityRequirements, allSecuritySchemes, []);
            console.error(message);
            return { isError: true, content: [{ type: 'text', text: message }] };
        }
    }
    

    // Prepare the axios request configuration
    const config: AxiosRequestConfig = {
      method: definition.method.toUpperCase(),
      url: requestUrl,
      params: queryParams,
      headers: headers,
      // Serialize query params by their OpenAPI style and explode settings (issue #41):
      // repeated keys by default, comma-joined with explode: false
      paramsSerializer: (params: Record<string, any>) => {
        const search = new URLSearchParams();
        for (const [key, value] of Object.entries(params)) {
          if (value === undefined || value === null) continue;
          const param = definition.executionParameters.find((p) => p.in === 'query' && p.name === key);
          for (const [name, item] of serializeParameter(key, value, param?.style, param?.explode)) {
            search.append(name, item);
          }
        }
        return search.toString();
      },
      ...(requestBodyData !== undefined && { data: requestBodyData }),
    };

    // Log request info to stderr (doesn't affect MCP output)
    console.error(`Executing tool "${toolName}": ${config.method} ${config.url}`);

    // Execute the request
    const response = await axios(config);

    // Process and format the response
    let responseText = '';
    // Coerce header value to string before lowercasing (issue #65)
    const contentType = String(response.headers['content-type'] ?? '').toLowerCase();
    
    // Handle JSON responses
    if (contentType.includes('application/json') && typeof response.data === 'object' && response.data !== null) {
         try { 
             responseText = JSON.stringify(response.data, null, 2); 
         } catch (e) { 
             responseText = "[Stringify Error]"; 
         }
    } 
    // Handle string responses
    else if (typeof response.data === 'string') { 
         responseText = response.data; 
    }
    // Handle other response types
    else if (response.data !== undefined && response.data !== null) { 
         responseText = String(response.data); 
    }
    // Handle empty responses
    else { 
         responseText = `(Status: ${response.status} - No body content)`; 
    }
    
    const text = `API Response (Status: ${response.status}):\n${responseText}`;

    // A JSON object response is also returned as structuredContent (text unchanged).
    const structuredContent =
        contentType.includes('application/json') &&
        typeof response.data === 'object' && response.data !== null && !Array.isArray(response.data)
            ? (response.data as Record<string, unknown>)
            : undefined;

    // With a declared outputSchema (--output-schema), never return a result that violates it.
    if (definition.outputSchema !== undefined) {
        const outputError = structuredContent === undefined
            ? 'expected a JSON object response'
            : validateToolOutput(toolName, definition.outputSchema, structuredContent);
        if (outputError) {
            return {
                isError: true,
                content: [{ type: 'text', text: `Response for tool '${toolName}' does not match its output schema: ${outputError}\n\n${text}` }],
            };
        }
    }

    return {
        content: [{ type: 'text', text }],
        ...(structuredContent !== undefined && { structuredContent }),
    };

  } catch (error: unknown) {
    // Handle errors during execution
    let errorMessage: string;
    
    // Format Axios errors specially
    if (axios.isAxiosError(error)) { 
        errorMessage = formatApiError(error); 
    }
    // Handle standard errors
    else if (error instanceof Error) { 
        errorMessage = error.message; 
    }
    // Handle unexpected error types
    else { 
        errorMessage = 'Unexpected error: ' + String(error); 
    }
    
    // Log error to stderr
    console.error(`Error during execution of tool '${toolName}':`, errorMessage);
    
    // Return the error to the client as a tool error so the model knows the call failed
    return { isError: true, content: [{ type: "text", text: errorMessage }] };
  }
}


/**
 * Main function to start the server
 */
async function main() {
// Set up stdio transport. serveStdio picks the era from the client's opening
  // message: MCP 2026-07-28 (server/discover and per-request metadata) or a
  // 2025-era initialize handshake. Each connection gets its own server instance.
  try {
    serveStdio(() => createServer(), {
      onerror: (error) => console.error('MCP stdio error:', error),
    });
    console.error(`${SERVER_NAME} MCP Server (v${SERVER_VERSION}) running on stdio${API_BASE_URL ? `, proxying API at ${API_BASE_URL}` : ''}`);
  } catch (error) {
    console.error("Error during server startup:", error);
    process.exit(1);
  }
}

/**
 * Cleanup function for graceful shutdown
 */
async function cleanup() {
    console.error("Shutting down MCP server...");
    process.exit(0);
}

// Register signal handlers
process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

// Start the server
main().catch((error) => {
  console.error("Fatal error in main execution:", error);
  process.exit(1);
});

/**
 * Formats API errors for better readability
 * 
 * @param error Axios error
 * @returns Formatted error message
 */
function formatApiError(error: AxiosError): string {
    let message = 'API request failed.';
    if (error.response) {
        message = `API Error: Status ${error.response.status} (${error.response.statusText || 'Status text not available'}). `;
        const responseData = error.response.data;
        const MAX_LEN = 200;
        if (typeof responseData === 'string') { 
            message += `Response: ${responseData.substring(0, MAX_LEN)}${responseData.length > MAX_LEN ? '...' : ''}`; 
        }
        else if (responseData) { 
            try { 
                const jsonString = JSON.stringify(responseData); 
                message += `Response: ${jsonString.substring(0, MAX_LEN)}${jsonString.length > MAX_LEN ? '...' : ''}`; 
            } catch { 
                message += 'Response: [Could not serialize data]'; 
            } 
        }
        else { 
            message += 'No response body received.'; 
        }
    } else if (error.request) {
        message = 'API Network Error: No response received from server.';
        if (error.code) message += ` (Code: ${error.code})`;
    } else { 
        message += `API Request Setup Error: ${error.message}`; 
    }
    return message;
}
