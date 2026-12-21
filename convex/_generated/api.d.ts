/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as cards from "../cards.js";
import type * as debtors from "../debtors.js";
import type * as expenses from "../expenses.js";
import type * as home from "../home.js";
import type * as incomeSources from "../incomeSources.js";
import type * as incomes from "../incomes.js";
import type * as lib_cardCharges from "../lib/cardCharges.js";
import type * as lib_cards from "../lib/cards.js";
import type * as lib_cleanup from "../lib/cleanup.js";
import type * as lib_debtorStatus from "../lib/debtorStatus.js";
import type * as lib_expenseEdit from "../lib/expenseEdit.js";
import type * as lib_home from "../lib/home.js";
import type * as lib_incomes from "../lib/incomes.js";
import type * as lib_installments from "../lib/installments.js";
import type * as lib_money from "../lib/money.js";
import type * as lib_schedule from "../lib/schedule.js";
import type * as lib_userError from "../lib/userError.js";
import type * as lib_verification from "../lib/verification.js";
import type * as loans from "../loans.js";
import type * as maintenance from "../maintenance.js";
import type * as schema_cards from "../schema/cards.js";
import type * as schema_debtors from "../schema/debtors.js";
import type * as schema_expenses from "../schema/expenses.js";
import type * as schema_incomes from "../schema/incomes.js";
import type * as schema_index from "../schema/index.js";
import type * as schema_installments from "../schema/installments.js";
import type * as schema_loans from "../schema/loans.js";
import type * as schema_payments from "../schema/payments.js";
import type * as users from "../users.js";
import type * as verification from "../verification.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  cards: typeof cards;
  debtors: typeof debtors;
  expenses: typeof expenses;
  home: typeof home;
  incomeSources: typeof incomeSources;
  incomes: typeof incomes;
  "lib/cardCharges": typeof lib_cardCharges;
  "lib/cards": typeof lib_cards;
  "lib/cleanup": typeof lib_cleanup;
  "lib/debtorStatus": typeof lib_debtorStatus;
  "lib/expenseEdit": typeof lib_expenseEdit;
  "lib/home": typeof lib_home;
  "lib/incomes": typeof lib_incomes;
  "lib/installments": typeof lib_installments;
  "lib/money": typeof lib_money;
  "lib/schedule": typeof lib_schedule;
  "lib/userError": typeof lib_userError;
  "lib/verification": typeof lib_verification;
  loans: typeof loans;
  maintenance: typeof maintenance;
  "schema/cards": typeof schema_cards;
  "schema/debtors": typeof schema_debtors;
  "schema/expenses": typeof schema_expenses;
  "schema/incomes": typeof schema_incomes;
  "schema/index": typeof schema_index;
  "schema/installments": typeof schema_installments;
  "schema/loans": typeof schema_loans;
  "schema/payments": typeof schema_payments;
  users: typeof users;
  verification: typeof verification;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authPassword: import("@convex-dev/auth/components/password/_generated/component.js").ComponentApi<"authPassword">;
  authEmail: import("@convex-dev/auth/components/email/_generated/component.js").ComponentApi<"authEmail">;
  resend: import("@convex-dev/resend/_generated/component.js").ComponentApi<"resend">;
};
