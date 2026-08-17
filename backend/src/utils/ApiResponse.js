function sendResponse(res, statusCode, data, message = "Request successful") {
  return res.status(statusCode).json({
    success: statusCode < 400,
    statusCode,
    message,
    data,
  });
}

module.exports = { sendResponse };
