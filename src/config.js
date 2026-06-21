module.exports = {
  port: 3003,
  userServiceBaseUrl: process.env.USER_SERVICE_URL || 'http://localhost:3001',
  productServiceBaseUrl: process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002'
};
