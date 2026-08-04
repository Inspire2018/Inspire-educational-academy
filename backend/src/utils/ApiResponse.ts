export class ApiResponse<T> {
  public success: boolean;
  public data: T | null;
  public message: string;
  public error: string | null;

  constructor(success: boolean, data: T | null, message: string, error: string | null = null) {
    this.success = success;
    this.data = data;
    this.message = message;
    this.error = error;
  }

  static success<T>(data: T, message: string = 'Success'): ApiResponse<T> {
    return new ApiResponse<T>(true, data, message, null);
  }

  static error(error: string, message: string = 'An error occurred'): ApiResponse<null> {
    return new ApiResponse<null>(false, null, message, error);
  }
}
