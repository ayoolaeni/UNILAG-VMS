const Joi = require('joi');

const validateRequest = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.details.map(detail => detail.message)
      });
    }
    next();
  };
};

// Validation schemas
const schemas = {
  register: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    full_name: Joi.string().min(2).required(),
    business_name: Joi.string().min(2).required(),
    nin: Joi.string().length(11).pattern(/^\d+$/).required(),
    contact_address: Joi.string().min(10).required(),
    what_to_sell: Joi.string().min(5).required()
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  application: Joi.object({
    catchment_area_id: Joi.string().uuid().required(),
    business_name: Joi.string().min(2).required(),
    what_to_sell: Joi.string().min(5).required()
  }),

  catchmentArea: Joi.object({
    name: Joi.string().min(2).required(),
    description: Joi.string().min(5).required()
  }),

  applicationAction: Joi.object({
    action: Joi.string().valid('approve', 'disapprove').required(),
    admin_comment: Joi.string().when('action', {
      is: 'disapprove',
      then: Joi.required(),
      otherwise: Joi.optional()
    })
  })
};

module.exports = {
  validateRequest,
  schemas
};