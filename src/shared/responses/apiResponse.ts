export function ok<T>(data: T) {
  return {
    success: true,
    data,
  };
}

export function fail(message: string, statusCode = 400) {
  return {
    success: false,
    error: {
      message,
      statusCode,
    },
  };
}