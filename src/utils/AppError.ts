export interface FieldError {
  field: string;
  message: string;
}


export class AppError extends Error {
  statusCode: number;
  errors?: FieldError[];

  constructor(message: string, statusCode: number, errors?: FieldError[]) {
    super(message);
    this.statusCode = statusCode;
    if (errors !== undefined) {
      this.errors = errors;
    }
  }
}
