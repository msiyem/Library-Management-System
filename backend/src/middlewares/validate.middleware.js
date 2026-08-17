const ApiError = require("../utils/ApiError");

/** Usage: validate(zodSchema) where schema validates { body, query, params } */
function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse({ body: req.body, query: req.query, params: req.params });

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.slice(1).join("."), // drop the leading "body"/"query"/"params" segment
        message: issue.message,
      }));
      return next(ApiError.badRequest("Validation failed", details));
    }

    req.body = result.data.body ?? req.body;
    req.query = result.data.query ?? req.query;
    req.params = result.data.params ?? req.params;
    next();
  };
}

module.exports = { validate };
