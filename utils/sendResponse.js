const sendResponse = (res, statusCode, success, message, data = null, extra = {}) => {
    const payload = { success, message };
    if (data !== null) payload.data = data;
    Object.assign(payload, extra);
    return res.status(statusCode).json(payload);
};

module.exports = sendResponse;
