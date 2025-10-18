import { logger as sharedLogger } from "@payme/shared-lib";
import { config } from "../config";

export const logger = sharedLogger(config.env);