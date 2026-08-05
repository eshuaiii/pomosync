import { createAsyncThunk } from "@reduxjs/toolkit";
import { ApiError } from "@/shared/utils/apiFetch";

export interface ThunkError {
  message: string;
  code?: string;
  silent: boolean;
}

export function isThunkError(err: unknown): err is ThunkError {
  return (
    typeof err === "object" && err !== null && "message" in err && "silent" in err
  );
}

export function thunkErrorMessage(err: unknown): string {
  if (isThunkError(err)) return err.message;
  if (err instanceof Error) return err.message;
  return "Something went wrong";
}

export function thunkErrorCode(err: unknown): string | undefined {
  return isThunkError(err) ? err.code : undefined;
}

type AppThunkApi = {
  getState: () => unknown;
  dispatch: (action: unknown) => unknown;
};

export function createAppThunk<Returned, Arg = void>(
  typePrefix: string,
  fn: (arg: Arg, thunkApi: AppThunkApi) => Promise<Returned>,
  opts: { silent?: boolean } = {}
) {
  return createAsyncThunk<Returned, Arg, { rejectValue: ThunkError }>(
    typePrefix,
    async (arg, thunkApi) => {
      try {
        return await fn(arg, thunkApi as AppThunkApi);
      } catch (err) {
        return thunkApi.rejectWithValue({
          message: err instanceof Error ? err.message : "Something went wrong",
          code: err instanceof ApiError ? err.code : undefined,
          silent: opts.silent ?? false,
        });
      }
    }
  );
}
