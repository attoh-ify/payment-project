import { JwtPayload } from "jsonwebtoken";
import { USER_ROLE } from "../dtos";

declare global {
  declare namespace Express {
    export interface Request {
      user?: {
        id: string;
        email: string;
        name: string;
        role: USER_ROLE;
      } & JwtPayload;
      rawBody?: Buffer;
      paystackEvent?: any;
      flutterwaveEvent?: any;
      stripeEvent?: any;
    }
  }
}