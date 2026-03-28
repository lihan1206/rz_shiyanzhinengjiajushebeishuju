export class BizError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function ok<T>(data: T, message = '处理成功') {
  return {
    code: 0,
    message,
    data,
  };
}
