
const { Op } = require('sequelize');
const { User } = require('../models');
const { ok, fail } = require('../utils/response');

const asyncHandler = (fn) =>
  (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

// Get Customers - Updated with Pagination
exports.listCustomers = asyncHandler(async (req, res) => {
  const where = { role: 'user' };

  // Existing search logic - unchanged
  if (req.query.search) {
    const search = `%${String(req.query.search).slice(0, 80)}%`;

    where[Op.or] = [
      { name: { [Op.like]: search } },
      { mobile: { [Op.like]: search } },
      { email: { [Op.like]: search } }
    ];
  }

  // Pagination - 100 customers per page
  const requestedPage = Number(req.query.page ?? 1);
  const requestedLimit = Number(req.query.limit ?? 100);

  if (
    !Number.isSafeInteger(requestedPage) ||
    requestedPage < 1 ||
    !Number.isSafeInteger(requestedLimit) ||
    requestedLimit < 1
  ) {
    return fail(res, 'Invalid page or limit', 400);
  }

  const page = requestedPage;
  const limit = Math.min(requestedLimit, 200);
  const offset = (page - 1) * limit;

  // Fetch customers and total count
  const { count, rows } = await User.findAndCountAll({
    where,
    attributes: [
      'id',
      'name',
      'mobile',
      'email',
      'isActive',
      'createdAt'
    ],
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC']
    ],
    limit,
    offset
  });

  // Return customers with pagination details
  return ok(res, {
    customers: rows,
    total: count,
    page,
    limit,
    totalPages: Math.ceil(count / limit)
  });
});

// Update Customer Status - Original Logic Unchanged
exports.updateCustomerStatus = asyncHandler(async (req, res) => {
  if (typeof req.body.isActive !== 'boolean') {
    return fail(res, 'isActive must be true or false');
  }

  const row = await User.findOne({
    where: {
      id: req.params.id,
      role: 'user'
    }
  });

  if (!row) {
    return fail(res, 'Customer not found', 404);
  }

  await row.update({
    isActive: req.body.isActive
  });

  return ok(
    res,
    {
      id: row.id,
      isActive: row.isActive
    },
    'Customer status updated'
  );
});
