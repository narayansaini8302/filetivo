export function sendSuccess(res, data = {}, message = 'OK', statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function sendError(res, message = 'Internal server error', statusCode = 500, code = 'INTERNAL_ERROR', details = undefined) {
  const payload = {
    success: false,
    error: {
      code,
      message,
    },
  };
  if (details !== undefined && process.env.NODE_ENV !== 'production') {
    payload.error.details = details;
  }
  return res.status(statusCode).json(payload);
}
