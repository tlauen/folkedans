import { NextResponse } from "next/server";
import { AppError } from "./store";
export const melodyHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "no-store",
};
export function melodyError(error: unknown) {
  return NextResponse.json(
    {
      error:
        error instanceof AppError
          ? error.message
          : "Meloditenesta er ikkje tilgjengeleg. Prøv igjen seinare.",
    },
    {
      status: error instanceof AppError ? error.status : 503,
      headers: melodyHeaders,
    },
  );
}
