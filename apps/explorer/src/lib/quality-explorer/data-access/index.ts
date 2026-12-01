import { QcOperationError, isQcOperationError } from "@expaihq/quality-core/operations";
import { localFsDataAccess } from "./local-fs";

export async function getQcDataAccessForRequest() {
  return localFsDataAccess;
}

export { QcOperationError, isQcOperationError };
export type { QcOperationError as QcOperationErrorType } from "@expaihq/quality-core/operations";
export type { QcDataAccess } from "./types";
