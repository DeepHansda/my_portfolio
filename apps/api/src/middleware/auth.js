const { verifyAccess } = require("../utils/jwt");

const authMiddleware = (req, res, next) => {
  const token = req.cookies?.accessToken;

  if (!token) {
    return res.error("Unauthorized: No access token", 401);
  }

  try {
    req.user = verifyAccess(token);
    next();
  } catch (err) {
    const msg =
      err.name === "TokenExpiredError"
        ? "Unauthorized: Access token expired"
        : "Unauthorized: Invalid access token";
    return res.error(msg, 401);
  }
};

module.exports = authMiddleware;
